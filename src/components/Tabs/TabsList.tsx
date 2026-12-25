'use client'

import React, { useEffect, useRef } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon, ChevronDownIcon } from '../Icons'
import { useTabsContext } from './Tabs.context'
import type { TabsListProps } from './Tabs.types'

export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(({ className = '', scrollable = false, children }, ref) => {
  const { activeTab, variant, placement, align } = useTabsContext()
  const isVerticalMode = placement === 'vertical-left' || placement === 'vertical-right'
  const isHorizontalMode = placement === 'horizontal-top' || placement === 'horizontal-bottom'
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!scrollable) return
    const frameId = window.requestAnimationFrame(() => {
      const container = scrollRef.current
      if (!container) return

      const activeEl = container.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      if (!activeEl) return

      const containerRect = container.getBoundingClientRect()
      const activeRect = activeEl.getBoundingClientRect()

      if (isVerticalMode) {
        if (activeRect.top < containerRect.top || activeRect.bottom > containerRect.bottom) {
          const targetTop = container.scrollTop + (activeRect.top - containerRect.top) - (container.clientHeight - activeRect.height) / 2
          container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' })
        }
      } else if (activeRect.left < containerRect.left || activeRect.right > containerRect.right) {
        const targetLeft = container.scrollLeft + (activeRect.left - containerRect.left) - (container.clientWidth - activeRect.width) / 2
        container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
      }
    })
    return () => window.cancelAnimationFrame(frameId)
  }, [activeTab, scrollable, isVerticalMode])

  const scroll = (dir: 'prev' | 'next') => {
    const el = scrollRef.current
    if (!el) return
    const amount = 120
    if (!scrollable) return

    if (isVerticalMode) {
      el.scrollBy({ top: dir === 'next' ? amount : -amount, behavior: 'smooth' })
    }

    if (isHorizontalMode) {
      el.scrollBy({ left: dir === 'next' ? amount : -amount, behavior: 'smooth' })
    }
  }

  let containerBorderClass = ''
  if (variant === 'line') {
    if (placement === 'vertical-left') containerBorderClass = 'border-r border-neutral-200'
    else if (placement === 'vertical-right') containerBorderClass = 'border-l border-neutral-200'
    else if (placement === 'horizontal-top') containerBorderClass = 'border-b border-neutral-200'
    else if (placement === 'horizontal-bottom') containerBorderClass = 'border-t border-neutral-200'
  } else {
    containerBorderClass = 'p-1.5 rounded-xl bg-neutral-50/50'
  }

  const mainAxisAlignMap: Record<string, string> = { left: 'justify-start', center: 'justify-center', right: 'justify-end', fullWidth: 'justify-start' }
  const mainAxisAlign = mainAxisAlignMap[align] || 'justify-start'

  const listClass = isVerticalMode
    ? `flex flex-col items-stretch ${mainAxisAlign} ${scrollable ? 'overflow-y-auto overflow-x-hidden py-1 no-scrollbar' : 'overflow-visible'}`
    : `flex flex-row items-center ${mainAxisAlign} ${scrollable ? 'overflow-x-auto overflow-y-hidden px-1 no-scrollbar' : 'overflow-visible'}`

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const nextKey = isVerticalMode ? 'ArrowDown' : 'ArrowRight'
    const prevKey = isVerticalMode ? 'ArrowUp' : 'ArrowLeft'
    if (event.key !== nextKey && event.key !== prevKey && event.key !== 'Home' && event.key !== 'End') {
      return
    }

    const container = scrollRef.current
    if (!container) return

    const tabs = Array.from(container.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])'))
    if (tabs.length === 0) return

    const currentIndex = tabs.indexOf(document.activeElement as HTMLButtonElement)
    let nextIndex = 0
    if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1
    } else if (event.key === nextKey) {
      nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % tabs.length
    } else {
      nextIndex = currentIndex === -1 ? tabs.length - 1 : (currentIndex - 1 + tabs.length) % tabs.length
    }

    event.preventDefault()
    const targetTab = tabs[nextIndex]
    if (targetTab) {
      targetTab.focus()
      targetTab.click()
    }
  }

  return (
    <div ref={ref} className={`relative flex ${isVerticalMode ? 'flex-col' : 'flex-row'} items-center gap-1 ${containerBorderClass} ${className}`}>
      {scrollable && (
        <button
          type="button"
          onClick={() => scroll('prev')}
          className="shrink-0 rounded p-0.5 text-neutral-500 hover:text-neutral-700 transition-colors"
          aria-label="previous"
        >
          {isVerticalMode ? <ChevronUpIcon size={14} /> : <ChevronLeftIcon size={14} />}
        </button>
      )}

      <div
        ref={scrollRef}
        role="tablist"
        aria-orientation={isVerticalMode ? 'vertical' : 'horizontal'}
        onKeyDown={handleKeyDown}
        style={scrollable ? { scrollbarWidth: 'none' } : undefined}
        className={`flex-1 min-w-0 ${isVerticalMode ? 'w-full' : ''} ${listClass}`}
      >
        {children}
      </div>

      {scrollable && (
        <button
          type="button"
          onClick={() => scroll('next')}
          className="shrink-0 rounded p-0.5 text-neutral-500 hover:text-neutral-700 transition-colors"
          aria-label="next"
        >
          {isVerticalMode ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
        </button>
      )}
    </div>
  )
})

TabsList.displayName = 'TabsList'
