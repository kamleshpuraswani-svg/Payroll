// DIVERGES: NEW — modelled on the Payroll Dashboard metric tiles and status chips in pay_dashboard_full.html.
// The 14 Dashboard visuals copy that capture and DASHBOARD_CHARTS in the captured Payroll app.
// Statutory/structure tiles come from employees_compensation.html. New trend and age views use the same charts and kit table.
import { useState } from 'react'
import {
  Bar, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import InfoTip from './cc/InfoTip.jsx'
import { WidgetTable } from './cc/Widget.jsx'
import StatusPill from './cc/StatusPill.jsx'
import Select from './Select.jsx'
import { formatValue } from '../data/payroll.js'

const indigo = '#8098F9'
const green = '#47CD89'
const amber = '#FDB022'
const red = '#F97066'
const blue = '#53B1FD'
const violet = '#7A5AF8'
const darkIndigo = '#444CE7'
const tickColor = '#475467'
const gridColor = '#EAECF0'
const chartColors = {
  5: [green, red, indigo], 6: [amber], 7: [indigo, green], 8: [indigo],
  10: [darkIndigo, indigo], 11: [green, indigo], 12: [violet],
  13: [indigo, amber, green], 14: [green, indigo], 18: [blue],
  32: [darkIndigo, green, amber, blue, violet],
  33: [darkIndigo, '#EC4899'], 34: [green, red, darkIndigo],
}
const axisTitles = { 8: 'Annual CTC Range', 9: 'Department', 11: 'Statutory Component', 27: 'Days since Last Working Date', 33: 'Department' }
const overviewIcons = [
  'icon-currency-rupee rounded-lg border 2xl:text-xl 2xl-to-xl:text-lg text-lg 2xl:p-2 2xl-to-xl:p-1.5 p-1.5 shrink-0 border-indigo-300 bg-indigo-50 text-indigo-500',
  'icon-bank rounded-lg border 2xl:text-xl 2xl-to-xl:text-lg text-lg 2xl:p-2 2xl-to-xl:p-1.5 p-1.5 shrink-0 border-success-300 bg-success-50 text-success-500',
  'icon-users-01 rounded-lg border 2xl:text-xl 2xl-to-xl:text-lg text-lg 2xl:p-2 2xl-to-xl:p-1.5 p-1.5 shrink-0 border-blue-300 bg-blue-50 text-blue-500',
  'icon-shield-tick rounded-lg border 2xl:text-xl 2xl-to-xl:text-lg text-lg 2xl:p-2 2xl-to-xl:p-1.5 p-1.5 shrink-0 border-primary-300 bg-primary-50 text-primary-500',
]
const chipClass = 'flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-lg border px-3 py-2 2xl:text-sm text-xs font-semibold'
const tones = {
  indigo: ['border-indigo-100 bg-indigo-25 text-indigo-700', 'bg-indigo-400', indigo],
  green: ['border-success-100 bg-success-25 text-success-700', 'bg-success-400', green],
  amber: ['border-warning-100 bg-warning-25 text-warning-700', 'bg-warning-400', amber],
  red: ['border-error-100 bg-error-25 text-error-700', 'bg-error-400', red],
  blue: ['border-blue-100 bg-blue-25 text-blue-700', 'bg-blue-400', blue],
}

function MetricTile({ metric, icon, dense, compact }) {
  const { label, value, format, tip, detail } = metric
  const full = formatValue(value, format)
  return (
    <div className="h-full min-w-0">
      <div className={dense
        ? '2xl-to-xl:p-4 transition-colors focus:outline-none focus-visible:outline-none h-full bg-white rounded-xl border 2xl:px-3 2xl:py-2.5 p-2.5'
        : '2xl:px-6 transition-colors focus:outline-none focus-visible:outline-none h-full bg-white rounded-xl border 2xl:pl-3 2xl:pr-2 2xl:py-3 2xl-to-xl:p-3 p-3'}>
        <h3 className="text-gray-600 2xl:text-sm 2xl-to-xl:text-xs text-xs font-medium">
          {label} {tip && <InfoTip text={tip} className="icon-info-circle text-gray-400 cursor-pointer inline-block align-middle -mt-0.5 ml-0.5 text-sm" />}
        </h3>
        <div className={dense ? 'flex justify-between items-center mt-1' : 'flex justify-between items-center 2xl:mt-2 2xl-to-xl:mt-1.5 mt-1.5'}>
          <div className="flex flex-col w-full min-w-0 gap-0">
            <div className="flex items-center justify-between gap-x-2">
              <p title={full} className={dense ? 'font-semibold truncate 2xl:text-lg text-base text-gray-900' : 'font-semibold truncate 2xl:text-2xl 2xl-to-xl:text-xl text-xl text-gray-900'}>
                {compact && format === 'money' ? formatValue(value, format, true) : full}
              </p>
              {icon && <span aria-hidden="true" className={icon} />}
            </div>
            {detail && <span className="2xl:text-xs 2xl-to-xl:text-[11px] text-[10px] text-gray-700">{detail}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}

function MetricGrid({ data, id }) {
  const { rows, series, metrics } = data
  const tiles = metrics.length ? metrics : rows.map(row => ({ label: row.label, value: row[series[0].key], format: series[0].format }))
  const layout = {
    1: 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4',
    11: 'grid grid-cols-1 sm:grid-cols-3 gap-2',
    12: 'grid gap-3 grid-cols-1 sm:grid-cols-3',
    13: 'grid grid-cols-1 sm:grid-cols-2 gap-2',
    14: 'grid gap-3 grid-cols-1 sm:grid-cols-2 auto-rows-fr grow',
    29: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
    30: 'grid grid-cols-1 sm:grid-cols-2 gap-2',
    32: 'grid grid-cols-1 sm:grid-cols-3 gap-2',
    33: 'grid grid-cols-1 sm:grid-cols-3 gap-2',
    34: 'grid grid-cols-1 sm:grid-cols-3 gap-2',
  }
  return <div className={layout[id]}>{tiles.map((metric, index) => (
    <MetricTile key={metric.label} metric={metric} icon={id === 1 && overviewIcons[index]} dense={id === 14} compact={[11, 12, 29, 30, 32, 33, 34].includes(id)} />
  ))}</div>
}

function StatusRow({ label, value, tone, percentage, icon }) {
  const [style, dot, color] = tones[tone]
  return <div className={chipClass + ' ' + style}>
    <span className="flex items-center gap-x-2 min-w-0">
      <span className="flex shrink-0 items-center">{icon ? <span aria-hidden="true" className={icon} /> : <span className={'w-1.5 h-1.5 rounded-full ' + dot} style={{backgroundColor: color}} />}</span>
      <span className="break-words min-w-0">{label}</span>
    </span>
    <span className="ml-auto flex items-center gap-x-1 shrink-0">{value}
      {percentage && <span className="text-xs font-medium">({percentage})</span>}
    </span>
  </div>
}

function Donut({ id, data }) {
  const key = data.series[0]?.key || 'count'
  const sum = data.rows.reduce((total, row) => total + row[key], 0)
  const percentage = value => (sum ? 100 * value / sum : 0).toLocaleString('en-IN', {maximumFractionDigits: 2}) + '%'
  const palette = id === 2 ? ['indigo', 'amber'] : id === 17 ? ['indigo', 'green', 'amber', 'red'] : ['green', 'amber', 'red']
  const rows = data.rows.map((row, index) => ({ ...row, tone: palette[index], percentage: percentage(row[key]) }))
  const center = id === 2 ? sum : id === 17 ? (data.metrics?.[0]?.value ?? sum) : rows.find(row => row.label === 'Approved')?.percentage || '0%'
  const centerLabel = id === 2 || id === 17 ? <>Total<br />Employees</> : 'Approved'
  return <div className="grow flex flex-wrap content-center items-center justify-center gap-4">
    <div className="relative w-28 2xl:w-36 shrink-0 aspect-square">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{width:112,height:112}}>
        <PieChart>
          <Pie data={rows} dataKey={key} nameKey="label" innerRadius="70%" outerRadius="100%" paddingAngle={2} stroke="none" isAnimationActive={false}>
            {rows.map(row => <Cell key={row.label} fill={tones[row.tone][2]} />)}
          </Pie>
          <Tooltip isAnimationActive={false} content={({active,payload}) => {
            const row = payload?.[0]?.payload
            return active && row ? <div className="rounded-md text-white bg-black px-3 py-2"><span className="text-xs font-medium">{row.label} · {row[key]} ({row.percentage})</span></div> : null
          }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span className="text-gray-900 text-sm font-bold leading-tight">{center}</span>
        <span className="text-gray-500 text-xxs font-semibold leading-tight">{centerLabel}</span>
      </div>
    </div>
    <div className="grow basis-60 max-w-[260px] min-w-0 flex flex-col gap-y-2">
      {rows.map(row => <StatusRow key={row.label} label={row.label} value={row[key]} tone={row.tone} percentage={row.percentage} />)}
    </div>
  </div>
}

function PayrollStatus({ data, units = [], statusUnitId, onStatusUnitChange }) {
  const statusTones = ['green', 'amber', 'blue']
  const icons = ['icon-circle-checked', 'icon-clock', 'icon-file-06']
  if (data.message) return <p className="text-sm text-gray-600">{data.message}</p>
  const statuses = data.metrics.length ? data.metrics : data.rows.map(row => ({label: row.label, value: row[data.series[0]?.key || 'count']}))
  const currentUnit = units.find(u => u.id === statusUnitId) || units[0]
  return <div className="flex flex-col gap-y-3">
    {units.length > 1 && (
      <div className="flex items-center justify-between gap-x-2 font-semibold 2xl:text-sm text-xs">
        <span className="ml-auto shrink-0">
          <Select
            value={currentUnit?.name || ''}
            options={units.map(u => u.name)}
            onChange={(name) => {
              const found = units.find(u => u.name === name)
              if (found) onStatusUnitChange?.(found.id)
            }}
            controlCls="css-9pmlob-control"
            width={192}
            id={4}
          />
        </span>
      </div>
    )}
    <div className="flex flex-col gap-y-2">
      {statuses.map((item,index) => <StatusRow key={item.label} label={item.label} value={item.value} tone={statusTones[index] || 'indigo'} icon={icons[index]} />)}
    </div>
  </div>
}

function ChartTooltip({ active, payload, series }) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  const details = row.detail || []
  const values = series.filter(item => row[item.key] != null && !details.some(detail => detail.label === item.label)).map(item => ({
    ...item, value: row[item.key],
  }))
  return <div className="rounded-md text-white bg-black px-3 py-2">
    <div className="text-xs font-semibold mb-1">{row.label}</div>
    <hr className="border-gray-400 my-2" />
    <div className="flex flex-col gap-y-1.5">{[...values, ...details].map(item => (
      <div className="flex items-center gap-x-1 text-xs" key={item.label}>
        <span className="flex items-center gap-x-2 text-gray-200 font-medium">
          {item.color && <span className="w-2 h-2 rounded-full shrink-0" style={{backgroundColor:item.color}} />}{item.label}
        </span>
        <span className="font-semibold">{formatValue(item.value, item.format)}</span>
      </div>
    ))}</div>
  </div>
}

const chartTick = {fontSize: 12, fill: tickColor}
const countFormat = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 1})
const formatTick = value => countFormat.format(value)
const moneyTick = value => formatValue(value, 'money', true).replace('₹', '').trim()

