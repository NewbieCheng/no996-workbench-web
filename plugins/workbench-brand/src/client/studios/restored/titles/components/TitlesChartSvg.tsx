/**
 * Static placeholder chart axes for the title-evolution view.
 *
 * The chart shows no fabricated data: it renders only the labelled axes until
 * real candidates exist.
 */
export function TitlesChartSvg({ viewWidth, viewHeight }: { readonly viewWidth: number; readonly viewHeight: number }) {
  const padding = { top: 35, right: 40, bottom: 50, left: 55 }
  const innerWidth = viewWidth - padding.left - padding.right
  const innerHeight = viewHeight - padding.top - padding.bottom
  const scaleX = (value: number) => padding.left + ((value - 4) / (12 - 4)) * innerWidth
  const scaleY = (value: number) => padding.top + innerHeight - ((value - 40) / (100 - 40)) * innerHeight
  return (
    <svg viewBox={`0 0 ${viewWidth} ${viewHeight}`} role="img" aria-label="标题进化图坐标轴，当前尚无候选数据">
      <rect
        x={scaleX(8)}
        y={scaleY(100)}
        width={innerWidth - (scaleX(8) - padding.left)}
        height={scaleY(60) - scaleY(100)}
        rx={8}
        className="tl-chart__zone"
      />
      <text x={viewWidth - padding.right - 10} y={padding.top + 22} textAnchor="end" className="tl-chart__better">
        更好 ↗
      </text>
      {[40, 60, 80, 100].map((value) => {
        const y = scaleY(value)
        return (
          <g key={`y-${value}`}>
            <line
              x1={padding.left}
              y1={y}
              x2={viewWidth - padding.right}
              y2={y}
              className="tl-chart__grid"
              strokeDasharray={value === 40 ? undefined : '3 3'}
            />
            <text x={padding.left - 8} y={y + 4} textAnchor="end" className="tl-chart__axis">
              {value}
            </text>
          </g>
        )
      })}
      {[4, 6, 8, 10, 12].map((value) => {
        const x = scaleX(value)
        return (
          <g key={`x-${value}`}>
            <line
              x1={x}
              y1={padding.top}
              x2={x}
              y2={viewHeight - padding.bottom}
              className="tl-chart__grid"
              strokeDasharray={value === 4 ? undefined : '3 3'}
            />
            <text x={x} y={viewHeight - padding.bottom + 18} textAnchor="middle" className="tl-chart__axis">
              {value}%
            </text>
          </g>
        )
      })}
      <text x={padding.left} y={padding.top - 12} className="tl-chart__axis">
        可信度，越往上越好
      </text>
      <text x={viewWidth / 2} y={viewHeight - 12} textAnchor="middle" className="tl-chart__axis">
        预估点击率，越往右越好
      </text>
    </svg>
  )
}
