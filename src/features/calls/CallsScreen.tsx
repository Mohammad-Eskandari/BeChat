import {
  ArrowDownLeft,
  ArrowUpRight,
  Phone,
  PhoneMissed,
  Video,
} from 'lucide-react'
import { useI18n } from '../../app/i18n'
import { callRecords, demoPartner } from '../../data/fixtures'
import { Avatar, PageHeading } from '../../ui/primitives'

export function CallsScreen() {
  const { t, language, locale } = useI18n()
  const formatDate = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const formatNumber = new Intl.NumberFormat(locale)
  return (
    <div className="page-scroll">
      <div className="page-content calls-page">
        <PageHeading title={t.calls}>{t.callSubtitle}</PageHeading>
        <section className="call-hero">
          <Avatar src={demoPartner.avatar} size="large" />
          <h2>{demoPartner.name[language]}</h2>
          <p>{t.callUnavailable}</p>
          <div className="call-placeholder-actions">
            <button type="button" className="button button--secondary" disabled>
              <Phone size={17} />
              {t.voice}
            </button>
            <button type="button" className="button button--secondary" disabled>
              <Video size={17} />
              {t.video}
            </button>
          </div>
        </section>
        <section className="setting-card calls-history">
          <header>
            <h2>{t.callHistory}</h2>
            <span className="pill">{t.example}</span>
          </header>
          <ul>
            {callRecords.map((record) => {
              const Icon =
                record.direction === 'missed'
                  ? PhoneMissed
                  : record.direction === 'incoming'
                    ? ArrowDownLeft
                    : ArrowUpRight
              return (
                <li key={record.id}>
                  <span className="tile-icon">
                    <Icon size={19} />
                  </span>
                  <span className="call-record-kind">
                    <strong>
                      {record.kind === 'video' ? t.video : t.voice}
                    </strong>
                    <small>{t[record.direction]}</small>
                  </span>
                  <span className="call-record-detail">
                    <time dateTime={record.occurredAt}>
                      {formatDate.format(new Date(record.occurredAt))}
                    </time>
                    {record.durationMinutes > 0 && (
                      <small>
                        {formatNumber.format(record.durationMinutes)}{' '}
                        {t.minutes}
                      </small>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
