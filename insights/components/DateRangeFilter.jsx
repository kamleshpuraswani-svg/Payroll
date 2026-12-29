// COPIED from insights.html and DateRangeFilter / DateRangeMonthPicker / DateRangeYearPicker in the CollabCRM Payroll bundle.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Button from './cc/Button.jsx'
import Select from './Select.jsx'

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const FY_MONTH_PRESETS = [
  { value: 'fy-2026', label: 'Full FY 2026-27', startMonth: '2026-04', endMonth: '2027-03' },
  { value: 'last-6', label: 'Last 6 Months', startMonth: '2026-10', endMonth: '2027-03' },
  { value: 'last-qtr', label: 'Last Quarter', startMonth: '2027-01', endMonth: '2027-03' },
  { value: 'q3', label: 'Q3 (Oct–Dec 2026)', startMonth: '2026-10', endMonth: '2026-12' },
  { value: 'last-month', label: 'Last Month', startMonth: '2027-02', endMonth: '2027-02' },
  { value: 'this-month', label: 'This Month', startMonth: '2027-03', endMonth: '2027-03' },
]

export const PROJECTION_PRESETS = [
  { value: 'last-3', label: 'Last 3 Months', startMonth: '2026-12', endMonth: '2027-02' },
  { value: 'last-6', label: 'Last 6 Months', startMonth: '2026-09', endMonth: '2027-02' },
  { value: 'last-12', label: 'Last 12 Months', startMonth: '2026-03', endMonth: '2027-02' },
]

export const YEAR_PRESETS = [
  { value: 2026, label: 'FY 2026-27' },
  { value: 2025, label: 'FY 2025-26' },
]

function parseYm(ym) {
  const [y, m] = (ym || '2026-04').split('-').map(Number)
  return { year: y, month: m - 1 }
}

