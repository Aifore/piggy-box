/** iPadOS 的 Safari 会自称 Mac，只能靠触点数量区分 */
export const isIOS =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

/** 是否已经从桌面图标打开（而不是在浏览器标签页里） */
export const isInstalled =
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
  (navigator as { standalone?: boolean }).standalone === true
