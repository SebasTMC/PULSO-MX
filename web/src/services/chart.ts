import { init, use, graphic } from 'echarts/core'
import { LineChart, BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
use([LineChart, BarChart, GridComponent, TooltipComponent, SVGRenderer])
export function plot(el: HTMLElement) {
  const chart = init(el, undefined, { renderer: 'svg' })
  new ResizeObserver(() => chart.resize()).observe(el)
  return (years: number[], data: (number | null)[], bar = false, unit = '') => {
    const color = getComputedStyle(el).getPropertyValue('--muted').trim() || '#506179'
    const grid = getComputedStyle(el).getPropertyValue('--line').trim() || '#d9e2ed'
    const blue = '#3076fa'
    chart.setOption(
      {
        animation: false,
        textStyle: { fontFamily: 'Inter Variable, sans-serif' },
        grid: { left: 10, top: 16, right: 20, bottom: 8, containLabel: true },
        tooltip: {
          trigger: 'axis',
          confine: true,
          renderMode: 'richText',
          valueFormatter: (v: number | null) =>
            v == null
              ? 'Sin dato'
              : v.toLocaleString('es-MX', { maximumFractionDigits: 3 }) + ' ' + unit,
        },
        xAxis: {
          type: 'category',
          data: years.map(String),
          boundaryGap: bar || years.length === 1,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color,
            margin: 14,
            hideOverlap: true,
            interval: Math.max(0, Math.ceil(years.length / (el.clientWidth / 55)) - 1),
          },
        },
        yAxis: {
          type: 'value',
          scale: !bar,
          splitNumber: 5,
          axisLabel: { color, margin: 12 },
          splitLine: { lineStyle: { type: 'dashed', color: grid } },
        },
        series: [
          {
            data,
            type: bar ? 'bar' : 'line',
            symbol: 'circle',
            symbolSize: 6,
            showSymbol: years.length < 22,
            itemStyle: { color: blue, borderRadius: [4, 4, 0, 0] },
            lineStyle: { width: 3 },
            barMaxWidth: 44,
            areaStyle: bar
              ? undefined
              : {
                  color: new graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: 'rgba(48,118,250,.36)' },
                    { offset: 1, color: 'rgba(48,118,250,.015)' },
                  ]),
                },
          },
        ],
      },
      true,
    )
  }
}
