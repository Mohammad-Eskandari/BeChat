import type { MatrixEvent } from 'matrix-js-sdk'

interface AcceptedEvent {
  eventId: string
  timestamp: number
}

export async function openReplayGuard(deviceId: string) {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(`bechat-lab-replay-${deviceId}`, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('events')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

  return {
    close: () => database.close(),
    async accept(event: MatrixEvent) {
      const eventId = event.getId()
      const roomId = event.getRoomId()
      const timestamp = event.getTs()
      const { algorithm, ciphertext } = event.getWireContent()
      if (
        !eventId ||
        !roomId ||
        !Number.isSafeInteger(timestamp) ||
        algorithm !== 'm.megolm.v1.aes-sha2' ||
        typeof ciphertext !== 'string'
      ) {
        throw new Error('Missing Megolm event data for replay protection.')
      }

      // Fingerprint authenticated ciphertext at the presentation boundary. This
      // identifies byte-for-byte copies without parsing the Megolm wire format.
      const bytes = Uint8Array.from(atob(ciphertext), (character) =>
        character.charCodeAt(0),
      )
      const digest = new Uint8Array(
        await crypto.subtle.digest('SHA-256', bytes),
      )
      const fingerprint = btoa(String.fromCharCode(...digest))
      const key = [roomId, fingerprint]

      return new Promise<boolean>((resolve, reject) => {
        const transaction = database.transaction('events', 'readwrite')
        const store = transaction.objectStore('events')
        let accepted = false
        const request = store.get(key)
        request.onsuccess = () => {
          const previous = request.result as AcceptedEvent | undefined
          accepted =
            !previous ||
            (previous.eventId === eventId && previous.timestamp === timestamp)
          if (!previous) store.add({ eventId, timestamp }, key)
        }
        transaction.oncomplete = () => resolve(accepted)
        transaction.onabort = () =>
          reject(
            transaction.error ?? new Error('Replay guard transaction aborted.'),
          )
      })
    },
  }
}
