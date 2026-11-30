// Gõ tiếng Việt (nhất là trên Mac): lúc nhấn Enter, chữ cuối có thể còn đang gõ dở trong bộ gõ.
// Nếu xử lý Enter ngay (tạo task rồi xóa ô), bộ gõ chốt chữ đó sau, làm chữ cuối bị lặp lại trong ô.
// Cách sửa chung cho mọi ô nhập một dòng: giữ lại phím Enter đó, đợi bộ gõ chốt xong rồi phát lại một Enter thường.

export function installImeEnterGuard(root: Window = window): void {
  const waiting = new WeakSet<EventTarget>()
  root.addEventListener(
    'keydown',
    (e: KeyboardEvent) => {
      const el = e.target
      if (e.key !== 'Enter' || !(el instanceof HTMLInputElement)) return
      // keyCode 229: phím đang được bộ gõ xử lý.
      if (!e.isComposing && e.keyCode !== 229) return
      // Chặn trước khi tới các ô: giao diện chỉ nhận Enter được phát lại bên dưới.
      e.stopImmediatePropagation()
      if (waiting.has(el)) return
      waiting.add(el)
      el.addEventListener(
        'compositionend',
        () => {
          // Đợi một nhịp để giá trị cuối cùng vào ô và giao diện cập nhật xong.
          window.setTimeout(() => {
            waiting.delete(el)
            el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
          }, 30)
        },
        { once: true }
      )
    },
    true
  )
}
