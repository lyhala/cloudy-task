import { useMemo } from 'react'
import { attendeeNames, formatRange, occurrencesBetween, touchesDay, wallToMs, type CalEvent, type CalendarSource, type Occurrence } from '@core/calendar'
import { addDays, dateStr, parseDate } from '@core/reminders'
import { myDayTasks } from '@core/tasks'
import type { Project, Task } from '@core/types'
import cheerCat from './assets/cheer-cat.webp'
import cheerCloud from './assets/cheer-cloud.webp'
import { MiniCalendar } from './MiniCalendar'

const STATUS_LABEL = { pending: 'Pending', in_progress: 'In progress', redo: 'Re-do', done: 'Done' } as const

interface Props {
  tasks: Task[]
  projects: Project[]
  onToggleTask: (t: Task) => void
  onOpenTask: (id: string) => void
  now: number
  compact: boolean
  /** Số ngày tới hiển thị (0 = chỉ hôm nay). */
  days: number
  name?: string
  events: CalEvent[]
  calendars: CalendarSource[]
  onOpenEvent: (o: Occurrence) => void
  onExpand: () => void
  onNew: () => void
  /** Tông màu app: tông tím và hồng dùng thẻ con mèo, các tông còn lại dùng thẻ đám mây. */
  tone?: string
}

export function MyDay({ tasks, projects, onToggleTask, onOpenTask, now, compact, days, name, events, calendars, onOpenEvent, onExpand, onNew, tone }: Props) {
  const d = new Date(now)
  const today = dateStr(d)
  const label = d.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })
  const mine = useMemo(() => myDayTasks(tasks, today, days), [tasks, today, days])
  const nowCount = mine.overdue.length + mine.redo.length + mine.today.length
  // Lịch hôm nay: sự kiện của các lịch đang bật, kèm người tham dự
  const colorOf = (id: string) => calendars.find((c) => c.id === id)?.color ?? '#7c6cf0'
  const agenda = useMemo(() => {
    const visible = new Set(calendars.filter((c) => c.visible).map((c) => c.id))
    return occurrencesBetween(
      events.filter((e) => visible.has(e.calendarId)),
      wallToMs(today, 0, null),
      wallToMs(addDays(today, 1), 0, null)
    ).filter((o) => touchesDay(o, today))
  }, [events, calendars, today])
  const hour = d.getHours()
  const greeting = hour < 11 ? 'Chào buổi sáng' : hour < 14 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'
  const shortDay = (s: string) => `${s.slice(8)}/${s.slice(5, 7)}`

  const row = (t: Task) => {
    const proj = projects.find((p) => p.id === t.projectId)
    return (
      <li key={t.id} className="mytask">
        <input type="checkbox" checked={false} title="Đánh dấu xong (chuyển sang Archived)" onChange={() => onToggleTask(t)} />
        {t.starred && (
          <span className="t-star on" title="Task quan trọng">
            ★
          </span>
        )}
        <button className="mytask-title" onClick={() => onOpenTask(t.id)} title="Mở task">
          {t.title.trim() || '(Chưa đặt tên)'}
        </button>
        {proj && (
          <span className="proj-chip">
            <i style={{ background: proj.color }} />
            {proj.name}
          </span>
        )}
        {t.remindTime && <small className="t-dates">⏰ {t.remindTime}</small>}
        {t.end && <small className={`t-dates ${t.end < today ? 'late' : ''}`}>Hạn {shortDay(t.end)}</small>}
        <span className={`st st-${t.status}`}>{STATUS_LABEL[t.status]}</span>
      </li>
    )
  }

  const group = (title: string, list: Task[], cls = '') =>
    list.length > 0 && (
      <div className="day-group">
        <h3 className={cls}>{title}</h3>
        <ul className="mytask-list">{list.map(row)}</ul>
      </div>
    )

  const upcomingLabel = (date: string) => {
    const base = parseDate(date).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' })
    return date === addDays(today, 1) ? `Ngày mai · ${base}` : base
  }
  // Task sắp tới gom theo ngày bắt đầu (không có thì ngày kết thúc).
  const upcomingDates = [...new Set(mine.upcoming.map((t) => (t.start ?? t.end)!))].sort()

  return (
    <div className="myday">
      <header className="main-head">
        <div>
          <h1>
            {greeting}
            {name?.trim() ? `, ${name.trim()}` : ''}! ☁️
          </h1>
          <small className="muted">My day · {label}</small>
        </div>
        <div className="head-actions">
          <button className="primary" onClick={onNew}>
            ＋ Task
          </button>
          {compact && <button onClick={onExpand}>Expand ⤢</button>}
        </div>
      </header>
      <div className="myday-body">
        <div className="myday-main">
          {agenda.length > 0 && (
            <section className="card tint-agenda">
              <h2>Lịch hôm nay</h2>
              <ul className="agenda">
                {agenda.map((o) => {
                  const who = attendeeNames(o.event, 3)
                  const ended = !o.allDay && o.end < now
                  return (
                    <li key={o.key} className={ended ? 'past' : ''} onClick={() => onOpenEvent(o)}>
                      <span className="bar" style={{ background: colorOf(o.event.calendarId) }} />
                      <div>
                        <b>{o.event.title}</b>
                        <small>
                          {formatRange(o)}
                          {o.event.location ? ` · ${/^https?:\/\//.test(o.event.location) ? 'Link họp' : o.event.location}` : ''}
                        </small>
                        {who.text && (
                          <small>
                            👥 {who.text}
                            {who.more ? ` +${who.more}` : ''}
                          </small>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          <section className="card tint-task">
            <h2>Task hôm nay</h2>
            {nowCount === 0 && <p className="empty">Không có task nào cần làm hôm nay 🎉</p>}
            {group('Quá hạn', mine.overdue, 'late')}
            {group('Cần làm lại (Re-do)', mine.redo, 'redo')}
            {group('Hôm nay', mine.today)}
          </section>
          {mine.upcoming.length > 0 && (
            <section className="card tint-sky">
              <h2>{days} ngày tới</h2>
              {upcomingDates.map((date) => (
                <div key={date} className="day-group">
                  <h3>{upcomingLabel(date)}</h3>
                  <ul className="mytask-list">{mine.upcoming.filter((t) => (t.start ?? t.end) === date).map(row)}</ul>
                </div>
              ))}
            </section>
          )}
        </div>
        {!compact && (
          <aside className="myday-side">
            <MiniCalendar now={now} events={events} calendars={calendars} />
            <div className="cheer-wrap">
              <img className="cheer-card" src={tone === 'violet' || tone === 'rose' ? cheerCat : cheerCloud} alt="You're doing amazing! Keep up the good work" draggable={false} />
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
