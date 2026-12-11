import { formatNumber, hourRange } from '../format.js'

const BAR_COLOR = '#257de0'
const AXIS_COLOR = '#666666'
const GRID_COLOR = '#e6e6e6'
const NOT_MEASURED_COLOR = '#eef0f3'

const label = (hour) => String(hour).padStart(2, '0')

/** Runs of consecutive hours the edge did not measure, as [first, last]. */
export function unmeasuredRanges(entriesByHour) {
  const ranges = []
  for (const { hour, entry_count: count } of entriesByHour) {
    if (count !== null) continue
    const last = ranges.at(-1)
    if (last && last[1] === hour - 1) last[1] = hour
    else ranges.push([hour, hour])
  }
  return ranges
}

/**
 * ECharts option for entries per hour. A measured hour without entries is
 * labelled "0"; an hour the edge did not measure has no bar and a grey band,
 * so the two never look the same.
 */
export function chartOption(entriesByHour) {
  return {
    animation: false,
    grid: { left: 48, right: 16, top: 24, bottom: 32 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: ([point]) => {
        const count = point.value
        const value = count === null || count === undefined || count === '-'
          ? 'not measured'
          : `${formatNumber(count)} ${count === 1 ? 'entry' : 'entries'}`
        return `${hourRange(point.dataIndex)}<br/><strong>${value}</strong>`
      },
    },
    xAxis: {
      type: 'category',
      data: entriesByHour.map(({ hour }) => label(hour)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: GRID_COLOR } },
      axisLabel: { color: AXIS_COLOR },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: GRID_COLOR } },
      axisLabel: { color: AXIS_COLOR },
    },
    series: [
      {
        type: 'bar',
        name: 'Entries',
        data: entriesByHour.map(({ entry_count: count }) => {
          if (count === null) return '-' // No bar.
          if (count === 0) {
            return { value: 0, label: { show: true, position: 'top', color: AXIS_COLOR } }
          }
          return count
        }),
        barMaxWidth: 24,
        itemStyle: { color: BAR_COLOR, borderRadius: [4, 4, 0, 0] },
        markArea: {
          silent: true,
          itemStyle: { color: NOT_MEASURED_COLOR },
          data: unmeasuredRanges(entriesByHour).map(([first, last]) => [
            { xAxis: label(first) },
            { xAxis: label(last) },
          ]),
        },
      },
    ],
  }
}
