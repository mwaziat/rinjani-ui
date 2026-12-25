import React, { useRef, useState, useEffect } from 'react'
import { EditToolbar } from './EditToolbar'
import { EditPagination } from './EditPagination'
import { EditActionColumn } from './EditActionColumn'
import { CheckIcon } from '../Icons'
import { EditEditableCell } from './EditEditableCell'
import { EditTableHeader } from './EditTableHeader'
import { EditTableLoading } from './EditTableLoading'
import type { EditDataTableProps, EditTableRowState, EditRowUpdater, EditRowStateUpdater } from './EditDataTable.types'
import { paddingClasses, hoverColorClasses, stripedColorClasses, checkboxColorClasses, alignClasses } from './EditDataTable.styles'
import { getLeafColumns } from './EditDataTable.utils'
import { getSortKey, sortRows, toggleSortState } from '../TableSorting'
import type { SortState } from '../TableSorting'
import { useRinjaniLocale } from '../../i18n'
import { useTableLayout } from '../../hooks/useTableLayout'

export function EditDataTable<T>({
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
  contained = true,
}: EditDataTableProps<T>) {
  const effectiveSize = size ?? (variant === 'compact' ? 'xs' : 'sm')
  const { messages } = useRinjaniLocale()
  const tableContainerRef = useRef<HTMLDivElement>(null)
  const [scrollState, setScrollState] = useState({ left: false, right: false })
  const [localSelectedKeys, setLocalSelectedKeys] = useState<(string | number)[]>([])

  const [tableData, setTableData] = useState<EditTableRowState<T>[]>(() => {
    return data.map(row => ({
      original: row,
      edited: { ...row },
      action: {
        key: rowKey(row),
        mode: 'view' as const
      }
    }))
  })

  const pendingAddRef = useRef(false)
  const [prevData, setPrevData] = useState(data)
  const [deletionErrorKeys, setDeletionErrorKeys] = useState<(string | number)[]>([])
  const [localSortState, setLocalSortState] = useState<SortState[]>(() => sorting?.defaultState ?? [])
  const sortState = sorting?.state ?? localSortState
  
  if (data !== prevData) {
    setPrevData(data)
    setTableData(prev => {
      const prevMap = new Map(prev.map(p => [p.action.key, p]))
      const newData = data.map(row => {
        const key = rowKey(row)
        const existing = prevMap.get(key)
        return {
          original: row,
          edited: existing ? existing.edited : { ...row },
          action: {
            key,
            mode: existing ? existing.action.mode : (pendingAddRef.current ? 'new' : 'view')
          }
        }
      })
      pendingAddRef.current = false
      return newData
    })
  }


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

  const currentSelectedKeys = rowSelection?.selectedRowKeys !== undefined
    ? rowSelection.selectedRowKeys
    : localSelectedKeys

  const updateSelectedKeys = (newKeys: (string | number)[]) => {
    if (rowSelection?.selectedRowKeys === undefined) {
      setLocalSelectedKeys(newKeys)
    }
    rowSelection?.onSelectionChange?.(newKeys)
  }

  const leafColumns = getLeafColumns(columns)

  const handleSortChange = (column: typeof leafColumns[number]) => {
    if (!sorting || !column.sortable) return
    const key = getSortKey(column)
    if (!key) return

    const nextState = toggleSortState(sortState, key, sorting.multiple !== false)
    if (sorting.state === undefined) setLocalSortState(nextState)
    sorting.onSortChange?.(nextState)
  }

  const displayedTableData = sorting?.mode === 'server'
    ? tableData
    : sortRows(tableData, sortState, leafColumns, (rowState, column) => {
        if (column.sortValue) return column.sortValue(rowState.edited)
        return column.accessorKey !== undefined
          ? rowState.edited[column.accessorKey as keyof T]
          : undefined
      })

  const currentPageKeys = displayedTableData.map(row => row.action.key)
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

  const totalColumnsCount = leafColumns.length + (actionColumn ? 1 : 0) + (rowSelection ? 1 : 0)
  const {
    headerRefs,
    selectionHeaderRef,
    actionHeaderRef,
    columnWidths,
    stickyOffsets,
    startResize,
  } = useTableLayout(leafColumns.map((col) => col.sticky))

  const activeEditRows = tableData.filter(r => r.action.mode === 'edit' || r.action.mode === 'new')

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
        <EditToolbar
          config={{
            color,
            size: effectiveSize,
            ...toolbar,
            onAdd: () => {
              pendingAddRef.current = true
              if (toolbar.onAdd) {
                toolbar.onAdd()
              }
            },
            onEditAll: (keys) => {
              const keysToEdit = keys.length > 0 ? keys : tableData.map(r => r.action.key)
              setTableData(prev => prev.map(r =>
                keysToEdit.includes(r.action.key)
                  ? { ...r, action: { ...r.action, mode: 'edit' } }
                  : r
              ))
              if (toolbar.onEditAll) {
                toolbar.onEditAll(keys)
              }
            },
            onSaveAll: async (rows, rowStates) => {
              if (toolbar.onSaveAll) {
                const result = await toolbar.onSaveAll(rows, rowStates)
                if (result === false) return
              }
              setTableData(prev => prev.map(r =>
                (r.action.mode === 'edit' || r.action.mode === 'new')
                  ? { ...r, original: { ...r.edited }, action: { ...r.action, mode: 'view' } }
                  : r
              ))
            },
            onCancelAll: () => {
              if (toolbar.onCancelAll) {
                toolbar.onCancelAll(activeEditRows.map(r => r.original))
              }
              setTableData(prev => prev.map(r =>
                (r.action.mode === 'edit' || r.action.mode === 'new')
                  ? { ...r, edited: { ...r.original }, action: { ...r.action, mode: 'view' } }
                  : r
              ))
            },
            onDeleteAll: async (keys) => {
              const editingKeys: (string | number)[] = tableData
                .filter(r => (r.action.mode === 'edit' || r.action.mode === 'new') && keys.includes(r.action.key))
                .map(r => r.action.key)
              
              if (editingKeys.length > 0) {
                setDeletionErrorKeys(editingKeys)
                setTimeout(() => setDeletionErrorKeys([]), 3000)
                return
              }

              if (keys.length > 0 && toolbar.onDeleteAll) {
                await toolbar.onDeleteAll(keys)
              }
              
              updateSelectedKeys([])
            }
          }}
          selectedRowKeys={currentSelectedKeys}
          activeEditRows={activeEditRows.map(r => r.edited)}
          activeEditStates={activeEditRows}
        />
      )}

      <div
        ref={tableContainerRef}
        className={`w-full overflow-x-auto ${resolvedMaxHeight ? 'overflow-y-auto' : ''}`}
        style={resolvedMaxHeight ? { maxHeight: resolvedMaxHeight } : undefined}
      >
        <table className={`w-full text-left border-collapse`}>
          <EditTableHeader
            columns={columns}
            leafColumns={leafColumns}
            {...(rowSelection ? { rowSelection } : {})}
            {...(actionColumn ? { actionColumn } : {})}
            color={color}
            scrolled={isStickyHeader}
            canScrollLeft={scrollState.left}
            canScrollRight={scrollState.right}
            resizable={resizable}
            columnWidths={columnWidths}
            stickyOffsets={stickyOffsets}
            headerRefs={headerRefs}
            selectionHeaderRef={selectionHeaderRef}
            actionHeaderRef={actionHeaderRef}
            onResizeStart={startResize}
            currentPadding={currentPadding}
            headerBorderClass={headerBorderClass}
            cellBorderClass={cellBorderClass}
            isAllCurrentPageSelected={isAllCurrentPageSelected}
            isIndeterminate={isIndeterminate}
            handleSelectAll={handleSelectAll}
            sorting={sorting}
            sortState={sortState}
            onSortChange={handleSortChange}
          />
          <tbody>
            {loading ? (
              <EditTableLoading
                loadingVariant={loadingVariant}
                limit={pagination?.limit || 5}
                totalColumnsCount={totalColumnsCount}
                leafColumns={leafColumns}
                rowSelection={!!rowSelection}
                actionColumn={!!actionColumn}
                currentPadding={currentPadding}
                cellBorderClass={cellBorderClass}
              />
            ) : displayedTableData.length === 0 ? (
              <tr>
                <td colSpan={totalColumnsCount} className="p-8 text-center text-neutral-500">
                  {emptyDisplay || messages.editDataTable.noData}
                </td>
              </tr>
            ) : (
              displayedTableData.map((rowState, rowIndex) => {
                const globalRowIndex = pageOffset + rowIndex
                const key = rowState.action.key
                const isSelected = currentSelectedKeys.includes(key)
                const isEditing = rowState.action.mode === 'edit' || rowState.action.mode === 'new'

                return (
                  <React.Fragment key={key}>
                    {deletionErrorKeys.includes(key) && (
                      <tr key="deletion-error" className="bg-red-50">
                        <td colSpan={totalColumnsCount} className="text-red-500 text-xs text-center py-1">
                          This row is currently being edited and cannot be deleted.
                        </td>
                      </tr>
                    )}
                    <tr
                      key="row"
                      className={`
                        ${isStriped && rowIndex % 2 === 1 ? stripedColorClasses[color] : 'bg-white'} 
                        ${isHover ? `${hoverColorClasses[color]} transition-colors` : ''}
                        ${isSelected ? stripedColorClasses[color] : ''} 
                      `}
                    >

                      {rowSelection && (
                        <td className={`${currentPadding} ${cellBorderClass} w-[1%] whitespace-nowrap`}>
                          <label className="relative shrink-0 flex items-center justify-center cursor-pointer group m-0 p-0">
                            <input
                              type="checkbox"
                              className="peer sr-only"
                              checked={isSelected}
                              onChange={(e) => handleSelectRow(key, e.target.checked)}
                            />
                            <div className={`
                              flex items-center justify-center border transition-all h-5 w-5 min-w-5 min-h-5 shrink-0 rounded-sm
                              ${isSelected ? checkboxColorClasses[color] : 'border-neutral-300 bg-white text-transparent group-hover:border-neutral-400'}
                            `}>
                              {isSelected && <CheckIcon size={14} className="text-white font-bold" />}
                            </div>
                          </label>
                        </td>
                      )}
                      {leafColumns.map((col, colIndex) => {
                        const cellValue = col.accessorKey ? rowState.edited[col.accessorKey as keyof T] : undefined

                        let renderedCell: React.ReactNode = null
                        if (isEditing && col.editable) {
                          renderedCell = (
                            <EditEditableCell
                              column={col}
                              rowState={rowState}
                              size={effectiveSize}
                              color={color}
                              variant={variant}
                              onChange={(key, val) => {
                                const rowKeyValue = rowState.action.key
                                setTableData(prev => prev.map(r =>
                                  r.action.key === rowKeyValue
                                    ? { ...r, edited: { ...r.edited, [key]: val as T[keyof T] } }
                                    : r
                                ))
                              }}
                              onRowChange={(nextRow: EditRowUpdater<T>) => {
                                const rowKeyValue = rowState.action.key
                                setTableData(prev => prev.map(r =>
                                  r.action.key === rowKeyValue
                                    ? { ...r, edited: typeof nextRow === 'function' ? (nextRow as (prev: T) => T)(r.edited) : nextRow }
                                    : r
                                ))
                              }}
                            />
                          )
                        } else {
                          renderedCell = col.cell ? col.cell(rowState.edited, globalRowIndex) : (cellValue as React.ReactNode)
                        }

                        const colWidth = columnWidths[colIndex] ?? col.width
                        const stickyStyle: React.CSSProperties = col.sticky === 'left'
                          ? { left: stickyOffsets.left[colIndex] ?? 0 }
                          : col.sticky === 'right'
                            ? { right: stickyOffsets.right[colIndex] ?? 0 }
                            : {}
                        const stickyClass = col.sticky
                          ? `sticky z-10 bg-inherit ${col.sticky === 'left' && scrollState.left ? 'shadow-[4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''} ${col.sticky === 'right' && scrollState.right ? 'border-l border-neutral-200/80 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''}`
                          : ''
                        const autoWidthClass = !isEditing && colWidth === undefined && !col.className?.includes('whitespace-') ? 'whitespace-nowrap' : ''

                        return (
                          <td
                            key={colIndex}
                            className={`${currentPadding} ${cellBorderClass} text-neutral-700 ${autoWidthClass} ${stickyClass} ${col.align ? alignClasses[col.align] : ''} ${col.className || ''}`}
                            style={{ width: colWidth, minWidth: colWidth, maxWidth: colWidth, ...stickyStyle }}
                          >
                            {renderedCell}
                          </td>
                        )
                      })}

                      {actionColumn && (
                        <td className={`${currentPadding} max-md:p-2 ${cellBorderClass} text-center sticky right-0 z-10 bg-inherit ${scrollState.right ? 'border-l border-neutral-200/80 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.12)]' : ''}`}>
                          <EditActionColumn
                            config={{ 
                              color, 
                              size: effectiveSize,
                              ...actionColumn,
                              onDelete: async (row) => {
                                if (actionColumn.onDelete) {
                                  await actionColumn.onDelete(row)
                                }
                                if (currentSelectedKeys.includes(rowState.action.key)) {
                                  updateSelectedKeys(currentSelectedKeys.filter(k => k !== rowState.action.key))
                                }
                              }
                            }}
                            rowState={rowState}
                            onStateChange={(update: EditRowStateUpdater<T>) => {
                              const rowKeyValue = rowState.action.key
                              setTableData(prev => prev.map(r =>
                                r.action.key === rowKeyValue
                                  ? (typeof update === 'function' ? update(r) : update)
                                  : r
                              ))
                            }}
                          />
                        </td>
                      )}
                    </tr>
                  </React.Fragment>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {!loading && pagination && (
        <EditPagination config={{ size: effectiveSize, ...pagination, color }} />
      )}
    </div>
  )
}