function chartSeries(id, series, deptIndex) {
  const palette = chartColors[id] || [indigo, green, amber]
  if (id === 9) return [{...series[deptIndex], color: deptIndex === 0 ? amber : indigo}]
  return series.map((item,index) => {
    let color = palette[index]
    if (id === 11) color = item.label.startsWith('Employer') ? indigo : green
    if (id === 14) color = item.label.includes('Recovered') ? green : indigo
    return {...item, color: color || blue}
  })
}

function AxesChart({ id, data, deptIndex = 1 }) {
  const series = chartSeries(id, data.series, deptIndex)
  if (!series.length) return null
  const months = !axisTitles[id]
  const yTitle = series[0].format === 'money' ? 'Amount (₹)' : series[0].label
  const stacked = [5, 11, 13, 14, 32].includes(id)
  const secondary = id === 34
  const secondarySeries = secondary ? series.find(item => item.format !== series[0].format) : null
  const axisName = id === 7 ? 'Growth (%)' : yTitle
  const forecast = id === 10 ? data.rows.find(row => row[series[1]?.key] != null && row[series[0].key] == null) : null
  const weekOrUnit = [8,9,27,33].includes(id)
  const xTick = label => {
    if (months && id !== 5 && typeof label === 'string') return label.split(' ')[0]
    return label
  }
  const plotLine = (item,index) => id === 10 || id === 25 || id === 23 || (id === 34 && item === secondarySeries)
  return <div className="2xl:h-[396px] 2xl-to-xl:h-[360px] h-[360px]">
    <div className="w-full h-full flex flex-col">
      <ul className="flex items-center justify-end flex-wrap gap-x-6 gap-y-2 mb-6">
        {series.map(item => <li className="flex items-center" key={item.key}><span className="w-2 h-2 block rounded-full mr-1" style={{backgroundColor:item.color}} /><span className="text-xs text-slate-600">{item.label}</span></li>)}
      </ul>
      <div className="flex min-h-0 flex-1">
        <div className="w-4 shrink-0 mr-2 flex items-center justify-center"><span className="text-xs font-medium text-gray-600 whitespace-nowrap [writing-mode:vertical-rl] rotate-180">{axisName}</span></div>
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{width: 400,height:300}}>
              <ComposedChart data={data.rows} margin={{top: id === 10 ? 24 : 10, right:10, left:10, bottom:0}} barGap={4} barCategoryGap={data.rows.length <=3 ? '35%' : '15%'}>
                <CartesianGrid vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={data.rows.length <= 6 && weekOrUnit ? {fontSize: 11, fill: tickColor} : chartTick} interval={data.rows.length <= 6 ? 0 : 'preserveEnd'} minTickGap={5} height={weekOrUnit ? 50 : 30} tickFormatter={xTick} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={chartTick} width={series[0].format === 'money' ? 60 : 40} allowDecimals={series[0].format !== 'count'} padding={{top: 12, bottom: 4}} domain={[min => min < 0 ? Math.floor(min * 1.15) : 0, max => max > 0 ? Math.ceil(max * 1.15) : 'auto']} tickFormatter={series[0].format === 'money' ? moneyTick : formatTick} />
                {secondarySeries && <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={chartTick} allowDecimals={false} width={50} padding={{top: 12, bottom: 4}} domain={[min => min < 0 ? Math.floor(min * 1.15) : 0, max => max > 0 ? Math.ceil(max * 1.15) : 'auto']} tickFormatter={secondarySeries.format === 'money' ? moneyTick : formatTick} />}
                <Tooltip cursor={{fill:gridColor,fillOpacity:0.5}} isAnimationActive={false} content={<ChartTooltip series={series} />} />
                {forecast && <ReferenceLine yAxisId="left" x={forecast.label} stroke="#98A2B3" strokeDasharray="4 4" label={{value:'Today',position:'insideTopRight',fill:tickColor,fontSize:12}} />}
                {id === 34 && secondarySeries && <ReferenceLine yAxisId="right" y={0} stroke={gridColor} />}
                {series.map((item,index) => {
                  const yAxisId = item === secondarySeries ? 'right' : 'left'
                  return plotLine(item,index) ? <Line key={item.key} yAxisId={yAxisId} dataKey={item.key} name={item.label} stroke={item.color} strokeWidth={2} strokeDasharray={id === 10 && index === 1 ? '5 5' : undefined} dot={{r:4,fill:item.color}} activeDot={{r:5}} isAnimationActive={false} />
                    : <Bar key={item.key} yAxisId={yAxisId} dataKey={item.key} name={item.label} fill={item.color} stackId={stacked ? 'total' : undefined} maxBarSize={36} radius={stacked && index < series.length-1 ? 0 : [4,4,0,0]} isAnimationActive={false} />
                })}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="h-4 mt-1 shrink-0 flex items-center justify-center"><span className="text-xs font-medium text-gray-600 whitespace-nowrap">{axisTitles[id] || 'Month'}</span></div>
        </div>
        {secondarySeries && <div className="w-4 shrink-0 mr-2 flex items-center justify-center"><span className="text-xs font-medium text-gray-600 whitespace-nowrap [writing-mode:vertical-rl] rotate-180">{secondarySeries.format === 'money' ? 'Amount (₹)' : secondarySeries.label}</span></div>}
      </div>
    </div>
  </div>
}

