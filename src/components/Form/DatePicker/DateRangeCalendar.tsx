'use client'

import React, { useMemo, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '../../Icons'
import { useRinjaniLocale } from '../../../i18n'
import type { DateAdapter, DateRangeCalendarProps } from './DatePicker.types'
import { NativeDateAdapter } from './NativeDateAdapter'
import { colorMap } from './DatePicker.styles'
import { DEFAULT_DATE_PICKER_VIEWS, getAdapterDate, getCalendarDays, isDateDisabled, isDateInRange } from './DatePicker.utils'

/**
 * An inline, dual-calendar component for selecting date ranges.
 * 
 * Unlike `DateRangePicker`, this component renders directly in the document flow without an input or popover.
 * Built to be adapter-agnostic, meaning it can work with native Date, Moment.js, Day.js, etc.
 * 
 * @example
 * ```tsx
 * <DateRangeCalendar
 *   value={range}
 *   onChange={setRange}
 *   color="primary"
 * />
 * ```
 */
export function DateRangeCalendar<T = Date>({
  value = [null, null],
  onChange,
  adapter,
  color = 'primary',
  minDate,
  maxDate,
  className = '',
  contained = false,
  views = DEFAULT_DATE_PICKER_VIEWS,
}: DateRangeCalendarProps<T>): React.ReactNode {
  const { locale, messages } = useRinjaniLocale()
  const defaultAdapter = useMemo(() => new NativeDateAdapter(locale) as unknown as DateAdapter<T>, [locale])
  const resolvedAdapter = adapter ?? defaultAdapter
  const [viewDate, setViewDate] = useState<T | null>(() => {
    const initial = getAdapterDate(resolvedAdapter, value[0])
    return initial ? resolvedAdapter.startOfMonth(initial) : null
  })
  const [activeIndex, setActiveIndex] = useState<0 | 1>(value[0] === null || value[1] !== null ? 0 : 1)
  const [hoverDate, setHoverDate] = useState<T | null>(null)
  const activeColor = colorMap[color]
  const startDate = value[0]
  const endDate = value[1]

  const handleDateSelect = (nextDate: T): void => {
    setHoverDate(null)
    if (startDate === null || activeIndex === 0) {
      onChange?.([nextDate, null])
      setActiveIndex(1)
      return
    }

    if (resolvedAdapter.isBefore(nextDate, startDate)) {
      onChange?.([nextDate, null])
      setActiveIndex(1)
      return
    }

    onChange?.([startDate, nextDate])
    setActiveIndex(0)
  }

  const renderMonth = (offset: number): React.ReactNode => {
    if (viewDate === null) {
      return null
    }

    const month = resolvedAdapter.addMonths(viewDate, offset)
    const days = getCalendarDays(resolvedAdapter, month)
    const today = getAdapterDate(resolvedAdapter, null)

    return (
      <>
        <div className="mb-4 flex items-center justify-between px-2">
          {offset === 0 ? <button type="button" onClick={() => setViewDate(resolvedAdapter.addMonths(viewDate, -1))} className="rounded-full p-1 transition-colors hover:bg-neutral-100" aria-label={messages.datePicker.previousMonth}><ChevronLeftIcon size={18} /></button> : <span className="w-7" />}
          <span className="text-sm font-semibold text-neutral-800">{resolvedAdapter.format(month, 'MMM YYYY')}</span>
          {offset === 1 ? <button type="button" onClick={() => setViewDate(resolvedAdapter.addMonths(viewDate, 1))} className="rounded-full p-1 transition-colors hover:bg-neutral-100" aria-label={messages.datePicker.nextMonth}><ChevronRightIcon size={18} /></button> : <span className="w-7" />}
        </div>
        <div className="mb-2 grid grid-cols-7 gap-1 text-center">
          {resolvedAdapter.getWeekdaysShort().map((weekday) => <div key={weekday} className="text-[10px] font-semibold uppercase text-neutral-400">{weekday}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {days.map((day, index) => {
            if (day === null) {
              return <span key={`empty-${index}`} />
            }

            const isStart = startDate !== null && resolvedAdapter.isSameDay(startDate, day)
            const isEnd = endDate !== null && resolvedAdapter.isSameDay(endDate, day)
            const isPreviewRange = endDate === null && startDate !== null && hoverDate !== null && activeIndex === 1 && ((resolvedAdapter.isAfter(hoverDate, startDate) && resolvedAdapter.isAfter(day, startDate) && resolvedAdapter.isBefore(day, hoverDate)) || (resolvedAdapter.isBefore(hoverDate, startDate) && resolvedAdapter.isAfter(day, hoverDate) && resolvedAdapter.isBefore(day, startDate)))
            const isInRange = isDateInRange(resolvedAdapter, day, startDate, endDate) || isPreviewRange
            const isToday = today !== null && resolvedAdapter.isSameDay(today, day)
            const isDisabled = isDateDisabled(resolvedAdapter, day, minDate, maxDate)
            const rounded = isStart && isEnd ? 'rounded-full' : isStart ? 'rounded-l-full' : isEnd ? 'rounded-r-full' : isInRange ? 'rounded-none' : 'rounded-full'
            const background = isDisabled
              ? 'cursor-not-allowed opacity-30 text-neutral-700'
              : isStart || isEnd
                ? activeColor.itemSelected
                : isInRange
                  ? activeColor.range
                  : `hover:bg-neutral-100 ${isToday ? `font-bold ${activeColor.today}` : 'text-neutral-700'}`
            return <div key={resolvedAdapter.format(day, 'YYYY-MM-DD')} className={`${isInRange ? activeColor.range : ''} flex h-8 items-center`}><button type="button" disabled={isDisabled} onMouseEnter={() => !isDisabled && setHoverDate(day)} onClick={() => handleDateSelect(day)} className={`flex h-8 w-full items-center justify-center text-sm transition-all ${rounded} ${background}`}>{resolvedAdapter.getDate(day)}</button></div>
          })}
        </div>
      </>
    )
  }

  const renderMonthCalendar = (offset: number): React.ReactNode => {
    if (viewDate === null) {
      return null
    }

    const calendarViewDate = resolvedAdapter.addYears(viewDate, offset)
    const yearStartDate = getAdapterDate(resolvedAdapter, null) ?? resolvedAdapter.date()!
    const yearStart = resolvedAdapter.setMonth(yearStartDate, 0)
    const today = getAdapterDate(resolvedAdapter, null)

    const months = Array.from({ length: 12 }).map((_, i) => {
      const monthValue = resolvedAdapter.setMonth(resolvedAdapter.setYear(yearStart, resolvedAdapter.getYear(calendarViewDate)), i)
      
      const isStart = startDate !== null && resolvedAdapter.isSameMonth(startDate, monthValue) && resolvedAdapter.getYear(startDate) === resolvedAdapter.getYear(monthValue)
      const isEnd = endDate !== null && resolvedAdapter.isSameMonth(endDate, monthValue) && resolvedAdapter.getYear(endDate) === resolvedAdapter.getYear(monthValue)
      const isToday = today !== null && resolvedAdapter.isSameMonth(today, monthValue) && resolvedAdapter.getYear(today) === resolvedAdapter.getYear(monthValue)
      
      const monthStart = resolvedAdapter.startOfMonth(monthValue)
      const monthEnd = resolvedAdapter.endOfMonth(monthValue)
      const isMonthDisabled = (minDate !== undefined && resolvedAdapter.isBefore(monthEnd, minDate)) || (maxDate !== undefined && resolvedAdapter.isAfter(monthStart, maxDate))

      let isInRange = false
      if (startDate !== null && endDate !== null) {
        isInRange = (resolvedAdapter.isAfter(monthValue, startDate) || (resolvedAdapter.isSameMonth(monthValue, startDate) && resolvedAdapter.getYear(monthValue) === resolvedAdapter.getYear(startDate))) && 
                  (resolvedAdapter.isBefore(monthValue, endDate) || (resolvedAdapter.isSameMonth(monthValue, endDate) && resolvedAdapter.getYear(monthValue) === resolvedAdapter.getYear(endDate))) && !isStart && !isEnd
      } else if (startDate !== null && hoverDate !== null && activeIndex === 1) {
        const hoverMonth = hoverDate
        if (resolvedAdapter.isAfter(hoverMonth, startDate) || (resolvedAdapter.isSameMonth(hoverMonth, startDate) && resolvedAdapter.getYear(hoverMonth) === resolvedAdapter.getYear(startDate))) {
          isInRange = (resolvedAdapter.isAfter(monthValue, startDate) || (resolvedAdapter.isSameMonth(monthValue, startDate) && resolvedAdapter.getYear(monthValue) === resolvedAdapter.getYear(startDate))) && 
                      resolvedAdapter.isBefore(monthValue, hoverMonth) && !isStart && !(resolvedAdapter.isSameMonth(monthValue, hoverMonth) && resolvedAdapter.getYear(monthValue) === resolvedAdapter.getYear(hoverMonth))
        } else {
          isInRange = (resolvedAdapter.isAfter(monthValue, hoverMonth) || (resolvedAdapter.isSameMonth(monthValue, hoverMonth) && resolvedAdapter.getYear(monthValue) === resolvedAdapter.getYear(hoverMonth))) && 
                      resolvedAdapter.isBefore(monthValue, startDate) && !isStart && !(resolvedAdapter.isSameMonth(monthValue, hoverMonth) && resolvedAdapter.getYear(monthValue) === resolvedAdapter.getYear(hoverMonth))
        }
      }

      const rounded = isStart && isEnd ? 'rounded-full' : isStart ? 'rounded-l-full' : isEnd ? 'rounded-r-full' : isInRange ? 'rounded-none' : 'rounded-full'
      const background = isMonthDisabled
        ? 'cursor-not-allowed opacity-30 text-neutral-700'
        : isStart || isEnd
          ? activeColor.itemSelected
          : isInRange
            ? activeColor.range
            : `hover:bg-neutral-100 ${isToday ? `font-bold ${activeColor.today}` : 'text-neutral-700'}`

      return (
        <div key={`month-${i}`} className={`flex h-12 flex-1 w-full ${isInRange ? activeColor.range : ''}`}>
          <button
            type="button"
            disabled={isMonthDisabled}
            onMouseEnter={() => !isMonthDisabled && setHoverDate(monthValue)}
            className={`flex h-12 w-full items-center justify-center text-sm font-medium transition-all ${rounded} ${background}`}
            onClick={() => handleDateSelect(monthValue)}
          >
            {resolvedAdapter.format(monthValue, 'MMM')}
          </button>
        </div>
      )
    })

    return (
      <>
        <div className="mb-4 flex items-center justify-between px-2">
          {offset === 0 ? <button type="button" onClick={(e) => { e.stopPropagation(); setViewDate(resolvedAdapter.addYears(viewDate, -1)) }} className="rounded-full p-1 transition-colors hover:bg-neutral-100" aria-label={messages.datePicker.previousYear}><ChevronLeftIcon size={18} /></button> : <span className="w-7" />}
          <span className="text-sm font-semibold text-neutral-800">{resolvedAdapter.format(calendarViewDate, 'YYYY')}</span>
          {offset === 1 ? <button type="button" onClick={(e) => { e.stopPropagation(); setViewDate(resolvedAdapter.addYears(viewDate, 1)) }} className="rounded-full p-1 transition-colors hover:bg-neutral-100" aria-label={messages.datePicker.nextYear}><ChevronRightIcon size={18} /></button> : <span className="w-7" />}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-x-0 gap-y-2">
          {months}
        </div>
      </>
    )
  }

  const isMonthViewOnly = !views.includes('day') && views.includes('month')

  return (
    <div onMouseLeave={() => setHoverDate(null)} className={`flex flex-col md:flex-row overflow-hidden bg-white w-fit ${contained ? 'rounded-xl border border-neutral-200 shadow-sm' : ''} ${className}`}>
      <div className="flex-1 min-w-[280px] p-3">
        {isMonthViewOnly ? renderMonthCalendar(0) : renderMonth(0)}
      </div>
      <div className="flex-1 min-w-[280px] border-t md:border-t-0 md:border-l border-neutral-200 p-3">
        {isMonthViewOnly ? renderMonthCalendar(1) : renderMonth(1)}
      </div>
    </div>
  )
}
