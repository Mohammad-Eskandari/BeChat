import {
  createClient,
  EventType,
  MatrixError,
  MsgType,
  Preset,
  SyncState,
  Visibility,
} from 'matrix-js-sdk'
import type {
  IEvent,
  LoginResponse,
  MatrixClient,
  MatrixEvent,
} from 'matrix-js-sdk'
import {
  CryptoEvent,
  OnlySignedDevicesIsolationMode,
  VerificationPhase,
} from 'matrix-js-sdk/lib/crypto-api/index.js'
import type {
  VerificationRequest,
  Verifier,
} from 'matrix-js-sdk/lib/crypto-api/index.js'
import type { AuthDict } from 'matrix-js-sdk/lib/interactive-auth.js'
import { VerificationMethod } from 'matrix-js-sdk/lib/types.js'
import { openReplayGuard } from './replay-guard'

type Seat = 'bechat_a' | 'bechat_b'
type Session = Pick<LoginResponse, 'user_id' | 'device_id' | 'access_token'>
type Fixture =
  | 'MATRIX_LAB_A_TO_B'
  | 'MATRIX_LAB_B_TO_A'
  | 'MATRIX_LAB_OFFLINE'
  | 'MATRIX_LAB_AFTER_REVOKE'

let client: MatrixClient | undefined
let key: Uint8Array<ArrayBuffer> | undefined
let verification: VerificationRequest | undefined
let verificationRun: Promise<void> | undefined
let verificationError: unknown
let replayGuard: Awaited<ReturnType<typeof openReplayGuard>> | undefined

function current() {
  if (!client) throw new Error('No synthetic session is active.')
  return client
}

function cryptoApi() {
  const api = current().getCrypto()
  if (!api) throw new Error('Rust/WASM crypto was not initialized.')
  return api
}

async function eventually<T>(
  label: string,
  probe: () => T | undefined | Promise<T | undefined>,
) {
  const deadline = Date.now() + 25_000
  for (;;) {
    const result = await probe()
    if (result !== undefined) return result
    if (Date.now() > deadline)
      throw new Error(`Timed out waiting for ${label}.`)
    await new Promise((resolve) => setTimeout(resolve, 125))
  }
}

function fixturePassword(seat: Seat, password: string): AuthDict {
  return {
    type: 'm.login.password',
    identifier: { type: 'm.id.user', user: seat },
    password,
  }
}

async function passwordAuth<T>(
  action: (auth: AuthDict | null) => Promise<T>,
  seat: Seat,
  password: string,
) {
  try {
    return await action(null)
  } catch (error) {
    if (
      !(error instanceof MatrixError) ||
      error.httpStatus !== 401 ||
      typeof error.data.session !== 'string'
    )
      throw error
    return action({
      ...fixturePassword(seat, password),
      session: error.data.session,
    })
  }
}

let previousVerifier: Verifier | undefined
function runVerification(verifier: Verifier) {
  if (previousVerifier === verifier) return
  previousVerifier = verifier
  verificationRun = verifier.verify().catch((error: unknown) => {
    verificationError = error
  })
}

async function start(session: Session, restoredKey?: number[]) {
  if (client) throw new Error('Stop the previous synthetic session first.')
  key = restoredKey ? Uint8Array.from(restoredKey) : undefined
  client = createClient({
    baseUrl: location.origin,
    accessToken: session.access_token,
    userId: session.user_id,
    deviceId: session.device_id,
    verificationMethods: [VerificationMethod.Sas],
    cryptoCallbacks: {
      getSecretStorageKey: async ({ keys }) => {
        const keyId = Object.keys(keys)[0]
        return keyId && key ? [keyId, key] : null
      },
      cacheSecretStorageKey: (_id, _info, privateKey) => {
        key = privateKey
      },
    },
  })
  await client.initRustCrypto({
    useIndexedDB: true,
    cryptoDatabasePrefix: `bechat-lab-${session.device_id}`,
  })
  replayGuard = await openReplayGuard(session.device_id)
  client.on(CryptoEvent.VerificationRequestReceived, (request) => {
    verification = request
  })
  await client.startClient({ initialSyncLimit: 50, pollTimeout: 5_000 })
  await eventually('initial Matrix sync', () => {
    const state = current().getSyncState()
    if (state === SyncState.Prepared || state === SyncState.Syncing) return true
  })
}

