import type { DateAdapter } from './DatePicker.types'

export class NativeDateAdapter implements DateAdapter<Date> {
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
    const monthsShort = this.getMonthsShort()
    const monthsFull = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ]

    return formatString.replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D/g, (token) => {
      switch (token) {
        case 'YYYY': return year.toString()
        case 'YY': return year.toString().slice(-2)
        case 'MMMM': return monthsFull[value.getMonth()] ?? ''
        case 'MMM': return monthsShort[value.getMonth()] ?? ''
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
  getWeekdaysShort(): string[] { return ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] }
  getMonthsShort(): string[] { return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] }
  isBefore(first: Date, second: Date): boolean { return first.getTime() < second.getTime() }
  isAfter(first: Date, second: Date): boolean { return first.getTime() > second.getTime() }
}
