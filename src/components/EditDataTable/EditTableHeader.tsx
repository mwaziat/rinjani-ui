import React from 'react'
import { CheckIcon, MinusIcon } from '../Icons'
import type { EditTableHeaderProps } from './EditDataTable.types'
import { getDepth, generateHeaderRows } from './EditDataTable.utils'
import { getSortKey, SortIndicator, TableHeaderContent } from '../TableSorting'


import { checkboxColorClasses, alignClasses } from './EditDataTable.styles'

export function EditTableHeader<T>({
  columns,
  leafColumns,
  rowSelection,
  actionColumn,
  color,
  scrolled,
  canScrollLeft,
  canScrollRight,
  resizable = false,
  columnWidths,
  stickyOffsets,
  headerRefs,
  selectionHeaderRef,
  actionHeaderRef,
  onResizeStart,
  currentPadding,
  headerBorderClass,
  cellBorderClass,
  isAllCurrentPageSelected,
  isIndeterminate,
  handleSelectAll,
  sorting,
  sortState,
  onSortChange,
}: EditTableHeaderProps<T>) {
  const maxDepth = getDepth(columns)
  const headerRows = generateHeaderRows(columns, maxDepth)
  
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
          {checked && !indeterminate && <CheckIcon size={14} className="text-white font-bold" />}
          {indeterminate && <MinusIcon size={14} className="text-white font-bold" />}
        </div>
      </label>
    )
  }

  return (
    <thead>
      {headerRows.map((rowCells, rowIndex) => (
        <tr key={rowIndex} className={`${headerBorderClass} text-neutral-500 capitalize text-xs tracking-wider bg-white`}>
          {rowIndex === 0 && rowSelection && (
            <th ref={selectionHeaderRef} rowSpan={maxDepth} className={`${currentPadding} font-semibold w-[1%] whitespace-nowrap bg-white ${scrolled ? 'sticky top-0 z-10 shadow-sm' : ''} ${cellBorderClass}`}>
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
              ? `sticky ${scrolled ? 'z-30' : 'z-20'} ${stickySide === 'left' && canScrollLeft ? 'shadow-[4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''} ${stickySide === 'right' && canScrollRight ? 'border-l border-neutral-200/80 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''}`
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
                className={`${currentPadding} font-semibold whitespace-nowrap bg-white ${stickySide ? '' : 'relative'} ${scrolled ? 'sticky top-0 z-10 shadow-sm' : ''} ${stickyClass} ${cellBorderClass} ${cell.column.align ? alignClasses[cell.column.align] : ''} ${cell.column.className || ''}`}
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
                    ? () => onSortChange(cell.column)
                    : undefined}
                  title={sorting?.multiple === false
                    ? 'Click to sort this column'
                    : 'Click to add this column to the sort order'}
                />
                {isResizable && (
                  <span
                    role="separator"
                    aria-orientation="vertical"
                    onMouseDown={(e) => onResizeStart(leafIdx, e)}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize select-none hover:bg-primary-400/60 active:bg-primary-500 transition-colors"
                  />
                )}
              </th>
            )
          })}
          {rowIndex === 0 && actionColumn && (
            <th ref={actionHeaderRef} rowSpan={maxDepth} className={`${currentPadding} max-md:p-2 font-semibold text-center whitespace-nowrap bg-white ${scrolled ? 'sticky top-0 z-30 shadow-sm' : ''} ${cellBorderClass} sticky right-0 z-20 ${canScrollRight ? 'border-l border-neutral-200/80 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''}`}>
              {actionColumn.header || 'Actions'}
            </th>
          )}
        </tr>
      ))}
    </thead>
  )
}
