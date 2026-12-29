'use client'

// Nút Back của điện thoại (và vuốt cạnh trên iPhone) đóng bảng đang mở thay vì rời quán.
// Mọi bảng dùng chung MỘT mục lịch sử: có bảng mở thì thêm mục, bảng cuối đóng thì bỏ mục đó đi, nên
// đóng bằng nút × rồi không phải bấm Back thừa. Chỉ dùng ở máy cảm ứng, máy tính giữ như cũ.
import {useEffect, useEffectEvent} from 'react'

const MARK = 'chillPanel'
type Panel = {close: () => void}
const panels: Panel[] = []
// Mục lịch sử của mình đang nằm trên cùng
let held = false
// Đã gọi history.back() để bỏ mục, đang chờ popstate của chính lần gọi đó
let dropping = false
let queued = false
let listening = false

const marked = () => (window.history.state as Record<string, unknown> | null)?.[MARK] === true

function settle() {
  queued = false
  if (dropping) return
  if (panels.length && !held) {
    held = true
    // Vừa từ trang khác quay lại đúng mục của mình (mở Điều khoản từ trong bảng) thì dùng lại mục đó
    if (!marked()) window.history.pushState({[MARK]: true}, '')
  } else if (!panels.length && held) {
    held = false
    // Mục trên cùng không còn là của mình (khách vừa bấm link sang trang khác) thì để yên
    if (!marked()) return
    dropping = true
    window.history.back()
  }
}
// Gộp lại một nhịp: đổi từ bảng này sang bảng kia không thêm rồi bỏ mục
function schedule() {
  if (queued) return
  queued = true
  window.setTimeout(settle, 0)
}
function onPop() {
  if (dropping) {
    dropping = false
    return schedule()
  }
  if (!held) return
  held = false
  panels[panels.length - 1]?.close()
  // Còn bảng khác bên dưới thì thêm lại mục cho lần Back sau
  schedule()
}

export function useBackClose(open: boolean, close: () => void) {
  const latest = useEffectEvent(() => close())
  useEffect(() => {
    if (!open || !window.matchMedia('(pointer: coarse)').matches) return
    if (!listening) {
      listening = true
      window.addEventListener('popstate', onPop)
    }
    const panel: Panel = {close: () => latest()}
    panels.push(panel)
    schedule()
    return () => {
      panels.splice(panels.indexOf(panel), 1)
      schedule()
    }
  }, [open])
}