async function present(event: MatrixEvent) {
  const encryptedText =
    event.isEncrypted() &&
    event.getType() === EventType.RoomMessage &&
    event.getContent().msgtype === MsgType.Text
  if (encryptedText) {
    if (!replayGuard) throw new Error('The replay guard is unavailable.')
    if (!(await replayGuard.accept(event))) {
      return {
        type: EventType.RoomMessageEncrypted,
        body: undefined,
        failed: true,
        reason: 'ciphertext_replay',
      }
    }
  }
  return {
    type: event.getType(),
    body: encryptedText ? (event.getContent().body as unknown) : undefined,
    failed: event.isDecryptionFailure(),
    reason: event.decryptionFailureReason,
  }
}

async function decryptWire(event: Partial<IEvent>) {
  const mapped = current().getEventMapper({ preventReEmit: true })(event)
  await current().decryptEventIfNeeded(mapped)
  return present(mapped)
}

const lab = {
  async login(
    seat: Seat,
    password: string,
    display: string,
    restoredKey?: number[],
  ) {
    const api = createClient({ baseUrl: location.origin })
    const response = await api.loginRequest({
      type: 'm.login.password',
      identifier: { type: 'm.id.user', user: seat },
      password,
      initial_device_display_name: display,
    })
    const { user_id, device_id, access_token } = response
    const session = { user_id, device_id, access_token }
    await start(session, restoredKey)
    return session
  },
  start,
  stop() {
    client?.stopClient()
    client = undefined
    replayGuard?.close()
    replayGuard = undefined
    key = undefined
    verification = undefined
    previousVerifier = undefined
    verificationRun = undefined
    verificationError = undefined
  },
  async setUpIdentity(seat: Seat, password: string) {
    await cryptoApi().bootstrapCrossSigning({
      setupNewCrossSigning: true,
      authUploadDeviceSigningKeys: (request) =>
        passwordAuth(request, seat, password),
    })
  },
  async enableBackup() {
    await cryptoApi().bootstrapSecretStorage({
      createSecretStorageKey: () =>
        cryptoApi().createRecoveryKeyFromPassphrase(),
      setupNewSecretStorage: true,
      setupNewKeyBackup: true,
    })
    if (!key) throw new Error('The SDK did not return a recovery key.')
    return [...key]
  },
  async restoreBackup() {
    const api = cryptoApi()
    await eventually('existing Matrix cross-signing identity', async () => {
      await api.userHasCrossSigningKeys(current().getSafeUserId(), true)
      if ((await api.getCrossSigningStatus()).publicKeysOnDevice) return true
    })
    await api.bootstrapCrossSigning({})
    await api.loadSessionBackupPrivateKeyFromSecretStorage()
    return api.restoreKeyBackup()
  },
  async createRoom(partner: string) {
    const result = await current().createRoom({
      preset: Preset.PrivateChat,
      visibility: Visibility.Private,
      invite: [partner],
      creation_content: { 'm.federate': false },
      initial_state: [
        {
          type: EventType.RoomEncryption,
          state_key: '',
          content: { algorithm: 'm.megolm.v1.aes-sha2' },
        },
        {
          type: EventType.RoomHistoryVisibility,
          state_key: '',
          content: { history_visibility: 'joined' },
        },
      ],
    })
    return result.room_id
  },
  async join(roomId: string) {
    await current().joinRoom(roomId)
  },
  async ready(roomId: string) {
    await eventually('joined encrypted room with both fixture users', () => {
      const room = current().getRoom(roomId)
      if (room?.hasEncryptionStateEvent() && room.getJoinedMemberCount() === 2)
        return true
    })
  },
  async inviteVerification(partner: string, roomId: string) {
    verification = await cryptoApi().requestVerificationDM(partner, roomId)
  },
  async acceptVerification(partner: string) {
    const request = await eventually('peer verification request', () =>
      verification?.otherUserId === partner ? verification : undefined,
    )
    await request.accept()
  },
  async compareSas(makeStart: boolean) {
    const request = await eventually('verification readiness', () =>
      verification && verification.phase >= VerificationPhase.Ready
        ? verification
        : undefined,
    )
    const verifier = makeStart
      ? await request.startVerification(VerificationMethod.Sas)
      : await eventually('peer SAS verifier', () => request.verifier)
    runVerification(verifier)
    return eventually(
      'SAS comparison',
      () => verifier.getShowSasCallbacks()?.sas.emoji,
    )
  },
  async confirmSas(partner: string) {
    const callbacks = verification?.verifier?.getShowSasCallbacks()
    if (!callbacks) throw new Error('SAS must be compared before confirming.')
    await callbacks.confirm()
    await verificationRun
    if (verificationError) throw verificationError
    await eventually('peer trust', async () => {
      if (
        (
          await cryptoApi().getUserVerificationStatus(partner)
        ).isCrossSigningVerified()
      )
        return true
    })
    cryptoApi().setDeviceIsolationMode(new OnlySignedDevicesIsolationMode())
  },
  async send(roomId: string, fixture: Fixture, transactionId?: string) {
    if (
      !current().getRoom(roomId)?.hasEncryptionStateEvent() ||
      ![
        'MATRIX_LAB_A_TO_B',
        'MATRIX_LAB_B_TO_A',
        'MATRIX_LAB_OFFLINE',
        'MATRIX_LAB_AFTER_REVOKE',
      ].includes(fixture)
    ) {
      throw new Error(
        'Only fixed fixtures in the encrypted lab room are accepted.',
      )
    }
    return (await current().sendTextMessage(roomId, fixture, transactionId))
      .event_id
  },
  async receive(roomId: string, eventId: string) {
    return eventually('decrypted fixture event', async () => {
      const event = current().getRoom(roomId)?.findEventById(eventId)
      const content = event?.getContent()
      if (
        event?.isEncrypted() &&
        event.getType() === EventType.RoomMessage &&
        content?.msgtype === MsgType.Text &&
        typeof content.body === 'string'
      )
        return (await present(event)).body
    })
  },
  async decryptFetched(roomId: string, eventId: string) {
    return decryptWire(await current().fetchRoomEvent(roomId, eventId))
  },
  decryptWire,
  async rotateAfterRevocation(
    roomId: string,
    userId: string,
    removed: string,
    replacement: string,
  ) {
    const api = cryptoApi()
    await eventually('updated peer device list after revocation', async () => {
      const devices = (await api.getUserDeviceInfo([userId])).get(userId)
      if (!devices || devices.has(removed) || !devices.has(replacement)) return
      if (
        (await api.getDeviceVerificationStatus(userId, replacement))
          ?.signedByOwner
      )
        return true
    })
    await api.forceDiscardSession(roomId)
  },
  async checkNetwork() {
    const response = await fetch('/_matrix/client/versions', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5_000),
    })
    return response.ok
  },
  retrySync() {
    current().retryImmediately()
  },
  async revoke(deviceId: string, seat: Seat, password: string) {
    await passwordAuth(
      (auth) => current().deleteDevice(deviceId, auth ?? undefined),
      seat,
      password,
    )
  },
}

declare global {
  interface Window {
    matrixLab: typeof lab
  }
}

if (location.hostname !== '127.0.0.1' || !isSecureContext) {
  throw new Error('The Matrix harness requires a secure loopback context.')
}
window.matrixLab = lab
