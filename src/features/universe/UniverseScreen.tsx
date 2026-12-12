import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  CalendarHeart,
  Heart,
  ListChecks,
  Mail,
  Smile,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { animate } from 'motion/mini'
import { useLocation } from 'react-router-dom'
import { useI18n } from '../../app/i18n'
import { useSystemReducedMotion } from '../../app/browser'
import { useHeartbeat, useSettings } from '../../app/stores'
import { importantDates, memories, mood } from '../../data/fixtures'
import { isDateKey } from '../../domain/dates'
import type { Memory } from '../../domain/models'
import { Modal, PageHeading } from '../../ui/primitives'
import {
  Couple,
  CoupleNames,
  MeetingCount,
  useRelationshipCounts,
} from './Overview'

const dateOnly = (value: string, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`))

function DatesDialog({ today, onClose }: { today: string; onClose(): void }) {
  const { t } = useI18n()
  const { relationship, updateRelationship } = useSettings()
  const [startDate, setStartDate] = useState(relationship.startDate)
  const [nextMeetingDate, setNextMeetingDate] = useState(
    relationship.nextMeetingDate,
  )
  const [error, setError] = useState(false)
  return (
    <Modal title={t.relationshipDates} onClose={onClose}>
      <form
        className="date-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (
            !isDateKey(startDate) ||
            !isDateKey(nextMeetingDate) ||
            startDate > today
          ) {
            setError(true)
            return
          }
          updateRelationship({ startDate, nextMeetingDate })
          onClose()
        }}
      >
        <label>
          {t.startDate}
          <input
            type="date"
            value={startDate}
            max={today}
            required
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>
        <label>
          {t.meetingDate}
          <input
            type="date"
            value={nextMeetingDate}
            required
            onChange={(event) => setNextMeetingDate(event.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {t.dateError}
          </p>
        )}
        <button type="submit" className="button button--primary">
          {t.saveDates}
        </button>
      </form>
    </Modal>
  )
}

function Heartbeat() {
  const { t, locale } = useI18n()
  const { latest, beat, count } = useHeartbeat()
  const preference = useSettings((state) => state.preferences.reduceMotion)
  const systemReduced = useSystemReducedMotion()
  const reduced = systemReduced || preference
  const icon = useRef<HTMLSpanElement>(null)
  const animation = useRef<ReturnType<typeof animate> | null>(null)
  useEffect(() => () => animation.current?.cancel(), [reduced])
  return (
    <article className="universe-card heartbeat-card">
      <span ref={icon} className="tile-icon">
        <Heart size={21} fill="currentColor" />
      </span>
      <h2>{t.heartbeat}</h2>
      <p>{t.heartbeatDesc}</p>
      <button
        className="button button--secondary"
        type="button"
        onClick={() => {
          beat()
          if (!reduced && icon.current) {
            animation.current?.cancel()
            animation.current = animate(
              icon.current,
              {
                transform: [
                  'scale(1)',
                  'scale(1.28)',
                  'scale(1)',
                  'scale(1.17)',
                  'scale(1)',
                ],
              },
              { duration: 0.65 },
            )
          }
        }}
      >
        {t.tryHeartbeat}
      </button>
      <p className="heartbeat-status" role="status">
        {latest &&
          `${t.heartbeatDone} · ${new Intl.NumberFormat(locale).format(count)}`}
      </p>
    </article>
  )
}

function Preview({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: LucideIcon
  children: React.ReactNode
}) {
  const { t } = useI18n()
  return (
    <article className="universe-card preview-card">
      <header>
        <span className="tile-icon">
          <Icon size={20} />
        </span>
        <span className="pill">{t.sample}</span>
      </header>
      <h2>{title}</h2>
      {children}
    </article>
  )
}

export function UniverseScreen() {
  const { t, language, locale } = useI18n()
  const { hash } = useLocation()
  const { today, together } = useRelationshipCounts()
  const [datesOpen, setDatesOpen] = useState(false)
  const [photo, setPhoto] = useState<Memory | null>(null)
  const memoriesSection = useRef<HTMLElement>(null)
  useEffect(() => {
    if (hash === '#memories') {
      memoriesSection.current?.scrollIntoView()
      memoriesSection.current?.focus({ preventScroll: true })
    }
  }, [hash])

  return (
    <div className="page-scroll">
      <div className="page-content universe-page">
        <PageHeading title={t.universe}>{t.storySubtitle}</PageHeading>
        <div className="universe-top">
          <section className="universe-hero">
            <Couple size="large" />
            <div>
              <h2>
                <CoupleNames />
              </h2>
              <p>
                <strong>
                  {new Intl.NumberFormat(locale).format(together)}
                </strong>{' '}
                {t.together}
              </p>
            </div>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setDatesOpen(true)}
            >
              <CalendarDays size={17} />
              {t.editDates}
            </button>
          </section>
          <div className="universe-tile-row">
            <article className="universe-card meeting-preview">
              <span className="tile-icon">
                <CalendarHeart size={21} />
              </span>
              <h2>{t.nextMeeting}</h2>
              <strong>
                <MeetingCount />
              </strong>
            </article>
            <Heartbeat />
          </div>
        </div>
        <section
          id="memories"
          className="universe-card memory-section"
          tabIndex={-1}
          ref={memoriesSection}
        >
          <header>
            <h2>{t.memories}</h2>
            <span className="pill">{t.sample}</span>
          </header>
          <div className="memory-grid">
            {memories.map((memory) => (
              <button
                key={memory.id}
                type="button"
                onClick={() => setPhoto(memory)}
              >
                <img src={memory.assetUrl} alt="" loading="lazy" />
                <span>{memory.caption[language]}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="universe-previews" aria-label={t.example}>
          <Preview title={t.letters} icon={Mail}>
            <p>{t.sampleLetters}</p>
          </Preview>
          <Preview title={t.importantDates} icon={CalendarDays}>
            <ul className="preview-list">
              {importantDates.map((date) => (
                <li key={date.id}>
                  <span>{date.title[language]}</span>
                  <time dateTime={date.date}>
                    {dateOnly(date.date, locale)}
                  </time>
                </li>
              ))}
            </ul>
          </Preview>
          <Preview title={t.bucketList} icon={ListChecks}>
            <p>{t.sampleBucket}</p>
          </Preview>
          <Preview title={t.mood} icon={Smile}>
            <p>
              {mood.emoji} {mood.label[language]}
            </p>
          </Preview>
        </section>
        {datesOpen && (
          <DatesDialog today={today} onClose={() => setDatesOpen(false)} />
        )}
        {photo && (
          <Modal title={photo.caption[language]} onClose={() => setPhoto(null)}>
            <img
              className="memory-full"
              src={photo.assetUrl}
              alt={photo.caption[language]}
            />
          </Modal>
        )}
      </div>
    </div>
  )
}