function DepartmentCost({ data }) {
  const [view, setView] = useState(1)
  const buttonClass = 'block font-medium rounded-full transition-colors py-0.5 px-2.5 text-xs'
  return <>
    <AxesChart id={9} data={data} deptIndex={view} />
    <div className="flex justify-center mt-4"><div className="flex gap-1 bg-gray-50 rounded-full border border-gray-200 p-0.5">
      {data.series.map((item,index) => <button type="button" key={item.key} aria-pressed={view===index} onClick={() => setView(index)} className={view === index ? buttonClass + ' bg-indigo-600 text-white' : buttonClass}>{item.label}</button>)}
    </div></div>
  </>
}

function GroupTable({ id, data }) {
  if (id === 19) return <WidgetTable heads={data.columns.map(column => column.label)} rows={data.rows.map(row => data.columns.map(col => col.key === 'label' ? row[col.key] : <StatusPill label={row[col.key]} family={row[col.key] === 'Generated' ? 'success' : 'warning'} />))} numbered={false} />
  const heading = id === 20 ? 'Payroll Month' : 'Age'
  return <WidgetTable heads={[heading,...data.series.map(item => item.label)]} numbered={false}
    rows={data.rows.map(row => [row.label,...data.series.map(item => formatValue(row[item.key],item.format))])} />
}

