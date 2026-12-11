import { formatNumber, hourRange } from '../format.js'

const BAR_COLOR = '#257de0'
const AXIS_COLOR = '#666666'
const GRID_COLOR = '#e6e6e6'

/** ECharts option for entries per hour; an unmeasured hour has no bar. */
export function chartOption(entriesByHour) {
  return {
    animation: false,
    grid: { left: 48, right: 16, top: 16, bottom: 32 },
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
      data: entriesByHour.map(({ hour }) => String(hour).padStart(2, '0')),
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
        // An hour the edge did not measure has no bar ('-' in ECharts).
        data: entriesByHour.map(({ entry_count: count }) => (count === null ? '-' : count)),
        barMaxWidth: 24,
        itemStyle: { color: BAR_COLOR, borderRadius: [4, 4, 0, 0] },
      },
    ],
  }
}
