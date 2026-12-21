export const DRAWER_Z_INDEX = 9_999
export const MODAL_Z_INDEX = 10_000
export const FEEDBACK_Z_INDEX = 2_147_482_000
export const NOTIFICATION_Z_INDEX = 2_147_483_000
export const LIGHTBOX_Z_INDEX = 2_147_483_500
export const TOOLTIP_Z_INDEX = 2_147_483_600
export const FORM_POPOVER_Z_INDEX = 1_000_000

let overlayZIndexSeed = MODAL_Z_INDEX
let bodyScrollLockCount = 0
let previousBodyOverflow = ''
const overlayStack: symbol[] = []

export const getNextOverlayZIndex = (): number => {
  overlayZIndexSeed += 2
  return overlayZIndexSeed
}

export const pushOverlay = (id: symbol): void => {
  const index = overlayStack.indexOf(id)
  if (index !== -1) {
    overlayStack.splice(index, 1)
  }
  overlayStack.push(id)
}

export const removeOverlay = (id: symbol): void => {
  const index = overlayStack.indexOf(id)
  if (index !== -1) {
    overlayStack.splice(index, 1)
  }
}

export const isTopOverlay = (id: symbol): boolean => {
  return overlayStack.length > 0 && overlayStack[overlayStack.length - 1] === id
}

export const acquireBodyScrollLock = (): void => {
  if (typeof document === 'undefined') return
  if (bodyScrollLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  bodyScrollLockCount += 1
}

export const releaseBodyScrollLock = (): void => {
  if (typeof document === 'undefined') return
  bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1)
  if (bodyScrollLockCount === 0) {
    document.body.style.overflow = previousBodyOverflow
  }
}
