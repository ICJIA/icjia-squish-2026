import { describe, it, expect } from 'vitest'
import { cachePixelBudget } from '~/utils/deviceMemory'
import { BITMAP_CACHE_PIXELS } from '~/utils/constants'

// The worker keeps opened pictures decoded at 4 bytes a pixel. A phone tab
// gets far less memory than a desktop one, so the budget follows the device.
describe('cachePixelBudget', () => {
  it('keeps the full budget on a desktop computer', () => {
    expect(cachePixelBudget({ deviceMemory: 8, coarsePointer: false })).toBe(BITMAP_CACHE_PIXELS)
    expect(cachePixelBudget({ coarsePointer: false })).toBe(BITMAP_CACHE_PIXELS)
  })

  it('uses a smaller budget on a touch device that does not report its memory (iPhone, iPad)', () => {
    expect(cachePixelBudget({ coarsePointer: true })).toBe(24_000_000)
  })

  it('follows the reported memory, whatever the pointer', () => {
    expect(cachePixelBudget({ deviceMemory: 1, coarsePointer: true })).toBe(12_000_000)
    expect(cachePixelBudget({ deviceMemory: 2, coarsePointer: false })).toBe(12_000_000)
    expect(cachePixelBudget({ deviceMemory: 4, coarsePointer: true })).toBe(24_000_000)
    expect(cachePixelBudget({ deviceMemory: 8, coarsePointer: true })).toBe(BITMAP_CACHE_PIXELS)
  })

  it('never goes above the desktop budget', () => {
    expect(cachePixelBudget({ deviceMemory: 64, coarsePointer: false })).toBe(BITMAP_CACHE_PIXELS)
  })
})
