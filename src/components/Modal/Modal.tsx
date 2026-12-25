'use client'

import React, { createContext, useEffect, useId, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { ModalProps } from './Modal.types'
import { sizeClasses } from './Modal.styles'
import { useIsHydrated } from '../../hooks/useIsHydrated'
import {
  acquireBodyScrollLock,
  getNextOverlayZIndex,
  isTopOverlay,
  MODAL_Z_INDEX,
  pushOverlay,
  releaseBodyScrollLock,
  removeOverlay,
} from '../../utils/layers'

export const ModalContext = createContext<{ titleId: string } | null>(null)

/**
 * A highly customizable modal dialog component.
 * 
 * Modals overlay the main interface to focus the user's attention on a specific task or piece of information.
 * Supports dynamic stacking (multiple modals) with proper z-index management and scroll locking.
 * 
 * @example
 * ```tsx
 * const [isOpen, setIsOpen] = useState(false)
 * 
 * return (
 *   <>
 *     <Button onClick={() => setIsOpen(true)}>Open Modal</Button>
 *     <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} size="md">
 *       <Modal.Header title="Terms of Service" onClose={() => setIsOpen(false)} />
 *       <Modal.Content>
 *         <p>Please read our terms carefully before proceeding...</p>
 *       </Modal.Content>
 *       <Modal.Footer>
 *         <Button variant="soft" onClick={() => setIsOpen(false)}>Decline</Button>
 *         <Button onClick={() => setIsOpen(false)}>Accept</Button>
 *       </Modal.Footer>
 *     </Modal>
 *   </>
 * )
 * ```
 */
export const Modal = React.forwardRef<HTMLDivElement, ModalProps>(({ 
  isOpen, 
  onClose, 
  children, 
  size = 'md', 
  scrollMode = 'content', 
  closeOnOutsideClick = false, 
  className = '' 
}, ref) => {
  const backdropRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const alignRef = useRef<HTMLDivElement>(null)
  const baseZIndex = useRef(MODAL_Z_INDEX)
  const isHydrated = useIsHydrated()
  const titleId = useId()
  const modalContextValue = useMemo(() => ({ titleId }), [titleId])

  useEffect(() => {
    if (!isOpen) return

    const zIndex = getNextOverlayZIndex()
    baseZIndex.current = zIndex

    if (wrapperRef.current) wrapperRef.current.style.zIndex = `${zIndex + 1}`
    if (backdropRef.current) backdropRef.current.style.zIndex = `${zIndex}`
    if (alignRef.current) alignRef.current.style.zIndex = `${zIndex + 1}`
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || scrollMode !== 'content') return

    acquireBodyScrollLock()
    return () => {
      releaseBodyScrollLock()
    }
  }, [isOpen, scrollMode])

  useEffect(() => {
    if (!isOpen) return

    const overlayId = Symbol('modal')
    pushOverlay(overlayId)

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && isTopOverlay(overlayId)) {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleEsc)
    return () => {
      window.removeEventListener('keydown', handleEsc)
      removeOverlay(overlayId)
    }
  }, [isOpen, onClose])



  const wrapperClasses = scrollMode === 'dialog'
    ? 'fixed inset-0 p-4 overflow-y-auto'
    : 'fixed inset-0 p-4'

  const alignClasses = scrollMode === 'dialog'
    ? 'relative min-h-full flex items-start justify-center'
    : 'relative min-h-full flex items-center justify-center'

  const modalHeightClasses = scrollMode === 'content'
    ? size === 'full'
      ? 'h-[95dvh]'
      : 'max-h-[calc(100dvh-2rem)]'
    : ''

  if (!isHydrated) return null

  return createPortal(
    <div ref={wrapperRef} className={`${wrapperClasses} ${isOpen ? 'visible' : 'invisible delay-300'}`} style={{ zIndex: baseZIndex.current + 1 }}>
      <div
        ref={backdropRef}
        className={`fixed inset-0 bg-neutral-950/40 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        style={{ zIndex: baseZIndex.current }}
        onClick={closeOnOutsideClick ? onClose : undefined}
      />

      <div ref={alignRef} className={alignClasses} style={{ zIndex: baseZIndex.current + 1 }}>
        <ModalContext.Provider value={modalContextValue}>
          <div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={`relative w-full bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ease-out ${isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4'} ${sizeClasses[size]} ${modalHeightClasses} ${className}`}
          >
            {children}
          </div>
        </ModalContext.Provider>
      </div>
    </div>,
    document.body
  )
})

Modal.displayName = 'Modal'
