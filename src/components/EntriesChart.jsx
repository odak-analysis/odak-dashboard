import { BarChart } from 'echarts/charts'
import { GridComponent, MarkAreaComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { SVGRenderer } from 'echarts/renderers'
import { useEffect, useRef } from 'react'
import { chartOption } from './chartOption.js'

echarts.use([BarChart, GridComponent, MarkAreaComponent, TooltipComponent, SVGRenderer])

/** Entries per hour as a bar chart, hours 00–23. */
export default function EntriesChart({ entriesByHour }) {
  const element = useRef(null)
  const chart = useRef(null)

  useEffect(() => {
    chart.current = echarts.init(element.current, null, { renderer: 'svg' })
    const observer = new ResizeObserver(() => chart.current?.resize())
    observer.observe(element.current)
    return () => {
      observer.disconnect()
      chart.current.dispose()
      chart.current = null
    }
  }, [])

  useEffect(() => {
    chart.current.setOption(chartOption(entriesByHour), true)
  }, [entriesByHour])

  return (
    <div
      ref={element}
      className="chart"
      role="img"
      aria-label="Entries per hour, from 00:00 to 24:00"
    />
  )
}
