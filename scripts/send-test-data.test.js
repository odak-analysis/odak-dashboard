import { describe, expect, it } from 'vitest'
import { today } from './send-test-data.mjs'

describe('today', () => {
  it('uses the store time zone, not the computer time zone', () => {
    // 22:30 UTC on 11 December is already 12 December in Istanbul (UTC+3).
    const now = new Date('2026-12-11T22:30:00Z')
    expect(today('Europe/Istanbul', now)).toBe('2026-12-12')
    expect(today('UTC', now)).toBe('2026-12-11')
  })
})
