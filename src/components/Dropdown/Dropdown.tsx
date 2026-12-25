'use client'

import React, { createContext, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDownIcon, ChevronUpIcon, ChevronLeftIcon, ChevronRightIcon } from '../Icons/general'
import type { DropdownProps, DropdownContentPosition } from './Dropdown.types'

import { baseStyles, getDropdownArrowStyle, sizes, radiusBySize, variants } from './Dropdown.styles'
import { VIEWPORT_PADDING, getArrowOffset, getPlacementCandidates, getPositionForPlacement, getOverflowScore, clampPosition } from './Dropdown.utils'
import { FORM_POPOVER_Z_INDEX } from '../../utils/layers'

export const DropdownContext = createContext<{ close: () => void } | null>(null)

/**
 * A highly versatile Dropdown menu component with smart positioning.
 * 
 * Automatically calculates the best position on screen to prevent overflowing the viewport.
 * Menus are rendered in a portal to prevent CSS clipping issues.
 * 
 * @example
 * ```tsx
 * <Dropdown label="Options" variant="soft" color="primary">
 *   <Dropdown.List>
 *     <Dropdown.Item leftIcon={<UserIcon size={16} />}>Profile</Dropdown.Item>
 *     <Dropdown.Item leftIcon={<SettingsIcon size={16} />}>Settings</Dropdown.Item>
 *     <Dropdown.Divider />
 *     <Dropdown.Item color="danger" leftIcon={<LogOutIcon size={16} />}>Logout</Dropdown.Item>
 *   </Dropdown.List>
 * </Dropdown>
 * ```
 */
export const Dropdown = React.forwardRef<HTMLButtonElement, DropdownProps>(({
  label,
  icon,
  children,
  color = 'primary',
  size = 'sm',
  variant = 'filled',
  placement = 'auto',
  showArrow = true,
  offset = 10,
  disabled = false,
  className = '',
  classNameList = '',
  id,
  isPill = false,
  'aria-label': ariaLabel,
}, ref) => {
  const [isOpen, setIsOpen] = useState(false)
  const [contentPosition, setContentPosition] = useState<DropdownContentPosition>({
    top: 0,
    left: 0,
    isPositioned: false,
    currentPlacement: placement === 'auto' ? 'bottom-start' : placement,
    arrowOffset: 0,
  })
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const pointerDownInsideRef = useRef(false)
  const generatedId = useId()
  const dropdownId = id || generatedId

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (pointerDownInsideRef.current) {
        pointerDownInsideRef.current = false
        return
      }

      const target = event.target as Node

      if (triggerRef.current?.contains(target) || contentRef.current?.contains(target)) {
        return
      }

      setIsOpen(false)
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape, true)

    return () => {
      pointerDownInsideRef.current = false
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape, true)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !triggerRef.current || !contentRef.current) {
      return
    }

    const updatePosition = () => {
      if (!triggerRef.current || !contentRef.current) {
        return
      }

      const triggerRect = triggerRef.current.getBoundingClientRect()
      const contentRect = contentRef.current.getBoundingClientRect()
      const candidates = getPlacementCandidates(placement)

      const bestPlacement = candidates
        .map((candidate) => {
          const rawPosition = getPositionForPlacement(triggerRect, contentRect, candidate, offset)

          return {
            candidate,
            rawPosition,
            overflowScore: getOverflowScore(rawPosition.top, rawPosition.left, contentRect),
          }
        })
        .sort((first, second) => first.overflowScore - second.overflowScore)[0]

      if (!bestPlacement) return

      const nextPosition = clampPosition(bestPlacement.rawPosition.top, bestPlacement.rawPosition.left, contentRect)

      setContentPosition({
        top: nextPosition.top,
        left: nextPosition.left,
        isPositioned: true,
        currentPlacement: bestPlacement.candidate,
        arrowOffset: getArrowOffset(triggerRect, nextPosition, contentRect, bestPlacement.candidate),
      })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [isOpen, placement, offset, children])

  const selectedVariant = variants[variant][color]
  const radiusStyle = isPill ? 'rounded-full' : radiusBySize[size]

  let ArrowIcon = isOpen ? ChevronUpIcon : ChevronDownIcon
  if (placement.startsWith('top')) {
    ArrowIcon = isOpen ? ChevronDownIcon : ChevronUpIcon
  } else if (placement.startsWith('left')) {
    ArrowIcon = isOpen ? ChevronRightIcon : ChevronLeftIcon
  } else if (placement.startsWith('right')) {
    ArrowIcon = isOpen ? ChevronLeftIcon : ChevronRightIcon
  }

  const isLeftPlacement = placement.startsWith('left') || placement.startsWith('top')

  const triggerContent = (
    <>
      {showArrow && isLeftPlacement && <ArrowIcon size={16} className="shrink-0" />}
      {icon && <span className="shrink-0">{icon}</span>}
      {label && <span className="whitespace-nowrap">{label}</span>}
      {showArrow && !isLeftPlacement && <ArrowIcon size={16} className="shrink-0" />}
    </>
  )

  const handleTriggerClick = () => {
    if (isOpen) {
      setIsOpen(false)
      return
    }

    const triggerRect = triggerRef.current?.getBoundingClientRect()

    setContentPosition({
      top: triggerRect ? triggerRect.bottom + offset : 0,
      left: triggerRect ? triggerRect.left : 0,
      isPositioned: false,
      currentPlacement: placement === 'auto' ? 'bottom-start' : placement,
      arrowOffset: 0,
    })

    setIsOpen(true)
  }

  const setRefs = (node: HTMLButtonElement | null) => {
    triggerRef.current = node
    if (typeof ref === 'function') {
      ref(node)
    } else if (ref) {
      ref.current = node
    }
  }

  const closeDropdown = useCallback(() => {
    setIsOpen(false)
  }, [])

  const dropdownContextValue = useMemo(() => ({ close: closeDropdown }), [closeDropdown])

  return (
    <>
      <button
        ref={setRefs}
        id={dropdownId}
        type="button"
        className={`${baseStyles} ${sizes[size]} ${radiusStyle} ${selectedVariant} ${className}`}
        onClick={handleTriggerClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        {triggerContent}
      </button>

      {isOpen && createPortal(
        <div
          ref={contentRef}
          onMouseDownCapture={() => {
            pointerDownInsideRef.current = true
          }}
          className={`fixed rounded-xl border border-neutral-200 bg-white shadow-xl animate-in fade-in zoom-in-95 duration-200 ${classNameList}`}
          style={{
            top: contentPosition.top,
            left: contentPosition.left,
            maxWidth: `calc(100vw - ${VIEWPORT_PADDING * 2}px)`,
            visibility: contentPosition.isPositioned ? 'visible' : 'hidden',
            pointerEvents: contentPosition.isPositioned ? 'auto' : 'none',
            zIndex: FORM_POPOVER_Z_INDEX,
          } as CSSProperties}
          role="menu"
          aria-labelledby={dropdownId}
        >
          {showArrow && (
            <div
              aria-hidden="true"
              style={getDropdownArrowStyle(contentPosition.currentPlacement, contentPosition.arrowOffset)}
            />
          )}
          <DropdownContext.Provider value={dropdownContextValue}>
            {children}
          </DropdownContext.Provider>
        </div>,
        document.body,
      )}
    </>
  )
})

Dropdown.displayName = 'Dropdown'