function toYm(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`
}

function formatYmShort(ym) {
  const { year, month } = parseYm(ym)
  return `${SHORT_MONTHS[month]} ${String(year).slice(-2)}`
}

export function formatMonthRangeLabel(range) {
  if (!range?.startMonth || !range?.endMonth) return 'Apr 26 – Mar 27'
  if (range.startMonth === range.endMonth) return formatYmShort(range.startMonth)
  return `${formatYmShort(range.startMonth)} – ${formatYmShort(range.endMonth)}`
}

function inFyWindow(year, monthIndex) {
  const ym = toYm(year, monthIndex)
  return ym >= '2026-04' && ym <= '2027-03'
}

function useFloatingBox(anchorRef, open, widthHint = 360) {
  const [box, setBox] = useState(null)
  useLayoutEffect(() => {
    if (!open || !anchorRef.current) { setBox(null); return }
    const place = () => {
      if (!anchorRef.current) return
      const r = anchorRef.current.getBoundingClientRect()
      const left = Math.max(12, Math.min(r.right - widthHint, window.innerWidth - widthHint - 12))
      const below = window.innerHeight - r.bottom
      if (below < 280 && r.top > below) {
        setBox({ position: 'fixed', zIndex: 1000, left, bottom: window.innerHeight - r.top + 6 })
      } else {
        setBox({ position: 'fixed', zIndex: 1000, left, top: r.bottom + 6 })
      }
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, anchorRef, widthHint])
  return box
}

// COPIED from DateRangeMonthPicker in the CollabCRM Payroll bundle.
function MonthPickerPopover({ startMonth, endMonth, onApply, onCancel }) {
  const [start, setStart] = useState(startMonth || '2026-04')
  const [end, setEnd] = useState(endMonth || '2027-03')
  const [leftYear, setLeftYear] = useState(2026)

  function pick(ym) {
    if (!start || (start && end)) {
      setStart(ym)
      setEnd(null)
      return
    }
    if (ym >= start) setEnd(ym)
    else { setStart(ym); setEnd(null) }
  }

  function cellCls(ym, disabled) {
    const isStart = ym === start
    const isEnd = ym === end
    const active = start && end && ym >= start && ym <= end
    const base = '2xl:p-2 2xl-to-xl:p-1.5 p-1.5 2xl:text-sm 2xl-to-xl:text-xs text-xs'
    if (disabled) return `${base} text-gray-300 cursor-not-allowed`
    if (isStart) return `${base} bg-indigo-600 text-white rounded-l-md`
    if (isEnd) return `${base} bg-indigo-600 text-white rounded-r-md`
    if (active) return `${base} bg-gray-50 text-gray-600`
    return `${base} hover:bg-gray-100 text-gray-700`
  }

  const renderYear = (year) => (
    <div className="grid grid-cols-4 gap-2">
      {SHORT_MONTHS.map((mName, idx) => {
        const ym = toYm(year, idx)
        const disabled = !inFyWindow(year, idx)
        return (
          <button
            key={ym}
            type="button"
            disabled={disabled}
            onClick={() => !disabled && pick(ym)}
            className={cellCls(ym, disabled)}
          >
            {mName}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="bg-white rounded-md w-[600px] border border-gray-200 shadow-lg">
      <div className="flex justify-between relative">
        <div className="w-1/2 2xl:p-5 2xl-to-xl:p-3 p-3">
          <div className="flex justify-between items-center mb-2">
            <button type="button" onClick={() => setLeftYear(y => y - 1)} className="icon-chevron-left text-xl p-1 cursor-pointer text-gray-600" aria-label="Previous year" />
            <span className="font-semibold mr-4 text-sm text-gray-900">{leftYear}</span>
          </div>
          {renderYear(leftYear)}
        </div>
        <div className="w-px bg-gray-300 h-full absolute left-1/2 transform -translate-x-1/2" />
        <div className="w-1/2 2xl:p-5 2xl-to-xl:p-3 p-3">
          <div className="flex justify-between items-center mb-2">
            <span className="font-semibold ml-4 text-sm text-gray-900">{leftYear + 1}</span>
            <button type="button" onClick={() => setLeftYear(y => y + 1)} className="icon-chevron-right text-xl p-1 cursor-pointer text-gray-600" aria-label="Next year" />
          </div>
          {renderYear(leftYear + 1)}
        </div>
      </div>
      <div className="border-t border-gray-200" />
      <div className="flex justify-between items-center 2xl:p-4 2xl-to-xl:p-3 p-3">
        <div className="flex space-x-2 items-center">
          {start && <div className="2xl:text-sm 2xl-to-xl:text-xs text-xs px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700">{formatYmShort(start)}</div>}
          {start && end && <div className="border-t border-gray-500 text-xs w-2" />}
          {end && <div className="2xl:text-sm 2xl-to-xl:text-xs text-xs px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700">{formatYmShort(end)}</div>}
          {!end && <span className="text-xs text-gray-500">Pick end month</span>}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="white" onClick={onCancel}>Cancel</Button>
          <Button disabled={!start || !end} onClick={() => start && end && onApply({ startMonth: start, endMonth: end })}>Apply</Button>
        </div>
      </div>
    </div>
  )
}

// COPIED from insights.html and DateRangeFilter in the CollabCRM Payroll bundle.
export default function DateRangeFilter({
  mode = 'month',
  variant = 'default',
  value,
  onChange,
  ariaLabel = 'Filter date range',
}) {
  const [open, setOpen] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const rootRef = useRef(null)
  const btnRef = useRef(null)
  const popoverWidth = customOpen && mode === 'month' ? 600 : 360
  const boxStyle = useFloatingBox(btnRef, open, popoverWidth)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false)
        setCustomOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  const presets = variant === 'projection' ? PROJECTION_PRESETS : FY_MONTH_PRESETS
  const displayLabel = mode === 'year'
    ? (YEAR_PRESETS.find(y => y.value === Number(value?.year))?.label || 'FY 2026-27')
    : formatMonthRangeLabel(value)

  const currentYearLabel = YEAR_PRESETS.find(y => y.value === Number(value?.year))?.label || 'FY 2026-27'

  return (
    <div className="flex items-center gap-2 [&>div>button]:!border-gray-300 [&>div>button]:!shadow-none" ref={rootRef}>
      <span className="text-xs font-medium text-gray-700 whitespace-nowrap">{displayLabel}</span>
      <div className="relative">
        <button
          ref={btnRef}
          type="button"
          title="Filter"
          aria-label={ariaLabel}
          onClick={() => { setOpen(o => !o); setCustomOpen(false) }}
          className="bg-white flex justify-center items-center h-8 w-8 border border-gray-300 rounded-md disabled:opacity-50"
        >
          <span className="icon-filter-funnel text-base text-gray-700" />
        </button>

        {open && boxStyle && (
          <div style={boxStyle} className={customOpen && mode === 'month'
            ? ''
            : 'p-3 space-y-3 bg-white border border-gray-200 shadow-lg rounded-md min-w-[360px]'}>
            {mode === 'month' && customOpen ? (
              <MonthPickerPopover
                startMonth={value?.startMonth}
                endMonth={value?.endMonth}
                onCancel={() => setCustomOpen(false)}
                onApply={(range) => {
                  onChange(range)
                  setCustomOpen(false)
                  setOpen(false)
                }}
              />
            ) : mode === 'year' ? (
              <>
                <p className="font-semibold text-sm text-gray-700">Date Range</p>
                <div className="grid gap-2 grid-cols-2">
                  {YEAR_PRESETS.map(p => {
                    const active = Number(value?.year) === p.value
                    return (
                      <Button
                        key={p.value}
                        variant={active ? 'primary' : 'white'}
                        onClick={() => { onChange({ year: p.value }); setOpen(false) }}
                      >
                        {p.label}
                      </Button>
                    )
                  })}
                </div>
                <div className="col-span-full space-y-2 pt-2 border-t border-gray-200">
                  <p className="2xl:text-xs text-xs text-gray-500 tracking-wide">Custom Year</p>
                  <Select
                    value={currentYearLabel}
                    options={YEAR_PRESETS.map(y => y.label)}
                    onChange={(lbl) => {
                      const found = YEAR_PRESETS.find(y => y.label === lbl)
                      if (found) { onChange({ year: found.value }); setOpen(false) }
                    }}
                    controlCls="css-1d2ikgd-control"
                    width="100%"
                    id={90}
                  />
                </div>
              </>
            ) : (
              <>
                <p className="font-semibold text-sm text-gray-700">Date Range</p>
                <div className={presets.length % 3 !== 0 ? 'grid gap-2 grid-cols-2' : 'grid gap-2 grid-cols-3'}>
                  {presets.map(p => {
                    const active = value?.startMonth === p.startMonth && value?.endMonth === p.endMonth
                    return (
                      <Button
                        key={p.value}
                        variant={active ? 'primary' : 'white'}
                        onClick={() => { onChange({ startMonth: p.startMonth, endMonth: p.endMonth }); setOpen(false) }}
                      >
                        {p.label}
                      </Button>
                    )
                  })}
                </div>
                {variant !== 'projection' && (
                  <div className="relative col-span-full pt-1">
                    <button
                      type="button"
                      onClick={() => setCustomOpen(true)}
                      className="w-full flex items-center px-3 2xl:py-2 2xl:h-9 2xl-to-xl:h-8 h-8 2xl-to-xl:py-1 py-1 rounded-md border border-gray-300 bg-white hover:bg-gray-50"
                    >
                      <span className="icon-calendar flex items-center justify-center 2xl:text-xl 2xl-to-xl:text-lg text-lg text-gray-600 mr-3" />
                      <span className="flex items-center text-gray-600 font-normal 2xl:text-sm 2xl-to-xl:text-xs text-xs">
                        Custom Month ({formatMonthRangeLabel(value)})
                      </span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
