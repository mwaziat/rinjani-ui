import React from 'react'
import type { SelectOption, SelectPrimitiveValue, SelectValue } from './types'
import { CURRENCY_DEFAULT_LOCALES, resolveCurrencyLocale } from '../../utils/currency'

export { CURRENCY_DEFAULT_LOCALES, resolveCurrencyLocale }

export const useStableInputId = (providedId: string | undefined, prefix: string): string => {
  const generatedId = React.useId().replace(/:/g, '')
  return providedId ?? `${prefix}-${generatedId}`
}

export const iconSizeMap: Record<import('./types').FormSize, number> = {
  xxs: 12,
  xs: 14,
  sm: 16,
  md: 18,
  lg: 22,
  xl: 26,
}

export const clearIconSizeMap: Record<import('./types').FormSize, number> = {
  xxs: 10,
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
}

export const isSelectValueObject = (value: SelectValue | undefined): value is { value: SelectPrimitiveValue; data?: unknown } => {
  return typeof value === 'object' && value !== null && 'value' in value
}

export const getSelectValueKey = (value: SelectValue | undefined): SelectPrimitiveValue | undefined => {
  if (isSelectValueObject(value)) {
    return value.value
  }

  return value
}

/**
 * Normalize a primitive option value into a stable string key so comparisons
 * survive type drift between options and external state (e.g. BIGINT ids
 * arriving as strings while options carry numbers). Empty selections
 * (undefined, null, '') normalize to undefined.
 */
export const toOptionKey = (value: SelectPrimitiveValue | null | undefined): string | undefined => {
  if (value === undefined || value === null || value === '') {
    return undefined
  }

  return String(value)
}

/**
 * Resolve a selected value to its option, preferring the current options list
 * and falling back to every option seen in previous renders. This keeps an
 * active selection's label visible while the options list is replaced by
 * server-side search results that no longer include it. The seen-options map
 * lives in state and is adjusted during render (the React "derived state"
 * pattern) so no refs are read while rendering; re-adjustment only triggers
 * when a key is new or its label changed, so renders always converge.
 */
export const useOptionResolver = (options: SelectOption[]): ((value: SelectValue | undefined) => SelectOption | undefined) => {
  const [seenOptions, setSeenOptions] = React.useState<ReadonlyMap<string, SelectOption>>(() => new Map())

  let nextSeen: Map<string, SelectOption> | null = null
  for (const option of options) {
    const key = toOptionKey(option.value)
    if (key === undefined) {
      continue
    }

    const existing = (nextSeen ?? seenOptions).get(key)
    if (existing === undefined || existing.label !== option.label) {
      nextSeen = nextSeen ?? new Map(seenOptions)
      nextSeen.set(key, option)
    }
  }

  if (nextSeen) {
    setSeenOptions(nextSeen)
  }

  const effectiveSeen = nextSeen ?? seenOptions

  return (value) => {
    const key = toOptionKey(getSelectValueKey(value))
    if (key === undefined) {
      return undefined
    }

    return options.find((option) => toOptionKey(option.value) === key) ?? effectiveSeen.get(key)
  }
}

export const buildSelectValue = (
  sourceValue: SelectValue | undefined,
  nextValue: SelectPrimitiveValue,
  nextData?: unknown
): SelectValue => {
  if (isSelectValueObject(sourceValue)) {
    return { value: nextValue, data: nextData }
  }

  return nextValue
}

export const filterOptionsByLabel = (options: SelectOption[], query: string): SelectOption[] => {
  const keyword = query.trim().toLowerCase()

  if (!keyword) {
    return options
  }

  return options.filter((option) => option.label.toLowerCase().includes(keyword))
}

/**
 * Keeps a selected option visible inside a scrollable option list without
 * moving the page that contains the portalled dropdown.
 */
export const scrollOptionIntoView = (container: HTMLElement | null, optionKey: string | undefined): void => {
  if (!container || optionKey === undefined) {
    return
  }

  const optionElement = Array.from(container.querySelectorAll<HTMLElement>('[data-option-key]'))
    .find((element) => element.dataset.optionKey === optionKey)

  optionElement?.scrollIntoView({ block: 'nearest', behavior: 'auto' })
}

export const isMutableInteraction = (disabled?: boolean, readOnly?: boolean): boolean => {
  return !disabled && !readOnly
}

type CurrencyIntlMeta = {
  groupSymbol: string
  decimalSymbol: string
  maxFractionDigits: number
}

export interface CurrencyFormatOptions {
  allowNegative?: boolean
  maxFractionDigits?: number | undefined
}

export const resolveCurrencyMaxFractionDigits = (step?: string | number): number | undefined => {
  if (step === undefined || step === '' || step === 'any') {
    return undefined
  }
  const normalized = String(step).trim()
  const numericStep = Number(normalized)
  if (!Number.isFinite(numericStep) || numericStep <= 0) {
    return undefined
  }
  const dotIdx = normalized.indexOf('.')
  return dotIdx === -1 ? 0 : normalized.slice(dotIdx + 1).length
}

const getCurrencyIntlMeta = (
  currency: string,
  locale?: string,
  maxFractionDigitsOverride?: number,
): CurrencyIntlMeta | null => {
  const resolvedLocale = resolveCurrencyLocale(currency, locale)
  try {
    const defaultFormatter = new Intl.NumberFormat(resolvedLocale, {
      style: 'currency',
      currency,
    })
    const defaultMaxFraction = defaultFormatter.resolvedOptions().maximumFractionDigits ?? 2
    const maxFractionDigits = maxFractionDigitsOverride !== undefined
      ? Math.max(0, Math.min(20, maxFractionDigitsOverride))
      : defaultMaxFraction

    const probeFormatter = new Intl.NumberFormat(resolvedLocale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    })
    const parts = probeFormatter.formatToParts(1234567.89)
    return {
      groupSymbol: parts.find((part) => part.type === 'group')?.value ?? ',',
      decimalSymbol: parts.find((part) => part.type === 'decimal')?.value ?? '.',
      maxFractionDigits,
    }
  } catch {
    return null
  }
}