function StatutoryCoverageWidget({ data }) {
  const total = data.metrics?.[0]?.value || 0
  const barColors = [darkIndigo, blue, green, violet, amber]
  return (
    <div className="flex flex-col gap-y-3 grow">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-500 font-medium">Covered employees by statutory scheme</span>
        <span className="px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold">
          Active on Payroll: {formatValue(total)}
        </span>
      </div>
      <div className="2xl:h-[260px] h-[235px] w-full">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 380, height: 235 }}>
          <ComposedChart layout="vertical" data={data.rows} margin={{ top: 4, right: 24, left: 10, bottom: 4 }} barCategoryGap="24%">
            <CartesianGrid horizontal={false} stroke={gridColor} />
            <XAxis type="number" domain={[0, Math.max(total, 1)]} axisLine={false} tickLine={false} tick={chartTick} tickFormatter={formatTick} />
            <YAxis type="category" dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: tickColor, fontWeight: 500 }} width={64} />
            <Tooltip
              cursor={{ fill: gridColor, fillOpacity: 0.4 }}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload
                if (!active || !row) return null
                return (
                  <div className="rounded-md text-white bg-black px-3 py-2 text-xs">
                    <div className="font-semibold mb-1">{row.label}</div>
                    <div>Covered: <span className="font-semibold">{formatValue(row.count)} / {formatValue(row.total)}</span> ({row.pct}%)</div>
                  </div>
                )
              }}
            />
            <Bar dataKey="count" name="Covered Employees" radius={[0, 6, 6, 0]} maxBarSize={22} background={{ fill: '#F2F4F7', radius: 6 }} isAnimationActive={false}>
              {data.rows.map((r, i) => <Cell key={r.label} fill={barColors[i % barColors.length]} />)}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function PendingFnfWidget({ data }) {
  return (
    <div className="flex flex-col gap-y-4">
      <MetricGrid id={29} data={data} />
      <WidgetTable
        heads={['Employee', 'Last Working Day', 'Days Pending']}
        numbered={false}
        max="max-h-[260px]"
        empty="No pending F&F settlements."
        rows={data.rows.map(r => [
          <div>
            <div className="font-semibold text-gray-900">{r.name}</div>
            <div className="text-[11px] text-gray-500">{r.empId} · {r.bu}</div>
          </div>,
          r.lwd,
          <span className={`font-semibold ${r.days > 15 ? 'text-error-600' : r.days > 7 ? 'text-warning-600' : 'text-gray-700'}`}>{r.days}</span>,
        ])}
      />
    </div>
  )
}

