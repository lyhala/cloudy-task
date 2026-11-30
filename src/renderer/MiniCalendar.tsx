import { useMemo, useState } from 'react'
import { addDays, dateStr, isDoneNow, occurrenceDatesBetween, parseDate } from '@core/reminders'
import { dayMarks, occurrencesBetween, wallToMs, type CalEvent, type CalendarSource } from '@core/calendar'
import type { Reminder } from '@core/types'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

interface Props {
  reminders: Reminder[]
  now: number
  events?: CalEvent[]
  calendars?: CalendarSource[]
}

/**
 * Lịch tháng nhỏ ở My day: cùng dữ liệu và cùng các lịch đang bật như trang Calendar. Làm nổi ngày có họp, lịch hẹn và ngày lễ,
 * chấm xám cho reminder; không đánh dấu task. Bấm vào một ngày để xem chi tiết.
 */
export function MiniCalendar({ reminders, now, events = [], calendars = [] }: Props) {
  const today = dateStr(new Date(now))
  const [picked, setPicked] = useState<string | null>(null)
  const sel = picked ?? today
  const [shown, setShown] = useState(() => {
    const d = new Date(now)
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  // Lưới 6 tuần, tuần bắt đầu từ thứ Hai.
  const cells = useMemo(() => {
    const offset = (shown.getDay() + 6) % 7
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(shown.getFullYear(), shown.getMonth(), 1 - offset + i)
      return { date: dateStr(d), day: d.getDate(), inMonth: d.getMonth() === shown.getMonth(), weekend: i % 7 >= 5 }
    })
  }, [shown])

  const marks = useMemo(() => dayMarks(events, calendars, cells[0].date, cells[41].date), [events, calendars, cells])
  const remDays = useMemo(() => {
    const m = new Map<string, number>()
    const from = addDays(cells[0].date, -1)
    for (const r of reminders) for (const d of occurrenceDatesBetween(r, from, cells[41].date)) m.set(d, (m.get(d) ?? 0) + 1)
    return m
  }, [reminders, cells])

  const agenda = useMemo(() => {
    const visible = new Set(calendars.filter((c) => c.visible).map((c) => c.id))
    const color = new Map(calendars.map((c) => [c.id, c.color]))
    const dayStart = wallToMs(sel, 0, null)
    const evs = occurrencesBetween(events.filter((e) => visible.has(e.calendarId)), dayStart, wallToMs(addDays(sel, 1), 0, null))
      .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start)
      .map((o) => {
        const hm = (ms: number) => new Date(ms).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        return { key: o.key, when: o.allDay ? 'Cả ngày' : `${hm(o.start)}–${hm(o.end)}`, title: o.event.title, color: color.get(o.event.calendarId) ?? 'var(--accent)', where: o.event.location }
      })
    const rems = reminders
      .filter((r) => !r.deletedAt && occurrenceDatesBetween(r, addDays(sel, -1), sel).includes(sel))
      .map((r) => ({ key: r.id, when: r.time ?? 'Cả ngày', title: r.title, done: isDoneNow(r, sel) }))
      .sort((a, b) => a.when.localeCompare(b.when))
    return { evs, rems }
  }, [sel, events, calendars, reminders])

  const go = (delta: number) => setShown((s) => new Date(s.getFullYear(), s.getMonth() + delta, 1))
  const isCurrent = shown.getFullYear() === new Date(now).getFullYear() && shown.getMonth() === new Date(now).getMonth()

  return (
    <section className="minical card">
      <div className="minical-head">
        <b>Lịch</b>
        {!isCurrent && (
          <button className="today-btn" onClick={() => setShown(new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1))}>
            Hôm nay
          </button>
        )}
      </div>
      <div className="minical-nav">
        <button className="icon" onClick={() => go(-1)} title="Tháng trước">
          ‹
        </button>
        <span>
          Tháng {shown.getMonth() + 1}, {shown.getFullYear()}
        </span>
        <button className="icon" onClick={() => go(1)} title="Tháng sau">
          ›
        </button>
      </div>
      <div className="minical-grid">
        {WEEKDAYS.map((w, i) => (
          <span key={w} className={`wd ${i >= 5 ? 'we' : ''}`}>
            {w}
          </span>
        ))}
        {cells.map((c) => {
          const mark = marks.get(c.date)
          const rems = remDays.get(c.date) ?? 0
          const holiday = !!mark?.holidays.length
          const colors = [...new Set(mark?.events.map((e) => e.color) ?? [])].slice(0, 3)
          const tip = [...(mark?.holidays ?? []).map((t) => `Lễ: ${t}`), ...(mark?.events ?? []).map((e) => e.title), ...(rems ? [`${rems} reminder`] : [])].join('\n')
          return (
            <span
              key={c.date}
              className={`day ${c.inMonth ? '' : 'out'} ${c.weekend ? 'we' : ''} ${colors.length ? 'has-event' : ''} ${holiday ? 'holiday' : ''} ${c.date === today ? 'today' : ''} ${c.date === sel ? 'picked' : ''}`}
              title={tip || undefined}
              onClick={() => setPicked(c.date === today ? null : c.date)}
            >
              {c.day}
              {(colors.length > 0 || rems > 0) && (
                <span className="dots">
                  {colors.map((col) => (
                    <i key={col} style={{ background: col }} />
                  ))}
                  {rems > 0 && <i className="rem" />}
                </span>
              )}
            </span>
          )
        })}
      </div>
      <div className="minical-legend">
        <span>
          <i className="k-event" /> Họp, lịch hẹn
        </span>
        <span>
          <i className="k-holiday" /> Ngày lễ
        </span>
        <span>
          <i className="k-rem" /> Reminder
        </span>
      </div>
      <div className="minical-agenda">
        <b>{sel === today ? 'Hôm nay' : parseDate(sel).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' })}</b>
        {agenda.evs.length + agenda.rems.length === 0 && <small className="muted">Không có lịch hẹn.</small>}
        {agenda.evs.map((e) => (
          <div key={e.key} className="ag-row" style={{ ['--c' as string]: e.color }}>
            <span className="ag-when">{e.when}</span>
            <span className="ag-title">{e.title}</span>
          </div>
        ))}
        {agenda.rems.map((r) => (
          <div key={r.key} className={`ag-row rem ${r.done ? 'done' : ''}`}>
            <span className="ag-when">{r.when}</span>
            <span className="ag-title">⏰ {r.title}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