/**
 * Normalizes currency input using the locale and precision options.
 * This is a permissive parser, not a business-rule validator: normalization
 * may remove characters or truncate fractions without reporting an error.
 * Consumers that reject invalid input must validate the complete proposed
 * value before normalization, using one acceptance criterion across typing,
 * paste, and full-value replacement. Interpret grouping and decimal separators
 * consistently with the configured locale instead of rejecting punctuation alone.
 * Keep field-specific rules and validation messages in the consuming application.
 */
export const parseCurrency = (
  input: string,
  currency: string,
  locale?: string,
  options?: CurrencyFormatOptions,
): string => {
  if (!currency.trim()) {
    return ''
  }

  const allowNegative = options?.allowNegative ?? true
  const resolvedLocale = resolveCurrencyLocale(currency, locale)
  const meta = getCurrencyIntlMeta(currency, resolvedLocale, options?.maxFractionDigits)
  if (!meta) {
    const fallback = input.replace(/[^\d.-]/g, '')
    if (!allowNegative) {
      return fallback.replace(/-/g, '').replace(/^0+(?=\d)/, '')
    }
    return fallback
  }

  const trimmed = input.trim()
  if (!trimmed) {
    return ''
  }

  const hasMinus = trimmed.includes('-')
  const hasLettersOrSymbols = /[^\d.,\s+-]/.test(trimmed)
  const cleaned = trimmed.replace(/\s/g, '').replace(/-/g, '')

  let intSection = cleaned
  let fracSection = ''
  let hasDecimal = false

  const decimalIdx = cleaned.indexOf(meta.decimalSymbol)
  if (decimalIdx !== -1) {
    hasDecimal = true
    intSection = cleaned.slice(0, decimalIdx)
    fracSection = cleaned.slice(decimalIdx + meta.decimalSymbol.length)
  } else if (meta.groupSymbol === '.') {
    const dotMatches = cleaned.match(/\./g)
    if (dotMatches && dotMatches.length === 1) {
      const dotIdx = cleaned.indexOf('.')
      const beforeDot = cleaned.slice(0, dotIdx).replace(/[^\d]/g, '')
      const afterDot = cleaned.slice(dotIdx + 1).replace(/[^\d]/g, '')
      const isLeadingZeroDecimal = beforeDot === '0'
      const isCanonicalDecimal = !hasLettersOrSymbols && afterDot.length > 0 && afterDot.length !== 3
      if (isLeadingZeroDecimal || isCanonicalDecimal) {
        hasDecimal = true
        intSection = beforeDot
        fracSection = afterDot
      }
    }
  }

  const intPart = intSection
    .split(meta.groupSymbol).join('')
    .replace(/[^\d]/g, '')
    .replace(/^0+(?=\d)/, '')

  const fracPart = meta.maxFractionDigits > 0
    ? fracSection.replace(/[^\d]/g, '').slice(0, meta.maxFractionDigits)
    : ''

  if (!intPart && !fracPart) {
    return ''
  }

  const resolvedInt = intPart || '0'
  const sign = allowNegative && hasMinus && (resolvedInt !== '0' || (fracPart !== '' && Number(fracPart) !== 0)) ? '-' : ''

  if (hasDecimal && meta.maxFractionDigits > 0) {
    return `${sign}${resolvedInt}.${fracPart}`
  }

  return `${sign}${resolvedInt}`
}

export const formatCurrency = (
  raw: string,
  currency: string,
  locale?: string,
  options?: CurrencyFormatOptions,
): string => {
  if (!currency.trim() || !raw) {
    return raw
  }

  const resolvedLocale = resolveCurrencyLocale(currency, locale)
  const meta = getCurrencyIntlMeta(currency, resolvedLocale, options?.maxFractionDigits)
  if (!meta) {
    return raw
  }

  const normalizedRaw = parseCurrency(raw, currency, resolvedLocale, options)
  if (!normalizedRaw) {
    return raw
  }

  const hasTrailingDecimal = normalizedRaw.endsWith('.')
  const [intPart = '0', fracPart = ''] = normalizedRaw.split('.')
  const numericValue = Number(hasTrailingDecimal ? intPart : normalizedRaw)
  if (!Number.isFinite(numericValue)) {
    return raw
  }

  if (hasTrailingDecimal && meta.maxFractionDigits > 0) {
    try {
      const intFormatter = new Intl.NumberFormat(resolvedLocale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })
      const parts = intFormatter.formatToParts(numericValue)
      let lastIntegerIndex = -1
      parts.forEach((part, idx) => {
        if (part.type === 'integer') lastIntegerIndex = idx
      })
      if (lastIntegerIndex !== -1) {
        return parts
          .map((part, idx) => (idx === lastIntegerIndex ? `${part.value}${meta.decimalSymbol}` : part.value))
          .join('')
      }
      return `${intFormatter.format(numericValue)}${meta.decimalSymbol}`
    } catch {
      return raw
    }
  }

  const fractionDigits = Math.min(fracPart.length, meta.maxFractionDigits)
  try {
    const formatter = new Intl.NumberFormat(resolvedLocale, {
      style: 'currency',
      currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: meta.maxFractionDigits,
    })
    return formatter.format(numericValue)
  } catch {
    return raw
  }
}
