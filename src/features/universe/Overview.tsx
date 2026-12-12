import { useEffect, useState } from 'react'
import { ArrowUpRight, CalendarHeart, Heart, Images } from 'lucide-react'
import { Link } from 'react-router-dom'
import { demoPartner, demoUser, memories } from '../../data/fixtures'
import { calendarDaysBetween, localDateKey } from '../../domain/dates'
import { useI18n } from '../../app/i18n'
import { useSettings } from '../../app/stores'
import { Avatar } from '../../ui/primitives'

export function useRelationshipCounts() {
  const { startDate, nextMeetingDate } = useSettings(
    (state) => state.relationship,
  )
  const [today, setToday] = useState(() => localDateKey(new Date()))
  useEffect(() => {
    const refresh = () => setToday(localDateKey(new Date()))
    const interval = window.setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return {
    today,
    together: calendarDaysBetween(startDate, today) ?? 0,
    untilMeeting: calendarDaysBetween(today, nextMeetingDate) ?? 0,
    nextMeetingDate,
  }
}

export function Couple({ size = 'medium' }: { size?: 'medium' | 'large' }) {
  return (
    <div className="couple">
      <Avatar src={demoUser.avatar} size={size} />
      <span className="couple-heart">
        <Heart size={13} fill="currentColor" />
      </span>
      <Avatar src={demoPartner.avatar} size={size} />
    </div>
  )
}

export function MeetingCount() {
  const { t, locale } = useI18n()
  const { today, untilMeeting, nextMeetingDate } = useRelationshipCounts()
  if (nextMeetingDate < today) return t.meetingPast
  if (nextMeetingDate === today) return t.meetingToday
  return `${new Intl.NumberFormat(locale).format(untilMeeting)} ${t.days}`
}

export function CoupleNames() {
  const { t, language } = useI18n()
  const nickname = useSettings((state) => state.preferences.nickname)
  return (
    <>
      <bdi>{nickname.trim() || demoUser.name[language]}</bdi>
      {t.namesJoin}
      {demoPartner.name[language]}
    </>
  )
}

export function ChatOverview() {
  const { t, language, locale } = useI18n()
  const { together } = useRelationshipCounts()
  return (
    <aside className="chat-overview" aria-label={t.universe}>
      <header className="overview-heading">
        <Heart size={18} />
        <h2>{t.universe}</h2>
      </header>
      <section className="together-card">
        <Couple size="large" />
        <h3>
          <CoupleNames />
        </h3>
        <div className="together-days">
          <strong>{new Intl.NumberFormat(locale).format(together)}</strong>
          <span>{t.together}</span>
        </div>
      </section>
      <Link to="/universe" className="meeting-card">
        <span className="tile-icon">
          <CalendarHeart size={19} />
        </span>
        <span>
          <small>{t.nextMeeting}</small>
          <strong>
            <MeetingCount />
          </strong>
        </span>
        <ArrowUpRight size={16} className="arrow" />
      </Link>
      <section className="side-media">
        <header>
          <h3>
            <Images size={17} />
            {t.sharedMedia}
          </h3>
          <span>{t.sample}</span>
        </header>
        <Link
          to="/universe#memories"
          className="media-grid"
          aria-label={t.seeMemories}
        >
          {memories.map((memory) => (
            <img
              key={memory.id}
              src={memory.assetUrl}
              alt={memory.caption[language]}
              loading="lazy"
            />
          ))}
        </Link>
        <Link to="/universe#memories" className="media-link">
          {t.seeMemories}
          <ArrowUpRight size={15} />
        </Link>
      </section>
    </aside>
  )
}