function GrossToNetWidget({ data }) {
  const gross = data.rows[0]?.value || 1
  return (
    <div className="flex flex-col gap-y-3">
      <MetricGrid id={30} data={data} />
      <div className="2xl:h-[320px] 2xl-to-xl:h-[290px] h-[290px] flex min-h-0">
        <div className="w-4 shrink-0 mr-2 flex items-center justify-center">
          <span className="text-xs font-medium text-gray-600 whitespace-nowrap [writing-mode:vertical-rl] rotate-180">Amount (₹)</span>
        </div>
        <div className="flex-1 min-w-0">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 400, height: 280 }}>
            <ComposedChart data={data.rows} margin={{ top: 12, right: 10, left: 10, bottom: 0 }} barCategoryGap="18%">
              <CartesianGrid vertical={false} stroke={gridColor} />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: tickColor }} interval={0} height={34} />
              <YAxis axisLine={false} tickLine={false} tick={chartTick} width={60} tickFormatter={moneyTick} domain={[0, max => Math.ceil(max * 1.1)]} />
              <Tooltip
                cursor={{ fill: gridColor, fillOpacity: 0.5 }}
                isAnimationActive={false}
                content={({ active, payload }) => {
                  const row = payload?.[0]?.payload
                  if (!active || !row) return null
                  const pct = ((row.value / gross) * 100).toFixed(1)
                  return (
                    <div className="rounded-md text-white bg-black px-3 py-2 text-xs">
                      <div className="font-semibold mb-1">{row.label}</div>
                      <div>{row.kind === 'deduction' ? 'Deducted' : 'Amount'}: <span className="font-semibold">{formatValue(row.value, 'money')}</span></div>
                      <div className="text-gray-300">Share of gross: {pct}%</div>
                    </div>
                  )
                }}
              />
              <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
              <Bar dataKey="value" stackId="w" maxBarSize={38} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                {data.rows.map(s => (
                  <Cell key={s.label} fill={s.kind === 'gross' ? darkIndigo : s.kind === 'net' ? green : red} />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

function SalaryComponentWidget({ data }) {
  const total = data.metrics[0]?.value || 0
  return (
    <div className="grow flex flex-col sm:flex-row items-center justify-center gap-6">
      <div className="relative w-44 2xl:w-52 shrink-0 aspect-square">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 176, height: 176 }}>
          <PieChart>
            <Pie data={data.rows} dataKey="value" nameKey="label" innerRadius="66%" outerRadius="96%" paddingAngle={2} stroke="none" isAnimationActive={false}>
              {data.rows.map(r => <Cell key={r.label} fill={r.fill} />)}
            </Pie>
            <Tooltip
              isAnimationActive={false}
              content={({ active, payload }) => {
                const r = payload?.[0]?.payload
                return active && r ? (
                  <div className="rounded-md text-white bg-black px-3 py-2 text-xs">
                    <span className="font-medium">{r.label} · {formatValue(r.value, 'money')} ({r.pct}%)</span>
                  </div>
                ) : null
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Total Gross</span>
          <span className="text-sm font-bold text-gray-900 mt-0.5">{formatValue(total, 'money', true)}</span>
        </div>
      </div>
      <div className="w-full max-w-[300px] space-y-2.5">
        {data.rows.map(r => (
          <div key={r.label} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-2 font-medium text-gray-700 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: r.fill }} />
              <span className="truncate">{r.label}</span>
            </span>
            <span className="shrink-0 text-right tabular-nums">
              <span className="font-semibold text-gray-900">{formatValue(r.value, 'money', true)}</span>
              <span className="text-gray-400 font-medium ml-1.5">{r.pct}%</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function PayrollChart({ id, data, units, statusUnitId, onStatusUnitChange }) {
  let content
  if (id === 1) content = <MetricGrid id={id} data={data} />
  else if (id === 15) content = <StatutoryCoverageWidget data={data} />
  else if ([2, 3, 17].includes(id)) content = <Donut id={id} data={data} />
  else if (id === 4) content = <PayrollStatus data={data} units={units} statusUnitId={statusUnitId} onStatusUnitChange={onStatusUnitChange} />
  else if (id === 9) content = <DepartmentCost data={data} />
  else if (id === 14) content = <div className="grid grid-cols-1 xl:grid-cols-5 overflow-hidden rounded-lg border border-gray-200">
    <div className="xl:col-span-2 flex flex-col gap-y-2 p-3 border-b xl:border-b-0 xl:border-r border-gray-200 bg-gray-50"><MetricGrid id={id} data={data}/></div>
    <div className="xl:col-span-3 p-4 flex flex-col justify-center"><AxesChart id={id} data={data}/></div>
  </div>
  else if ([19,20,21].includes(id)) content = <GroupTable id={id} data={data} />
  else if (id === 29) content = <PendingFnfWidget data={data} />
  else if (id === 30) content = <GrossToNetWidget data={data} />
  else if (id === 31) content = <SalaryComponentWidget data={data} />
  else content = <div className={[12, 32, 33, 34].includes(id) ? 'flex flex-col gap-y-4' : 'flex flex-col gap-y-2'}>
    {[11,12,13,32,33,34].includes(id) && <MetricGrid id={id} data={data} />}
    <AxesChart id={id} data={data} />
  </div>
  return <div className="2xl:p-5 p-4 grow flex flex-col">{content}</div>
}
