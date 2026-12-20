import React, { useRef, useState } from 'react'
import { SearchIcon, PlusIcon, RefreshIcon, TrashIcon, PencilIcon, SaveIcon, XIcon } from '../Icons'
import { Button } from '../Button'
import { InputField } from '../Form'
import { useRinjaniLocale } from '../../i18n'
import type { EditToolbarConfig, EditTableRowState } from './EditDataTable.types'
import { iconSizeClasses } from './EditDataTable.styles'

interface EditToolbarProps<T> {
  config: EditToolbarConfig<T>
  selectedRowKeys?: (string | number)[]
  activeEditRows?: T[]
  activeEditStates?: EditTableRowState<T>[]
}

export function EditToolbar<T>({ config, selectedRowKeys = [], activeEditRows = [], activeEditStates = [] }: EditToolbarProps<T>) {
  const { messages } = useRinjaniLocale()
  const {
    title,
    description,
    showSearch = true,
    searchPlaceholder,
    onSearchChange,
    showAdd = false,
    onAdd,
    showRefresh = false,
    onRefresh,
    showDeleteAll = false,
    onDeleteAll,
    showEditAll = false,
    onEditAll,
    showSaveAll = false,
    onSaveAll,
    showCancelAll = true,
    onCancelAll,
    variant = 'filled',
    color = 'primary',
    size = 'sm',
    sortOrder = ['search', 'add', 'refresh', 'editAll', 'deleteAll'],
    customElements,
    customToolbar,
  } = config
  const resolvedSearchPlaceholder = searchPlaceholder ?? messages.editDataTable.searchPlaceholder

  const [searchValue, setSearchValue] = useState('')
  const [isSavingAll, setIsSavingAll] = useState(false)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchValue(value)
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current)
    }

    debounceTimer.current = setTimeout(() => {
      if (onSearchChange) {
        onSearchChange(value)
      }
    }, 500)
  }

  React.useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }
    }
  }, [])


  const currentIconSize: number = iconSizeClasses[size || 'sm'] || iconSizeClasses.sm || 16
  const inputVariant = (variant === 'soft' || variant === 'text') ? 'outlined' : variant

  const customElementsMap: Record<string, React.ReactNode> = {}
  if (customElements) {
    if (Array.isArray(customElements)) {
      customElements.forEach((el, index) => {
        if (React.isValidElement(el) && el.key != null) {
          const keyStr = String(el.key).replace(/^\.\$/, '')
          customElementsMap[keyStr] = el
        } else {
          customElementsMap[`custom-${index}`] = el
        }
      })
    } else if (React.isValidElement(customElements) && customElements.key != null) {
      const keyStr = String(customElements.key).replace(/^\.\$/, '')
      customElementsMap[keyStr] = customElements
    } else {
      customElementsMap['customElements'] = customElements
    }
  }

  if (customToolbar !== undefined) {
    return <>{customToolbar}</>
  }

  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap justify-between items-center px-3 py-4 sm:p-5 gap-4">
      <div className="min-w-0 sm:min-w-52 flex-1 w-full sm:w-auto text-center sm:text-left empty:hidden">
        {title && <h3 className="text-lg font-bold text-neutral-800">{title}</h3>}
        {description && <p className="text-sm text-neutral-500 mt-0.5">{description}</p>}
      </div>

      <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto justify-center sm:justify-start">
        {sortOrder.map(key => {
          if (key === 'search') {
            return showSearch && (
              <div key="search" className="shrink-0">
                <InputField
                  type="search"
                  name="data-table-search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  inputMode="search"
                  value={searchValue}
                  placeholder={resolvedSearchPlaceholder}
                  onChange={handleSearch}
                  leftIcon={<SearchIcon />}
                  size={size}
                  variant={inputVariant}
                  color={color}
                />
              </div>
            )
          }

                    if (key === 'refresh') {
            return showRefresh && (
              <div key="refresh" className="shrink-0">
                <Button
                  leftIcon={<RefreshIcon size={currentIconSize} />}
                  variant={variant}
                  color={color}
                  size={size}
                  onClick={onRefresh}
                >
                  {messages.editDataTable.refresh}
                </Button>
              </div>
            )
          }

                    if (key === 'add') {
            return showAdd && (
              <div key="add" className="shrink-0">
                <Button
                  leftIcon={<PlusIcon size={currentIconSize} />}
                  variant={variant}
                  color={color}
                  size={size}
                  onClick={onAdd}
                >
                  {messages.editDataTable.addNew}
                </Button>
              </div>
            )
          }

                    if (key === 'editAll') {
            if (activeEditRows.length > 0 && showSaveAll) {
              return (
                <React.Fragment key="saveAll">
                  <div className="shrink-0">
                    <Button
                      leftIcon={<SaveIcon size={currentIconSize} />}
                      variant="filled"
                      color="success"
                      size={size}
                      disabled={isSavingAll}
                      onClick={async () => {
                        if (onSaveAll) {
                          setIsSavingAll(true)
                          try {
                            await onSaveAll(activeEditRows, activeEditStates)
                          } finally {
                            setIsSavingAll(false)
                          }
                        }
                      }}
                    >
                      {isSavingAll ? messages.editDataTable.saving : messages.editDataTable.saveAll}
                    </Button>
                  </div>
                  {showCancelAll && (
                    <div className="shrink-0">
                      <Button
                        leftIcon={<XIcon size={currentIconSize} />}
                        variant="outlined"
                        color="danger"
                        size={size}
                        disabled={isSavingAll}
                        onClick={() => onCancelAll?.(activeEditRows)}
                      >
                        {messages.editDataTable.cancelAll}
                      </Button>
                    </div>
                  )}
                </React.Fragment>
              )
            }

            const hasSelection = selectedRowKeys.length > 0
            const editLabel = hasSelection ? messages.editDataTable.editSelected : messages.editDataTable.editAll

            return showEditAll && (
              <div key="editAll" className="shrink-0">
                <Button
                  leftIcon={<PencilIcon size={currentIconSize} />}
                  variant={variant}
                  color={color}
                  size={size}
                  onClick={() => onEditAll?.(selectedRowKeys)}
                >
                  {editLabel}
                </Button>
              </div>
            )
          }

                    if (key === 'deleteAll') {
            return showDeleteAll && (
              <div key="deleteAll" className="shrink-0">
                <Button
                  leftIcon={<TrashIcon size={currentIconSize} />}
                  variant={variant}
                  color={color}
                  size={size}
                  disabled={selectedRowKeys.length === 0}
                  onClick={() => onDeleteAll?.(selectedRowKeys)}
                >
                  {messages.editDataTable.deleteAll}
                </Button>
              </div>
            )
          }

                    if (customElementsMap[key]) {
            return (
              <div key={key} className="shrink-0">
                {customElementsMap[key]}
              </div>
            )
          }

          return null
        })}

        {Object.keys(customElementsMap).map(key => {
          if (!sortOrder.includes(key)) {
            return (
              <div key={key} className="shrink-0">
                {customElementsMap[key]}
              </div>
            )
          }
          return null
        })}
      </div>
    </div>
  )
}
