import { BITMAP_CACHE_PIXELS } from './constants'

/** What the page can tell about the device it runs on. */
export interface DeviceHints {
  /** `navigator.deviceMemory` in GB (Chromium only; Safari and Firefox do not report it). */
  deviceMemory?: number
  /** True on phones and tablets: the main pointer is a finger. */
  coarsePointer: boolean
}

/**
 * How many pixels the compression worker may keep decoded (4 bytes each).
 * A desktop tab can hold the full 80 megapixels (about 320 MB). A phone tab
 * gets far less, and mobile Safari reloads a page that goes over, so:
 *
 * - 2 GB or less reported: 12 megapixels (about 48 MB)
 * - 4 GB or less reported, or a touch device that does not report (iPhone, iPad): 24 megapixels (about 96 MB)
 * - anything else: the full budget
 *
 * A picture larger than the budget is still compressed; it is only not kept
 * open, so the next quality change opens the file again.
 */
export function cachePixelBudget({ deviceMemory, coarsePointer }: DeviceHints): number {
  if (typeof deviceMemory === 'number' && deviceMemory > 0) {
    if (deviceMemory <= 2) return 12_000_000
    if (deviceMemory <= 4) return 24_000_000
    return BITMAP_CACHE_PIXELS
  }
  return coarsePointer ? 24_000_000 : BITMAP_CACHE_PIXELS
}

/** Read the hints from the browser; safe to call where there is no window. */
export function currentDeviceHints(): DeviceHints {
  const nav = typeof navigator === 'undefined' ? undefined : navigator as Navigator & { deviceMemory?: number }
  const coarsePointer = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  return { deviceMemory: nav?.deviceMemory, coarsePointer }
}
