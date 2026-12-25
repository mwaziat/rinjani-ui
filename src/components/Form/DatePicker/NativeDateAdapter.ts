import type { DateAdapter } from './DatePicker.types'

export class NativeDateAdapter implements DateAdapter<Date> {
  private readonly weekdaysShort: string[]
  private readonly monthsShort: string[]
  private readonly monthsFull: string[]

  public constructor(locale = 'en') {
    const weekdayFormatter = new Intl.DateTimeFormat(locale, { weekday: 'short' })
    const monthShortFormatter = new Intl.DateTimeFormat(locale, { month: 'short' })
    const monthFullFormatter = new Intl.DateTimeFormat(locale, { month: 'long' })

    this.weekdaysShort = Array.from({ length: 7 }, (_, index) => (
      weekdayFormatter.format(new Date(2024, 0, 7 + index))
    ))
    this.monthsShort = Array.from({ length: 12 }, (_, index) => (
      monthShortFormatter.format(new Date(2024, index, 1))
    ))
    this.monthsFull = Array.from({ length: 12 }, (_, index) => (
      monthFullFormatter.format(new Date(2024, index, 1))
    ))
  }

  date(value?: unknown): Date | null {
    if (value === null || value === undefined) {
      return new Date()
    }

    if (value instanceof Date) {
      return new Date(value.getTime())
    }

    if (typeof value === 'string' || typeof value === 'number') {
      const parsedDate = new Date(value)
      return this.isValid(parsedDate) ? parsedDate : null
    }

    return null
  }

  isValid(value: unknown): value is Date {
    return value instanceof Date && !Number.isNaN(value.getTime())
  }

  format(value: Date, formatString: string): string {
    if (!this.isValid(value)) {
      return ''
    }

    const date = value.getDate()
    const month = value.getMonth() + 1
    const year = value.getFullYear()
    const pad = (number: number): string => number.toString().padStart(2, '0')

    return formatString.replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D/g, (token) => {
      switch (token) {
        case 'YYYY': return year.toString()
        case 'YY': return year.toString().slice(-2)
        case 'MMMM': return this.monthsFull[value.getMonth()] ?? ''
        case 'MMM': return this.monthsShort[value.getMonth()] ?? ''
        case 'MM': return pad(month)
        case 'M': return month.toString()
        case 'DD': return pad(date)
        case 'D': return date.toString()
        default: return token
      }
    })
  }

  addDays(value: Date, amount: number): Date {
    const nextValue = new Date(value.getTime())
    nextValue.setDate(nextValue.getDate() + amount)
    return nextValue
  }

  addMonths(value: Date, amount: number): Date {
    const targetMonth = new Date(value.getFullYear(), value.getMonth() + amount, 1)
    const maxDay = this.getDaysInMonth(targetMonth)
    return new Date(
      targetMonth.getFullYear(),
      targetMonth.getMonth(),
      Math.min(value.getDate(), maxDay),
      value.getHours(),
      value.getMinutes(),
      value.getSeconds(),
      value.getMilliseconds(),
    )
  }

  addYears(value: Date, amount: number): Date {
    const nextValue = new Date(value.getTime())
    nextValue.setFullYear(nextValue.getFullYear() + amount)
    return nextValue
  }

  setMonth(value: Date, month: number): Date {
    const targetMonth = new Date(value.getFullYear(), month, 1)
    const maxDay = this.getDaysInMonth(targetMonth)
    return new Date(
      targetMonth.getFullYear(),
      targetMonth.getMonth(),
      Math.min(value.getDate(), maxDay),
      value.getHours(),
      value.getMinutes(),
      value.getSeconds(),
      value.getMilliseconds(),
    )
  }

  setYear(value: Date, year: number): Date {
    const nextValue = new Date(value.getTime())
    nextValue.setFullYear(year)
    return nextValue
  }

  startOfMonth(value: Date): Date {
    return new Date(value.getFullYear(), value.getMonth(), 1)
  }

  endOfMonth(value: Date): Date {
    return new Date(value.getFullYear(), value.getMonth() + 1, 0)
  }

  isSameDay(first: Date, second: Date): boolean {
    return first.getFullYear() === second.getFullYear() && first.getMonth() === second.getMonth() && first.getDate() === second.getDate()
  }

  isSameMonth(first: Date, second: Date): boolean {
    return first.getFullYear() === second.getFullYear() && first.getMonth() === second.getMonth()
  }

  getYear(value: Date): number { return value.getFullYear() }
  getMonth(value: Date): number { return value.getMonth() }
  getDate(value: Date): number { return value.getDate() }
  getDay(value: Date): number { return value.getDay() }
  getDaysInMonth(value: Date): number { return new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate() }
  getWeekdaysShort(): string[] { return this.weekdaysShort }
  getMonthsShort(): string[] { return this.monthsShort }
  isBefore(first: Date, second: Date): boolean { return first.getTime() < second.getTime() }
  isAfter(first: Date, second: Date): boolean { return first.getTime() > second.getTime() }
}
