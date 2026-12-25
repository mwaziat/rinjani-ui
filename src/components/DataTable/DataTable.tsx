import React, { useRef, useState, useEffect } from 'react'
import { Toolbar } from './Toolbar'
import { Pagination } from './Pagination'
import { ActionColumn } from './ActionColumn'
import { CheckIcon, MinusIcon, ChevronRightIcon } from '../Icons'
import { getSortKey, sortRows, SortIndicator, TableHeaderContent, toggleSortState } from '../TableSorting'
import type { DataTableProps, ColumnDef } from './DataTable.types'
import type { SortState } from '../TableSorting'
import { hoverColorClasses, stripedColorClasses, checkboxColorClasses, alignClasses } from './DataTable.styles'
import { getDepth, getLeafColumns, generateHeaderRows } from './DataTable.utils'
import { useRinjaniLocale } from '../../i18n'
import { useTableLayout } from '../../hooks/useTableLayout'

export function DataTable<T>({
  data,
  columns,
  variant = 'default',
  color = 'primary',
  size,
  toolbar,
  actionColumn,
  sorting,
  pagination,
  loading = false,
  loadingVariant = 'spinner',
  scrolled = false,
  maxHeight,
  resizable = false,
  className = '',
  rowKey,
  emptyDisplay,
  rowSelection,
  expandable,
  contained = true,
}: DataTableProps<T>) {
  const effectiveSize = size ?? (variant === 'compact' ? 'xs' : 'sm')
  const { messages } = useRinjaniLocale()
  const tableContainerRef = useRef<HTMLDivElement>(null)
  const [scrollState, setScrollState] = useState({ left: false, right: false })
  const [localSelectedKeys, setLocalSelectedKeys] = useState<(string | number)[]>([])
  const [expandedRowKeys, setExpandedRowKeys] = useState<(string | number)[]>([])


  useEffect(() => {
    const updateScrollState = () => {
      const el = tableContainerRef.current
      if (!el) return
      const nextLeft = el.scrollLeft > 0
      const nextRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setScrollState((prev) => (prev.left === nextLeft && prev.right === nextRight ? prev : { left: nextLeft, right: nextRight }))
    }
    const el = tableContainerRef.current
    updateScrollState()
    el?.addEventListener('scroll', updateScrollState)
    window.addEventListener('resize', updateScrollState)
    const resizeObserver = typeof ResizeObserver !== 'undefined' && el
      ? new ResizeObserver(updateScrollState)
      : null
    if (resizeObserver && el) {
      resizeObserver.observe(el)
      if (el.firstElementChild) resizeObserver.observe(el.firstElementChild)
    }
    return () => {
      el?.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
      resizeObserver?.disconnect()
    }
  }, [data.length, columns.length])

  const paddingClasses = {
    compact: 'p-2 text-xs',
    comfortable: 'p-4 text-sm',
    spacious: 'p-6 text-base',
  }

  const isCompact = variant === 'compact'
  const isSpacious = variant === 'spacious'
  const currentPadding = isCompact ? paddingClasses.compact : isSpacious ? paddingClasses.spacious : paddingClasses.comfortable

  const isBordered = variant === 'bordered'
  const isBorderless = variant === 'borderless'
  const isStriped = variant === 'striped'
  const isHover = variant === 'hover' || variant === 'default'

  const borderClass = isBorderless ? 'border-0' : 'border border-neutral-200'
  const cellBorderClass = isBordered ? 'border border-neutral-300' : isBorderless ? 'border-0' : 'border-b border-neutral-200'
  const headerBorderClass = isBordered ? 'border border-neutral-300' : isBorderless ? 'border-0' : 'border-b-2 border-neutral-200'

  const pageOffset = pagination ? (pagination.page - 1) * pagination.limit : 0

  const [localSortState, setLocalSortState] = useState<SortState[]>(() => sorting?.defaultState ?? [])
  const sortState = sorting?.state ?? localSortState

  // --- Row Selection Logic ---
  const currentSelectedKeys = rowSelection?.selectedRowKeys !== undefined 
    ? rowSelection.selectedRowKeys 
    : localSelectedKeys

  const updateSelectedKeys = (newKeys: (string | number)[]) => {
    if (rowSelection?.selectedRowKeys === undefined) {
      setLocalSelectedKeys(newKeys)
    }
    rowSelection?.onSelectionChange?.(newKeys)
  }

  const currentPageKeys = data.map((row, idx) => rowKey ? rowKey(row) : idx)
  const isAllCurrentPageSelected = currentPageKeys.length > 0 && currentPageKeys.every(k => currentSelectedKeys.includes(k))
  const isSomeCurrentPageSelected = currentPageKeys.length > 0 && currentPageKeys.some(k => currentSelectedKeys.includes(k))
  const isIndeterminate = isSomeCurrentPageSelected && !isAllCurrentPageSelected

  const handleSelectAll = (checked: boolean) => {
    const newKeys = new Set(currentSelectedKeys)
    if (checked) {
      currentPageKeys.forEach(k => newKeys.add(k))
    } else {
      currentPageKeys.forEach(k => newKeys.delete(k))
    }
    updateSelectedKeys(Array.from(newKeys))
  }

  const handleSelectRow = (key: string | number, checked: boolean) => {
    const newKeys = new Set(currentSelectedKeys)
    if (checked) newKeys.add(key)
    else newKeys.delete(key)
    updateSelectedKeys(Array.from(newKeys))
  }

  const renderCheckbox = (checked: boolean, indeterminate: boolean, onChange: (checked: boolean) => void) => {
    return (
      <label className="relative shrink-0 flex items-center justify-center cursor-pointer group m-0 p-0">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <div className={`
          flex items-center justify-center border transition-all h-5 w-5 min-w-5 min-h-5 shrink-0 rounded-sm
          ${checked || indeterminate ? checkboxColorClasses[color] : 'border-neutral-300 bg-white text-transparent group-hover:border-neutral-400'}
        `}>
          {checked && !indeterminate && <CheckIcon size={14} strokeWidth={4} className="text-white" />}
          {indeterminate && <MinusIcon size={14} strokeWidth={4} className="text-white" />}
        </div>
      </label>
    )
  }

  const toggleExpand = (key: string | number) => {
    setExpandedRowKeys(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    )
  }

  const maxDepth = getDepth(columns)
  const leafColumns = getLeafColumns(columns)
  const headerRows = generateHeaderRows(columns, maxDepth)
  const {
    headerRefs,
    expandableHeaderRef,
    selectionHeaderRef,
    actionHeaderRef,
    columnWidths,
    stickyOffsets,
    startResize,
  } = useTableLayout(leafColumns.map((col) => col.sticky))

  const handleSortChange = (column: ColumnDef<T>) => {
    if (!sorting || !column.sortable) return
    const key = getSortKey(column)
    if (!key) return

    const nextState = toggleSortState(sortState, key, sorting.multiple !== false)
    if (sorting.state === undefined) setLocalSortState(nextState)
    sorting.onSortChange?.(nextState)
  }

  const displayedData = sorting?.mode === 'server'
    ? data
    : sortRows(data, sortState, leafColumns, (row, column) => {
        if (column.sortValue) return column.sortValue(row)
        return column.accessorKey !== undefined ? row[column.accessorKey as keyof T] : undefined
      })

  const totalColumnsCount = leafColumns.length + (actionColumn ? 1 : 0) + (rowSelection ? 1 : 0) + (expandable ? 1 : 0)

  const containerClasses = contained 
    ? `bg-white rounded-xl ${borderClass} shadow-sm w-full ${className}`
    : `w-full ${className}`

  const isStickyHeader = Boolean(scrolled || maxHeight !== undefined)
  const resolvedMaxHeight = maxHeight !== undefined
    ? (typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight)
    : undefined

  return (
    <div className={containerClasses}>
      
      {toolbar && (
        <Toolbar config={{ color, size: effectiveSize, ...toolbar }} selectedRowKeys={currentSelectedKeys} />
      )}

      <div 
        ref={tableContainerRef} 
        className={`w-full overflow-x-auto ${resolvedMaxHeight ? 'overflow-y-auto' : ''}`}
        style={resolvedMaxHeight ? { maxHeight: resolvedMaxHeight } : undefined}
      >
        <table className={`w-full text-left border-collapse`}>
          <thead>
            {headerRows.map((rowCells, rowIndex) => (
              <tr key={rowIndex} className={`${headerBorderClass} text-neutral-500 capitalize text-xs tracking-wider bg-white`}>
                {rowIndex === 0 && expandable && (
                  <th ref={expandableHeaderRef} rowSpan={maxDepth} className={`${currentPadding} w-[1%] whitespace-nowrap bg-white ${isStickyHeader ? 'sticky top-0 z-10 shadow-sm' : ''} ${cellBorderClass}`}>
                    {/* Empty header for expander */}
                  </th>
                )}
                {rowIndex === 0 && rowSelection && (
                  <th ref={selectionHeaderRef} rowSpan={maxDepth} className={`${currentPadding} font-semibold w-[1%] whitespace-nowrap bg-white ${isStickyHeader ? 'sticky top-0 z-10 shadow-sm' : ''} ${cellBorderClass}`}>
                    {renderCheckbox(isAllCurrentPageSelected, isIndeterminate, handleSelectAll)}
                  </th>
                )}
                {rowCells.map((cell, cellIdx) => {
                  const leafIdx = cell.colSpan === 1 ? leafColumns.indexOf(cell.column) : -1
                  const isLeaf = leafIdx >= 0
                  const isResizable = isLeaf && (cell.column.resizable ?? resizable)
                  const stickySide = isLeaf ? cell.column.sticky : undefined
                  const colWidth = isLeaf ? (columnWidths[leafIdx] ?? cell.column.width) : cell.column.width
                  const stickyStyle: React.CSSProperties = stickySide === 'left'
                    ? { left: stickyOffsets.left[leafIdx] ?? 0 }
                    : stickySide === 'right'
                      ? { right: stickyOffsets.right[leafIdx] ?? 0 }
                      : {}
                  const stickyClass = stickySide
                    ? `sticky ${isStickyHeader ? 'z-30' : 'z-20'} ${stickySide === 'left' && scrollState.left ? 'shadow-[4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''} ${stickySide === 'right' && scrollState.right ? 'border-l border-neutral-200/80 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''}`
                    : ''

                  return (
                    <th 
                      key={cellIdx}
                      ref={(el) => {
                        if (isLeaf) headerRefs.current[leafIdx] = el
                      }}
                      colSpan={cell.colSpan}
                      rowSpan={cell.rowSpan}
                      aria-sort={(() => {
                        const key = getSortKey(cell.column)
                        const sort = key ? sortState.find((item) => item.key === key) : undefined
                        return sort?.direction === 'asc' ? 'ascending' : sort?.direction === 'desc' ? 'descending' : undefined
                      })()}
                      className={`${currentPadding} font-semibold whitespace-nowrap bg-white ${stickySide ? '' : 'relative'} ${isStickyHeader ? 'sticky top-0 z-10 shadow-sm' : ''} ${stickyClass} ${cellBorderClass} ${cell.column.align ? alignClasses[cell.column.align] : ''} ${cell.column.className || ''}`}
                      style={{ width: colWidth, minWidth: colWidth, maxWidth: colWidth, ...stickyStyle }}
                    >
                      <TableHeaderContent
                        header={cell.column.header}
                        autoWrap={cell.column.autoWrap}
                        sortIndicator={sorting && cell.column.sortable && getSortKey(cell.column) ? (
                          <SortIndicator
                            direction={sortState.find((item) => item.key === getSortKey(cell.column))?.direction}
                            priority={sortState.findIndex((item) => item.key === getSortKey(cell.column)) >= 0
                              ? sortState.findIndex((item) => item.key === getSortKey(cell.column))
                              : undefined}
                          />
                        ) : undefined}
                        onSort={sorting && cell.column.sortable && getSortKey(cell.column)
                          ? () => handleSortChange(cell.column)
                          : undefined}
                        title={sorting?.multiple === false
                          ? 'Click to sort this column'
                          : 'Click to add this column to the sort order'}
                      />
                      {isResizable && (
                        <span
                          role="separator"
                          aria-orientation="vertical"
                          onMouseDown={(e) => startResize(leafIdx, e)}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize select-none hover:bg-primary-400/60 active:bg-primary-500 transition-colors"
                        />
                      )}
                    </th>
                  )
                })}
                {rowIndex === 0 && actionColumn && (
                  <th ref={actionHeaderRef} rowSpan={maxDepth} className={`${currentPadding} max-md:p-2 font-semibold text-center whitespace-nowrap bg-white ${isStickyHeader ? 'sticky top-0 z-30 shadow-sm' : ''} ${cellBorderClass} sticky right-0 z-20 ${scrollState.right ? 'border-l border-neutral-200/80 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''}`}>
                    {actionColumn.header || 'Actions'}
                  </th>
                )}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading ? (
              loadingVariant === 'skeleton' ? (
                Array.from({ length: pagination?.limit || 5 }).map((_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`} className="bg-white">
                    {expandable && (
                      <td className={`${currentPadding} ${cellBorderClass} w-[1%] whitespace-nowrap`}>
                        <div className="h-5 w-5 bg-neutral-200 animate-pulse rounded-full"></div>
                      </td>
                    )}
                    {rowSelection && (
                      <td className={`${currentPadding} ${cellBorderClass} w-[1%] whitespace-nowrap`}>
                        <div className="h-5 w-5 bg-neutral-200 animate-pulse rounded-sm"></div>
                      </td>
                    )}
                    {leafColumns.map((col, colIndex) => (
                      <td key={`skeleton-col-${colIndex}`} className={`${currentPadding} ${cellBorderClass}`}>
                        <div className="h-4 bg-neutral-200 animate-pulse rounded w-3/4"></div>
                      </td>
                    ))}
                    {actionColumn && (
                      <td className={`${currentPadding} ${cellBorderClass}`}>
                        <div className="h-4 bg-neutral-200 animate-pulse rounded w-8 mx-auto"></div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={totalColumnsCount} className="py-12 text-center text-neutral-500">
                    <div className="flex flex-col items-center justify-center gap-4">
                      <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                      <span className="font-medium text-neutral-600">{messages.dataTable.loading}</span>
                    </div>
                  </td>
                </tr>
              )
            ) : displayedData.length === 0 ? (
              <tr>
                <td colSpan={totalColumnsCount} className="p-8 text-center text-neutral-500">
                  {emptyDisplay || messages.dataTable.noData}
                </td>
              </tr>
            ) : (
              displayedData.map((row, rowIndex) => {
                const globalRowIndex = pageOffset + rowIndex
                const key = rowKey ? rowKey(row) : rowIndex
                const isSelected = currentSelectedKeys.includes(key)
                const isExpanded = expandedRowKeys.includes(key)
                
                const canExpand = expandable?.rowExpandable ? expandable.rowExpandable(row) : true

                return (
                  <React.Fragment key={key}>
                    <tr 
                      className={`
                        ${isStriped && rowIndex % 2 === 1 ? stripedColorClasses[color] : 'bg-white'} 
                        ${isHover ? `${hoverColorClasses[color]} transition-colors` : ''}
                        ${isSelected ? stripedColorClasses[color] : ''} 
                      `}
                    >
                      {expandable && (
                        <td className={`${currentPadding} ${cellBorderClass} w-[1%] whitespace-nowrap`}>
                          {canExpand && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(key)}
                              className="p-1 rounded-md hover:bg-neutral-100 text-neutral-500 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                            >
                              <div className={`transform transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}>
                                <ChevronRightIcon size={18} />
                              </div>
                            </button>
                          )}
                        </td>
                      )}
                      {rowSelection && (
                        <td className={`${currentPadding} ${cellBorderClass} w-[1%] whitespace-nowrap`}>
                          {renderCheckbox(isSelected, false, (checked) => handleSelectRow(key, checked))}
                        </td>
                      )}
                      {leafColumns.map((col, colIndex) => {
                        const cellValue = col.accessorKey ? row[col.accessorKey as keyof T] : undefined
                        const colWidth = columnWidths[colIndex] ?? col.width
                        const stickyStyle: React.CSSProperties = col.sticky === 'left'
                          ? { left: stickyOffsets.left[colIndex] ?? 0 }
                          : col.sticky === 'right'
                            ? { right: stickyOffsets.right[colIndex] ?? 0 }
                            : {}
                        const stickyClass = col.sticky
                          ? `sticky z-10 bg-inherit ${col.sticky === 'left' && scrollState.left ? 'shadow-[4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''} ${col.sticky === 'right' && scrollState.right ? 'border-l border-neutral-200/80 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''}`
                          : ''
                        const autoWidthClass = colWidth === undefined && !col.className?.includes('whitespace-') ? 'whitespace-nowrap' : ''
                        
                        return (
                          <td 
                            key={colIndex} 
                            className={`${currentPadding} ${cellBorderClass} text-neutral-700 ${autoWidthClass} ${stickyClass} ${col.align ? alignClasses[col.align] : ''} ${col.className || ''}`}
                            style={{ width: colWidth, minWidth: colWidth, maxWidth: colWidth, ...stickyStyle }}
                          >
                            {col.cell ? col.cell(row, globalRowIndex) : (cellValue as React.ReactNode)}
                          </td>
                        )
                      })}

                      {actionColumn && (
                        <td className={`${currentPadding} max-md:p-2 ${cellBorderClass} text-center sticky right-0 z-10 bg-inherit ${scrollState.right ? 'border-l border-neutral-200/80 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''}`}>
                          <ActionColumn config={{ color, size: effectiveSize, ...actionColumn }} row={row} />
                        </td>
                      )}
                    </tr>
                    
                    {expandable && isExpanded && canExpand && (
                      <tr className="bg-neutral-50/50 border-b border-neutral-200">
                        <td colSpan={totalColumnsCount} className="p-0">
                          <div className="overflow-hidden animate-in slide-in-from-top-2 fade-in duration-200">
                            {expandable.expandedRowRender(row, globalRowIndex)}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {!loading && pagination && (
        <Pagination config={{ size: effectiveSize, ...pagination, color }} />
      )}
    </div>
  )
}
