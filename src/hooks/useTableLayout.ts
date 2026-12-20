import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'

export type StickySide = 'left' | 'right'

interface StickyOffsets {
  left: Record<number, number>
  right: Record<number, number>
}

const areOffsetMapsEqual = (a: Record<number, number>, b: Record<number, number>) => {
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  return keysA.every((key) => a[Number(key)] === b[Number(key)])
}

/**
 * Manages column resize state (via header drag) and cumulative sticky column
 * left/right offsets for both DataTable and EditDataTable.
 */
export function useTableLayout(stickySides: Array<StickySide | undefined>) {
  const headerRefs = useRef<Array<HTMLTableCellElement | null>>([])
  const expandableHeaderRef = useRef<HTMLTableCellElement | null>(null)
  const selectionHeaderRef = useRef<HTMLTableCellElement | null>(null)
  const actionHeaderRef = useRef<HTMLTableCellElement | null>(null)
  const cleanupDragRef = useRef<(() => void) | null>(null)

  const [columnWidths, setColumnWidths] = useState<Record<number, number>>({})
  const [stickyOffsets, setStickyOffsets] = useState<StickyOffsets>({ left: {}, right: {} })

  const stickySignature = stickySides.map((side) => side ?? '').join('|')

  const recalculateStickyOffsets = useCallback(() => {
    const left: Record<number, number> = {}
    const right: Record<number, number> = {}

    let leftAcc =
      (expandableHeaderRef.current?.offsetWidth ?? 0) +
      (selectionHeaderRef.current?.offsetWidth ?? 0)

    stickySides.forEach((side, index) => {
      if (side === 'left') {
        left[index] = leftAcc
        leftAcc += columnWidths[index] ?? headerRefs.current[index]?.offsetWidth ?? 0
      }
    })

    let rightAcc = actionHeaderRef.current?.offsetWidth ?? 0

    for (let index = stickySides.length - 1; index >= 0; index -= 1) {
      if (stickySides[index] === 'right') {
        right[index] = rightAcc
        rightAcc += columnWidths[index] ?? headerRefs.current[index]?.offsetWidth ?? 0
      }
    }

    setStickyOffsets((prev) => {
      if (areOffsetMapsEqual(prev.left, left) && areOffsetMapsEqual(prev.right, right)) {
        return prev
      }
      return { left, right }
    })
  }, [columnWidths, stickySides])

  useEffect(() => {
    recalculateStickyOffsets()
  }, [recalculateStickyOffsets, stickySignature])

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.()
    }
  }, [])

  const startResize = useCallback((colIndex: number, event: React.MouseEvent<HTMLSpanElement>) => {
    event.preventDefault()
    event.stopPropagation()

    cleanupDragRef.current?.()

    const headerEl = headerRefs.current[colIndex]
    const startWidth = columnWidths[colIndex] ?? headerEl?.getBoundingClientRect().width ?? 120
    const startX = event.clientX

    const previousCursor = document.body.style.cursor
    const previousUserSelect = document.body.style.userSelect
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const nextWidth = Math.max(60, Math.round(startWidth + (moveEvent.clientX - startX)))
      setColumnWidths((prev) => (prev[colIndex] === nextWidth ? prev : { ...prev, [colIndex]: nextWidth }))
    }

    const cleanup = () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = previousCursor
      document.body.style.userSelect = previousUserSelect
      cleanupDragRef.current = null
    }

    const handleMouseUp = () => {
      cleanup()
    }

    cleanupDragRef.current = cleanup
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }, [columnWidths])

  return {
    headerRefs,
    expandableHeaderRef,
    selectionHeaderRef,
    actionHeaderRef,
    columnWidths,
    stickyOffsets,
    startResize,
  }
}
