'use client'

import * as echarts from 'echarts/core'
import { BarChart, LineChart, SankeyChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { useEffect, useRef } from 'react'
import type { EChartsOption } from 'echarts'
import { cn } from '@/lib/utils'

echarts.use([BarChart, LineChart, SankeyChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer])

export type EChartClickParams = {
  name?: string
  value?: number | number[] | string | null
  data?: { source?: string; target?: string; value?: number; name?: string }
}

/** Un gráfico ECharts: se crea una vez, se actualiza cuando cambia la opción y se destruye al salir. Con onClick, tocarlo dispara la acción. */
export function EChart({
  option,
  height = 240,
  ariaLabel,
  onClick,
}: {
  option: EChartsOption
  height?: number
  ariaLabel: string
  onClick?: (params: EChartClickParams) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  const onClickRef = useRef(onClick)
  onClickRef.current = onClick

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const chart = echarts.init(el, undefined, { renderer: 'canvas' })
    chartRef.current = chart
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(el)
    const handler = (params: unknown) => onClickRef.current?.(params as EChartClickParams)
    chart.on('click', handler)
    return () => {
      chart.off('click', handler)
      ro.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    chartRef.current?.setOption(option, true)
  }, [option])

  return <div ref={ref} style={{ height }} role="img" aria-label={ariaLabel} className={cn('w-full', onClick && 'cursor-pointer')} />
}
