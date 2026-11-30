import { useEffect, useState } from 'react'
import { addDays, dateStr } from '@core/reminders'
import { DEFAULT_REMIND_TIME, setStatus } from '@core/tasks'
import { slotAt } from '@core/habits'
import type { Task } from '@core/types'
import { applyTheme } from './theme'

const { storage, desktop } = window.api

/** Cửa sổ nhắc nổi của task: đánh dấu xong, hoãn, hoặc đóng. */
export function TaskSticky({ id }: { id: string }) {
  const [task, setTask] = useState<Task | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    void storage.getSettings().then(applyTheme)
    void storage.listTasks().then((all) => {
      setTask(all.find((t) => t.id === id && !t.deletedAt) ?? null)
      setLoaded(true)
    })
  }, [id])

  if (!loaded) return null
  if (!task) return <div className="sticky-missing">Không tìm thấy task.</div>

  const done = async () => {
    // Đọc lại bản mới nhất để không ghi đè sửa đổi vừa làm ở cửa sổ chính.
    const latest = (await storage.listTasks()).find((t) => t.id === id) ?? task
    await storage.saveTask(setStatus(latest, 'done', Date.now()))
    void desktop.stickyClose()
  }
  const snooze = async (until: number) => {
    await desktop.snoozeTask(id, until)
    void desktop.stickyClose()
  }
  const tomorrow = () => slotAt(addDays(dateStr(new Date()), 1), task.remindTime || DEFAULT_REMIND_TIME)
  const due = task.end ? `Hạn ${task.end.slice(8)}/${task.end.slice(5, 7)}/${task.end.slice(0, 4)}` : 'Không có hạn'

  return (
    <div className="remind-paper task">
      <div className="remind-bar">
        <span>✅ Nhắc task</span>
        <button title="Đóng (task vẫn còn)" onClick={() => void desktop.stickyClose()}>
          ✕
        </button>
      </div>
      <h2>
        {task.starred ? '★ ' : ''}
        {task.title || '(Chưa đặt tên)'}
      </h2>
      <p className="remind-due">{due}</p>
      {task.notes && <p className="remind-notes">{task.notes.slice(0, 220)}</p>}
      <div className="remind-actions">
        <button className="primary" onClick={() => void done()}>
          ✓ Đã xong
        </button>
        <button onClick={() => void snooze(Date.now() + 10 * 60_000)}>Hoãn 10 phút</button>
        <button onClick={() => void snooze(Date.now() + 60 * 60_000)}>1 giờ</button>
        <button onClick={() => void snooze(tomorrow())}>Ngày mai</button>
      </div>
    </div>
  )
}
