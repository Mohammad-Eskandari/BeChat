import { useLayoutEffect, useRef, useState } from 'react'
import { Check, PencilLine, Reply, Send, SmilePlus, X } from 'lucide-react'
import { messageText, useI18n } from '../../app/i18n'
import { useChat } from '../../app/stores'
import { maxMessageLength } from '../../data/repositories'
import type { Emoji, Message } from '../../domain/models'
import { IconButton, Modal } from '../../ui/primitives'
import { emojiChoices } from './MessageThread'

export type ComposerAction = { mode: 'reply' | 'edit'; message: Message }

export function ChatComposer({
  action,
  onClear,
}: {
  action: ComposerAction | null
  onClear(): void
}) {
  const { t, language } = useI18n()
  const send = useChat((state) => state.send)
  const edit = useChat((state) => state.edit)
  const [draft, setDraft] = useState('')
  const [editDraft, setEditDraft] = useState<{
    id: string
    text: string
  } | null>(null)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [error, setError] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const selection = useRef({ start: 0, end: 0 })
  const editMessage = action?.mode === 'edit' ? action.message : undefined
  const text = editMessage
    ? editDraft?.id === editMessage.id
      ? editDraft.text
      : messageText(editMessage, language)
    : draft

  useLayoutEffect(() => {
    const input = field.current
    if (input) {
      input.style.height = '0px'
      input.style.height = `${input.scrollHeight}px`
    }
  }, [text])

  useLayoutEffect(() => {
    if (action) field.current?.focus({ preventScroll: true })
  }, [action])

  function changeText(value: string) {
    if (editMessage) setEditDraft({ id: editMessage.id, text: value })
    else setDraft(value)
    if (error) setError(false)
  }

  function clearAction() {
    setEditDraft(null)
    setError(false)
    onClear()
  }

  function submit() {
    if (!text.trim()) return
    const saved = editMessage
      ? edit(editMessage.id, text)
      : send(text, action?.message.id)
    if (!saved) {
      setError(true)
      return
    }
    if (!editMessage) setDraft('')
    clearAction()
    field.current?.focus({ preventScroll: true })
  }

  function insertEmoji(emoji: Emoji) {
    const { start, end } = selection.current
    const next = text.slice(0, start) + emoji + text.slice(end)
    if (next.length <= maxMessageLength) changeText(next)
    setEmojiOpen(false)
    requestAnimationFrame(() => {
      field.current?.focus({ preventScroll: true })
      if (next.length <= maxMessageLength)
        field.current?.setSelectionRange(
          start + emoji.length,
          start + emoji.length,
        )
    })
  }

  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      {action && (
        <div className="composer-context">
          {editMessage ? <PencilLine size={17} /> : <Reply size={18} />}
          <div>
            <strong>{editMessage ? t.editing : t.replyTo}</strong>
            <span dir="auto">{messageText(action.message, language)}</span>
          </div>
          <IconButton label={t.cancel} onClick={clearAction}>
            <X size={18} />
          </IconButton>
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {t.messageError}
        </p>
      )}
      <div className="composer-row">
        <div className="composer-input">
          <IconButton
            label={t.composerEmoji}
            aria-haspopup="dialog"
            onClick={() => {
              selection.current = {
                start: field.current?.selectionStart ?? text.length,
                end: field.current?.selectionEnd ?? text.length,
              }
              setEmojiOpen(true)
            }}
          >
            <SmilePlus size={21} />
          </IconButton>
          <textarea
            ref={field}
            aria-label={t.compose}
            placeholder={t.composePlaceholder}
            rows={1}
            autoComplete="off"
            maxLength={maxMessageLength}
            dir="auto"
            value={text}
            onChange={(event) => changeText(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                (event.ctrlKey || event.metaKey) &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault()
                submit()
              }
            }}
          />
        </div>
        <IconButton
          type="submit"
          className="send-button"
          label={editMessage ? t.saveEdit : t.send}
          disabled={!text.trim()}
        >
          {editMessage ? <Check size={22} /> : <Send size={20} />}
        </IconButton>
      </div>
      {emojiOpen && (
        <Modal title={t.composerEmoji} onClose={() => setEmojiOpen(false)}>
          <div className="emoji-choices">
            {emojiChoices.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`${t.composerEmoji} ${emoji}`}
                onClick={() => insertEmoji(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </form>
  )
}
