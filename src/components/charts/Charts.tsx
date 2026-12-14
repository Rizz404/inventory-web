import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDate, formatNumber } from '@/format'

// Waybill palette for data: ink first, then ledger, sticker, kraft and neutrals.
// Every series colour keeps 3:1 against white (WCAG 1.4.11).
const SERIES = ['#151515', '#1f6f5c', '#ff5a1f', '#8a6a48', '#6b6860', '#b0380b', '#868379', '#3d2e1e']
const AXIS = { stroke: '#6b6860', fontSize: 12 }
const GRID = '#dcdad3'

interface Datum {
  label: string
  value: number
  /** Semantic colour; set before zero rows are filtered so colours never shift. */
  color?: string
}

/**
 * Chart frame: caption, the chart (decorative for assistive tech), and a visually hidden data
 * table with the same numbers (FND-10, A11Y-1). `table` can be shown visibly with `showTable`.
 */
function ChartFigure({
  title,
  rows,
  valueLabel,
  children,
  showTable,
  empty,
}: {
  title: string
  rows: Datum[]
  valueLabel: string
  children: ReactNode
  showTable?: boolean
  empty: boolean
}) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <figure aria-labelledby={`${id}-cap`} className="panel p-4">
      <figcaption id={`${id}-cap`} className="mb-3 text-sm font-semibold">
        {title}
      </figcaption>
      {empty ? (
        <p className="py-8 text-center text-sm text-ink-2">{t('charts.noData')}</p>
      ) : (
        <>
          <div aria-hidden>{children}</div>
          <table className={showTable ? 'mt-3 w-full text-sm' : 'sr-only'}>
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="text-left text-ink-2">
                <th scope="col" className="py-1 font-medium">
                  {t('charts.category')}
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  {valueLabel}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.label}-${i}`} className="border-t border-rule">
                  <th scope="row" className="py-1 text-left font-normal">
                    {r.label}
                  </th>
                  <td className="py-1 text-right tabular-nums">{formatNumber(r.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </figure>
  )
}

const tooltipStyle = { contentStyle: { borderRadius: 5, border: '1px solid #dcdad3', fontSize: 13 }, cursor: { fill: '#efe6d6' } }

/** Counts over time (creation trends, scans per day…). Dates are formatted in the UI locale. */
export function TrendChart({ title, data, valueLabel, height = 220 }: { title: string; data: { date: string; count: number }[] | null | undefined; valueLabel?: string; height?: number }) {
  const { t } = useTranslation()
  const rows = (data ?? []).map((d) => ({ label: formatDate(d.date, 'short') ?? d.date, value: d.count }))
  return (
    <ChartFigure title={title} rows={rows} valueLabel={valueLabel ?? t('charts.count')} empty={rows.length === 0}>
      <LineChart data={rows} responsive style={{ width: '100%', height }} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={24} />
        <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} width="auto" />
        <Tooltip {...tooltipStyle} formatter={(v) => [formatNumber(Number(v)), valueLabel ?? t('charts.count')]} />
        <Line type="monotone" dataKey="value" stroke={SERIES[0]} strokeWidth={2} dot={rows.length < 40} isAnimationActive={false} />
      </LineChart>
    </ChartFigure>
  )
}

/** Horizontal bars for a breakdown (by category, location, vendor…). Long labels are truncated. */
export function BreakdownBar({ title, data, valueLabel, max = 10 }: { title: string; data: Datum[]; valueLabel?: string; max?: number }) {
  const { t } = useTranslation()
  const rows = [...data].sort((a, b) => b.value - a.value).slice(0, max)
  const height = Math.max(120, rows.length * 32 + 24)
  return (
    <ChartFigure title={title} rows={rows} valueLabel={valueLabel ?? t('charts.count')} empty={rows.every((r) => !r.value)}>
      <BarChart data={rows} layout="vertical" responsive style={{ width: '100%', height }} margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis
          type="category"
          dataKey="label"
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          width={130}
          tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)}
        />
        <Tooltip {...tooltipStyle} formatter={(v) => [formatNumber(Number(v)), valueLabel ?? t('charts.count')]} />
        <Bar dataKey="value" fill={SERIES[0]} radius={[0, 3, 3, 0]} barSize={18} isAnimationActive={false} />
      </BarChart>
    </ChartFigure>
  )
}

/** Share of a whole (status, condition, role…). Shows the legend as a list with counts. */
export function Donut({ title, data, colors }: { title: string; data: Datum[]; colors?: string[] }) {
  const { t } = useTranslation()
  const palette = colors ?? SERIES
  // Assign colours by original position, then drop empty slices.
  const rows = data.map((d, i) => ({ ...d, color: d.color ?? palette[i % palette.length] })).filter((d) => d.value > 0)
  const total = rows.reduce((s, d) => s + d.value, 0)
  return (
    <ChartFigure title={title} rows={data} valueLabel={t('charts.count')} empty={total === 0}>
      <div className="flex flex-wrap items-center gap-4">
        <PieChart responsive style={{ width: 160, height: 160 }}>
          <Pie data={rows} dataKey="value" nameKey="label" innerRadius={48} outerRadius={76} paddingAngle={1} stroke="#ffffff" isAnimationActive={false}>
            {rows.map((r, i) => (
              <Cell key={`${r.label}-${i}`} fill={r.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle.contentStyle} formatter={(v, n) => [formatNumber(Number(v)), String(n)]} />
        </PieChart>
        <ul className="min-w-40 flex-1 space-y-1 text-sm">
          {rows.map((r, i) => (
            <li key={`${r.label}-${i}`} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: r.color }} />
              <span className="min-w-0 flex-1 truncate">{r.label}</span>
              <span className="tabular-nums">{formatNumber(r.value)}</span>
              <span className="w-10 text-right text-xs text-ink-2 tabular-nums">{Math.round((r.value / total) * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </ChartFigure>
  )
}
