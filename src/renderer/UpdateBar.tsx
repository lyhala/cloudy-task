import { useEffect, useState } from 'react'

const { desktop } = window.api

/** Thanh báo bản mới đã tải xong: ở lại cho tới khi người dùng bấm, không tự tắt như thông báo thoáng. */
export function UpdateBar() {
  const [version, setVersion] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState<string | null>(null)
  const [restarting, setRestarting] = useState(false)

  useEffect(() => {
    // Cửa sổ mở sau lúc tải xong thì hỏi lại trạng thái.
    void desktop.updateReady().then((v) => v && setVersion(v))
    return desktop.onUpdateReady(setVersion)
  }, [])

  if (!version || dismissed === version) return null
  return (
    <div className="update-bar" role="alert">
      <b>Đã tải xong bản {version}</b>
      <p>Bản mới sẽ được cài khi bạn thoát app. Bạn có thể khởi động lại ngay để dùng luôn.</p>
      <div className="pop-actions">
        <button disabled={restarting} onClick={() => setDismissed(version)}>
          Đã hiểu
        </button>
        <button
          className="primary"
          disabled={restarting}
          onClick={() => {
            setRestarting(true)
            void desktop.restartToUpdate()
          }}
        >
          {restarting ? 'Đang cài, app sẽ tự mở lại…' : 'Khởi động lại để cập nhật'}
        </button>
      </div>
    </div>
  )
}
