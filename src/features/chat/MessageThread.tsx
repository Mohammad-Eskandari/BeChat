import { Fragment, useLayoutEffect, useRef } from 'react'
import { Check, CheckCheck, MessageCircle, MoreHorizontal } from 'lucide-react'
import { localDateKey, offsetLocalDate } from '../../domain/dates'
import type { Emoji, Message } from '../../domain/models'
import { demoPartner, demoUser } from '../../data/fixtures'
import { messageText, useI18n } from '../../app/i18n'
import { Avatar, IconButton } from '../../ui/primitives'

export const emojiChoices: readonly Emoji[] = [
  '❤️',
  '😊',
  '😂',
  '✨',
  '💕',
  '🥰',
]

interface ThreadProps {
  messages: readonly Message[]
  onOptions(message: Message): void
  onReaction(id: string, emoji: Emoji): void
}

export function MessageThread({
  messages,
  onOptions,
  onReaction,
}: ThreadProps) {
  const { t, language, locale } = useI18n()
  const thread = useRef<HTMLDivElement>(null)
  const followLatest = useRef(true)
  const lastId = messages.at(-1)?.id
  const lastMessageTime = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
  })
  const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })
  const numbers = new Intl.NumberFormat(locale)
  const today = localDateKey(new Date())
  const yesterday = offsetLocalDate(-1)
  const byId = new Map(messages.map((message) => [message.id, message]))
  const dateLabel = (date: Date, key: string) =>
    key === today
      ? t.today
      : key === yesterday
        ? t.yesterday
        : dateFormatter.format(date)

  useLayoutEffect(() => {
    const node = thread.current
    followLatest.current = true
    if (node) node.scrollTop = node.scrollHeight
  }, [lastId])

  useLayoutEffect(() => {
    const node = thread.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (followLatest.current) node.scrollTop = node.scrollHeight
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      className="thread"
      ref={thread}
      role="log"
      aria-label={t.chat}
      aria-live="polite"
      onScroll={(event) => {
        const node = event.currentTarget
        followLatest.current =
          node.scrollHeight - node.clientHeight - node.scrollTop < 32
      }}
    >
      {messages.length === 0 && (
        <div className="center-state">
          <MessageCircle size={29} />
          <p>{t.emptyChat}</p>
        </div>
      )}
      <div className="thread-lines">
        {messages.map((message, index) => {
          const own = message.authorId === demoUser.id
          const previous = messages[index - 1]
          const date = new Date(message.createdAt)
          const key = localDateKey(date)
          const startsDay =
            !previous || localDateKey(new Date(previous.createdAt)) !== key
          const grouped = !startsDay && previous?.authorId === message.authorId
          const reply = message.replyToId
            ? byId.get(message.replyToId)
            : undefined
          const reactions = new Map<Emoji, { count: number; own: boolean }>()
          message.reactions.forEach(({ emoji, userId }) => {
            const current = reactions.get(emoji)
            reactions.set(emoji, {
              count: (current?.count ?? 0) + 1,
              own: current?.own || userId === demoUser.id,
            })
          })

          return (
            <Fragment key={message.id}>
              {startsDay && (
                <div className="date-separator">
                  <time dateTime={key}>{dateLabel(date, key)}</time>
                </div>
              )}
              <article
                className={`message-row ${own ? 'message-row--own' : ''} ${grouped ? 'message-row--grouped' : ''}`}
              >
                {!own && (
                  <span className="message-avatar">
                    {!grouped && (
                      <Avatar src={demoPartner.avatar} size="small" />
                    )}
                  </span>
                )}
                <div className="bubble-stack">
                  <div className="bubble">
                    {message.replyToId && (
                      <blockquote className="reply-quote" dir="auto">
                        {reply
                          ? messageText(reply, language)
                          : t.unavailableMessage}
                      </blockquote>
                    )}
                    <p className="message-text" dir="auto">
                      {messageText(message, language)}
                    </p>
                    <div className="message-meta">
                      {message.editedAt && <span>{t.edited}</span>}
                      <time dateTime={message.createdAt}>
                        {lastMessageTime.format(date)}
                      </time>
                      {message.demoReadReceipt && (
                        <span
                          className="receipt"
                          title={t.demoRead}
                          aria-label={t.demoRead}
                          role="img"
                        >
                          <CheckCheck size={15} />
                        </span>
                      )}
                      {own && !message.demoReadReceipt && (
                        <span
                          title={t.localMessage}
                          aria-label={t.localMessage}
                          role="img"
                        >
                          <Check size={14} />
                        </span>
                      )}
                    </div>
                  </div>
                  {reactions.size > 0 && (
                    <div className="reactions">
                      {[...reactions].map(([emoji, state]) => (
                        <button
                          key={emoji}
                          type="button"
                          className="reaction"
                          aria-label={`${t.react} ${emoji}`}
                          aria-pressed={state.own}
                          onClick={() => onReaction(message.id, emoji)}
                        >
                          <span>{emoji}</span>
                          {numbers.format(state.count)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <IconButton
                  className="message-more"
                  label={t.actions}
                  aria-haspopup="dialog"
                  onClick={() => onOptions(message)}
                >
                  <MoreHorizontal size={19} />
                </IconButton>
              </article>
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}
