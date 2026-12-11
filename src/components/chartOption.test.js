import { describe, expect, it } from 'vitest'
import { OVERVIEW } from '../test/server.js'
import { chartOption, unmeasuredRanges } from './chartOption.js'

describe('chartOption', () => {
  const option = chartOption(OVERVIEW.entries_by_hour)

  it('has one bar per hour, and none for an unmeasured hour', () => {
    expect(option.xAxis.data).toHaveLength(24)
    expect(option.xAxis.data[9]).toBe('09')
    const data = option.series[0].data
    expect(data[10]).toBe(15)
    expect(data[0]).toBe('-')
  })

  it('labels a measured hour without entries with 0', () => {
    const zero = option.series[0].data[9]
    expect(zero.value).toBe(0)
    expect(zero.label.show).toBe(true)
  })

  it('shades the runs of hours that were not measured', () => {
    // The test data measures hours 9 to 11 only.
    expect(unmeasuredRanges(OVERVIEW.entries_by_hour)).toEqual([[0, 8], [12, 23]])
    expect(option.series[0].markArea.data).toEqual([
      [{ xAxis: '00' }, { xAxis: '08' }],
      [{ xAxis: '12' }, { xAxis: '23' }],
    ])
  })

  it('shades nothing when every hour was measured', () => {
    const all = OVERVIEW.entries_by_hour.map(({ hour }) => ({ hour, entry_count: 1 }))
    expect(unmeasuredRanges(all)).toEqual([])
  })

  it('names the hour and the count in the tooltip', () => {
    const tooltip = option.tooltip.formatter
    expect(tooltip([{ dataIndex: 10, value: 15 }])).toBe('10:00–11:00<br/><strong>15 entries</strong>')
    expect(tooltip([{ dataIndex: 11, value: 1 }])).toBe('11:00–12:00<br/><strong>1 entry</strong>')
    expect(tooltip([{ dataIndex: 0, value: '-' }])).toBe('00:00–01:00<br/><strong>not measured</strong>')
  })
})
