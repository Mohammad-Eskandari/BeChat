import { useState } from 'react'
import {
  FlaskConical,
  Heart,
  PencilLine,
  Phone,
  Reply,
  Trash2,
  Video,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../app/i18n'
import { useChat } from '../../app/stores'
import { demoPartner, demoUser } from '../../data/fixtures'
import type { Message } from '../../domain/models'
import { Avatar, Modal } from '../../ui/primitives'
import { ChatOverview } from '../universe/Overview'
import { ChatComposer } from './ChatComposer'
import type { ComposerAction } from './ChatComposer'
import { emojiChoices, MessageThread } from './MessageThread'

export function ChatScreen() {
  const { t, language } = useI18n()
  const { messages, remove, react } = useChat()
  const [selected, setSelected] = useState<Message | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Message | null>(null)
  const [action, setAction] = useState<ComposerAction | null>(null)
  const owned = selected?.authorId === demoUser.id

  function beginAction(mode: ComposerAction['mode']) {
    if (!selected) return
    setSelected(null)
    // Let the modal restore its previous focus before focusing the composer.
    requestAnimationFrame(() => setAction({ mode, message: selected }))
  }

  function confirmDelete() {
    if (!pendingDelete) return
    remove(pendingDelete.id)
    if (action?.message.id === pendingDelete.id) setAction(null)
    setPendingDelete(null)
  }

  return (
    <div className="chat-layout">
      <section className="chat-panel" aria-label={t.chat}>
        <header className="chat-header">
          <div className="partner">
            <Avatar src={demoPartner.avatar} />
            <div>
              <h1>{demoPartner.name[language]}</h1>
              {demoPartner.demoOnline && (
                <p>
                  <span className="online-dot" />
                  {t.online}
                </p>
              )}
            </div>
          </div>
          <div className="header-actions">
            <Link
              to="/calls"
              className="icon-button"
              aria-label={t.voice}
              title={t.voice}
            >
              <Phone size={19} />
            </Link>
            <Link
              to="/calls"
              className="icon-button video-link"
              aria-label={t.video}
              title={t.video}
            >
              <Video size={20} />
            </Link>
            <Link
              to="/universe"
              className="icon-button mobile-universe"
              aria-label={t.universe}
              title={t.universe}
            >
              <Heart size={20} />
            </Link>
          </div>
        </header>
        <div className="conversation-notice">
          <span>
            <FlaskConical size={15} />
            {t.demoNotice}
          </span>
        </div>
        <MessageThread
          messages={messages}
          onOptions={setSelected}
          onReaction={react}
        />
        <ChatComposer action={action} onClear={() => setAction(null)} />
      </section>
      <ChatOverview />
      {selected && (
        <Modal title={t.actions} onClose={() => setSelected(null)}>
          <p className="modal-label">{t.react}</p>
          <div className="emoji-choices">
            {emojiChoices.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`${t.react} ${emoji}`}
                aria-pressed={selected.reactions.some(
                  (item) => item.userId === demoUser.id && item.emoji === emoji,
                )}
                onClick={() => {
                  react(selected.id, emoji)
                  setSelected(null)
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
          <div className="message-options">
            <button type="button" onClick={() => beginAction('reply')}>
              <Reply size={18} />
              {t.reply}
            </button>
            {owned && (
              <button type="button" onClick={() => beginAction('edit')}>
                <PencilLine size={18} />
                {t.edit}
              </button>
            )}
            {owned && (
              <button
                type="button"
                className="danger"
                onClick={() => {
                  setPendingDelete(selected)
                  setSelected(null)
                }}
              >
                <Trash2 size={18} />
                {t.remove}
              </button>
            )}
          </div>
        </Modal>
      )}
      {pendingDelete && (
        <Modal title={t.deleteTitle} onClose={() => setPendingDelete(null)}>
          <p>{t.deleteBody}</p>
          <div className="dialog-actions">
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setPendingDelete(null)}
            >
              {t.cancel}
            </button>
            <button
              type="button"
              className="button button--danger"
              onClick={confirmDelete}
            >
              {t.remove}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
