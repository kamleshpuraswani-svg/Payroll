// DIVERGES: PROTOTYPE ONLY
// Synthetic payroll ledger. All current snapshots are taken after the 30 March pay run.
export const COMPANY = 'Larkspur Systems India Pvt. Ltd.'
export const BUSINESS_UNITS = [
  { id: 'product', name: 'Product Engineering' },
  { id: 'cloud', name: 'Cloud Services' },
  { id: 'managed', name: 'Managed Services' },
]
export const YEARS = [2026, 2025].map(id => ({ id, label: `FY ${id}-${String(id + 1).slice(-2)}` }))
const lastMonth = 11
const dayMs = 86400000
const today = Date.UTC(2027, 2, 31)
const dates = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
const monthDate = (offset, day = 1) => Date.UTC(2026, 3 + offset, day)
const label = offset => dates.format(monthDate(offset))
const range = (start, end) => Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => start + i)
export const MONTHS = range(0, lastMonth).map(i => ({
  id: new Date(monthDate(i)).toISOString().slice(0, 7),
  label: label(i),
}))
const offsetOf = (date, fallback) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(date || '')) return fallback
  const [year, month] = date.split('-').map(Number)
  return (year - 2026) * 12 + month - 4
}

export function formatValue(value, format = 'count', compact = false) {
  if (value === null || value === undefined) return '—'
  if (format === 'text') return String(value)
  if (format === 'money') {
    const amount = Math.abs(value)
    const sign = value < 0 ? '−' : ''
    if (compact && amount >= 10000000) return sign + '₹' + number.format(amount / 10000000) + ' Cr'
    if (compact && amount >= 100000) return sign + '₹' + number.format(amount / 100000) + ' L'
    if (compact && amount >= 1000) return sign + '₹' + number.format(amount / 1000) + 'K'
    return sign + '₹' + number.format(amount)
  }
  return number.format(value) + (format === 'percent' ? '%' : '')
}

const departments = ['Engineering', 'Quality Assurance', 'Delivery', 'Business Analysis', 'Operations']
const firstNames = ['Aven','Bren','Calen','Della','Elwin','Fenna','Garet','Hesta','Iven','Jessa','Kellan','Lissa','Merrin','Nella','Orlen','Pella']
const surnames = ['Ashmere','Bellwick','Crestwell','Darncombe','Evedale','Fenlake','Glenmere','Harrowell','Ivervale','Juncombe','Kestmere','Larkwell','Marrowden','Norwick','Orrowell','Pinecross','Quillmere','Rookden','Sylvenby']
// Reproducible samples: rerendering or changing a filter never changes the underlying record.
function sample(id, salt, limit) {
  let hash = Math.imul(id + 103, 2654435761) ^ Math.imul(salt + 317, 2246822519)
  hash = Math.imul(hash ^ (hash >>> 16), 2246822519)
  return ((hash ^ (hash >>> 13)) >>> 0) % limit
}
const employees = Array.from({ length: 280 }, (_, id) => {
  const unitBucket = sample(id, 4, 100)
  const unit = BUSINESS_UNITS[unitBucket < 49 ? 0 : unitBucket < 79 ? 1 : 2].id
  const join = id >= 273 ? 12 + id % 2 : id < 209 ? -32 + sample(id, 7, 18) : -8 + sample(id, 7, 20)
  const exit = id < 18 ? -6 + id : id < 20 ? 12 : Infinity
  const exitDate = Number.isFinite(exit) ? monthDate(exit, 1 + sample(id, 8, 26)) : Infinity
  const assigned = id < 256 || id >= 273
  const levels = [228000, 420000, 720000, 1020000, 1440000, 1860000, 2700000, 4380000]
  const base = levels[sample(id, 11, levels.length)] + sample(id, 17, 42) * 1200
  const versions = []
  if (assigned) {
    versions.push({ month: join, annual: base })
    for (let m = Math.max(-11, join + 3); m <= 13; m++) {
      if (m >= exit || sample(id, m + 50, 20) !== 0) continue
      const factor = sample(id, m + 76, 13) === 0 ? 0.96 : 1.04 + sample(id, m + 77, 8) / 100
      const annual = Math.round(versions.at(-1).annual * factor / 1200) * 1200
      versions.push({ month: m, annual })
    }
  }
  const mode = sample(id, 80, 30)
  return {
    id, name: firstNames[id % firstNames.length] + ' ' + surnames[Math.floor(id / firstNames.length)],
    unit, join, exit, exitDate, assigned, versions,
    department: departments[sample(id, 9, departments.length)],
    payMode: mode === 0 ? '' : mode <= 2 ? 'Cheque' : 'Online Transfer',
    hasAccount: sample(id, 81, 39) !== 0, hasIfsc: sample(id, 82, 47) !== 0,
    appraisal: sample(id, 83, 12), oldRegime: sample(id, 84, 100) < 22,
    gender: sample(id, 86, 100) < 38 ? 'Female' : 'Male',
    proof: sample(id, 85, 100), pf: id % 11 !== 0, nps: id % 8 === 0, lwf: id % 3 === 1,
  }
})
const employed = (e, m) => e.join <= m && e.exit > m
const current = employees.filter(e => employed(e, lastMonth))
const salary = (e, m) => e.versions.filter(v => v.month <= m).at(-1)?.annual || 0
const sum = (rows, pick) => rows.reduce((total, r) => total + pick(r), 0)
const unique = (rows, pick) => new Set(rows.map(pick)).size
const componentNames = ['PF', 'NPS', 'ESI', 'PT', 'TDS', 'LWF']
const fiscalMonths = range(-12, lastMonth)
const kinds = ['Approved', 'Pending', 'Settled']

const claims = fiscalMonths.flatMap(m => employees.flatMap(e => {
  if (!employed(e, m) || sample(e.id, m + 120, 8) !== 0) return []
  const age = lastMonth - m
  const roll = sample(e.id, m + 121, 100)
  const status = roll < (age === 0 ? 43 : age === 1 ? 19 : 4) ? 'Pending' : roll < (age < 3 ? 65 : 12) ? 'Approved' : 'Settled'
  return [{ employee: e, month: m, created: monthDate(m, 1 + sample(e.id, m + 122, 28)), status, amount: 375 + 25 * sample(e.id, m + 123, 429) }]
}))

const loans = employees.flatMap(e => {
  if (e.id % 4 !== 1 || !e.assigned || e.exit <= lastMonth || e.join > lastMonth) return []
  const opened = Math.max(e.join, -11 + sample(e.id, 151, 23))
  const term = 6 + sample(e.id, 152, 13)
  const emi = 1750 + 250 * sample(e.id, 153, 39)
  const schedule = range(opened + 1, opened + term).map(m => {
    const due = monthDate(m, 5 + sample(e.id, 155, 20))
    const missed = sample(e.id, m + 156, 9) === 0
    return { month: m, due, amount: emi, status: due >= today || (missed && m % 2 === 0) ? 'Pending' : missed ? 'Overdue' : 'Paid' }
  })
  return [{ employee: e, opened, principal: term * emi, schedule, kind: e.id % 3 === 0 ? 'Salary Advances' : 'Active Loans' }]
})
const pendingLoans = employees.filter(e => e.assigned && e.exit > lastMonth && e.join <= lastMonth && e.id % 19 === 0)
  .map(e => ({ employee: e, month: Math.max(e.join, 3 + sample(e.id, 169, 9)), amount: 10000 + 2500 * sample(e.id, 170, 24) }))
const loanDeductions = new Map()
for (const loan of loans) for (const payment of loan.schedule) {
  if (payment.status === 'Paid') loanDeductions.set(loan.employee.id + '/' + payment.month, payment.amount)
}

// Regular salary registers and paid F&F runs share the same rupee-level calculation.
function register(e, m, final = false, projected = false) {
  const ctc = salary(e, final ? e.exit : m)
  const monthly = Math.round(ctc / 12)
  const weight = final ? (new Date(e.exitDate).getUTCDate() + 6) / 30 : 1
  const lopDays = final || projected || sample(e.id, 199 + m, 18) ? 0 : (1 + sample(e.id, 200 + m, 7)) / 2
  const lop = Math.round(monthly * lopDays / 30)
  const variable = final ? Math.round(monthly * 0.22) : !projected && sample(e.id, m + 201, m % 3 === 2 ? 5 : 22) === 0 ? 3500 + sample(e.id, 202 + m, 22) * 1100 : 0
  const pf = e.pf ? Math.min(1800, Math.round(monthly * 0.05)) : 0
  const nps = e.nps ? Math.round(monthly * 0.018) : 0
  const esi = monthly <= 21000
  const employer = [pf, nps, esi ? Math.round(monthly * 0.0325) : 0, 0, 0, e.lwf && m % 6 === 2 ? 40 : 0]
    .map(n => Math.round(n * weight))
  const employerTotal = sum(employer, n => n)
  const gross = Math.round(monthly * weight) - employerTotal - lop + variable
  const tds = Math.round(gross * (ctc > 2400000 ? 0.21 : ctc > 1550000 ? 0.105 : ctc > 1250000 ? 0.055 : 0))
  const employee = [Math.round(pf * weight), Math.round(nps * weight), esi ? Math.round(gross * 0.0075) : 0, gross >= 20000 ? 200 : 0, tds, e.lwf && m % 6 === 2 ? 20 : 0]
  const deductions = sum(employee, n => n) + (final || projected ? 0 : loanDeductions.get(e.id + '/' + m) || 0)
  const hold = !final && !projected && e.exit > lastMonth && m >= 6 && sample(e.id, m + 217, m < 10 ? 94 : 47) === 0
  return { e, month: m, final, gross, variable, employer, employee, employerTotal, deductions, tds, net: gross - deductions, cost: gross + employerTotal, lopDays, lop, hold }
}
const registers = fiscalMonths.flatMap(m => employees.flatMap(e => {
  if (!e.assigned) return []
  if (employed(e, m)) return [register(e, m)]
  if (Number.isFinite(e.exit) && e.id % 3 !== 2 && e.exit + e.id % 2 === m) return [register(e, m, true)]
  return []
}))

// Labels and metric tooltips from Dashboard (pay_dashboard_full.html / dashboard_tooltips.json).
const tips = {
  'Total Payroll Cost': 'Total cost to the company for the selected period which includes gross salary + employer statutory contributions + bonus/incentives.',
  'Net Payable': 'Total of net take home amount payable to employees after all deductions.',
  'Eligible Employees': 'Unique active employees (including new joiners and employees on hold) whose payroll was processed in the selected period excluding relieved employees.',
  'Statutory Liability': 'Total amount payable to government authorities for employee deductions and employer contributions towards PF, ESI, PT, TDS and LWF.',
  'Total Statutory Compliance': 'Total of employee deductions and employer contributions across all the statutory components.',
  'Total Outstanding': 'Total amount still to be recovered from employees across all active loans and salary advances.',
  'Upcoming Payroll Deduction': 'Loan and advance EMIs that will be recovered from employee salaries in the next payroll.',
}
const item = (label, value, format = 'count', detail) => ({ label, value, format, detail, tip: tips[label] })
const series = (key, label, format = 'count') => ({ key, label, format })
const chart = (rows, series, metrics = []) => ({ rows, series, metrics })
const kpis = metrics => chart([], [], metrics)
const amount = (rows, prop) => sum(rows, r => r[prop])
const countSeries = series('count', 'Employees')
const detail = (rows, props) => props.map(([name, key]) => item(name, amount(rows, key), 'money'))
const ageInDays = date => Math.floor((today - date) / dayMs)
function grouped(labels, data, groupOf, summarise) {
  return labels.map((label, i) => ({ label, ...summarise(data.filter(r => groupOf(r) === i), i) }))
}

export function getWidgetData(id, options = {}) {
  const { unitIds = [], startMonth, endMonth, year = 2026 } = options
  const selection = unitIds.length ? unitIds : BUSINESS_UNITS.map(u => u.id)
  const selected = e => selection.includes(e.unit)
  const start = offsetOf(startMonth, 0)
  const end = offsetOf(endMonth, lastMonth)
  const months = range(start, end)
  const people = current.filter(selected)
  const onPayroll = people.filter(e => e.assigned)
  const history = registers.filter(r => selected(r.e))
  const period = history.filter(r => r.month >= start && r.month <= end)
  const monthly = (compute, window = months) => window.map(m => ({
    label: label(m), ...compute(history.filter(r => r.month === m), m),
  }))
  const byMetric = (labels, values) => kpis(labels.map((name, i) => item(name, values[i])))
  const yearOffset = Number(year) === 2025 ? -12 : 0

  switch (Number(id)) {
    case 1: {
      const eligible = period.filter(r => !r.final && r.e.exit > end)
      const joined = unique(eligible.filter(r => r.e.join >= start), r => r.e.id)
      const held = unique(eligible.filter(r => r.hold), r => r.e.id)
      const liability = sum(period, r => sum([0, 2, 3, 4, 5], i => r.employee[i] + r.employer[i]))
      return kpis([item('Total Payroll Cost', amount(period, 'cost'), 'money'), item('Net Payable', amount(period, 'net'), 'money'),
        item('Eligible Employees', unique(eligible, r => r.e.id), 'count', `(Joined: ${joined} | On Hold: ${held})`), item('Statutory Liability', liability, 'money')])
    }
    case 2:
      return chart(grouped(['New Regime', 'Old Regime'], onPayroll, e => Number(e.oldRegime), a => ({ count: a.length })), [countSeries])
    case 3:
      return chart(grouped(['Approved', 'Pending', 'Not Submitted'], onPayroll, e => e.proof < 72 ? 0 : e.proof < 91 ? 1 : 2, a => ({ count: a.length })), [countSeries])
    case 4: {
      const unit = selection[0]
      const entries = history.filter(r => r.month === lastMonth && r.e.unit === unit)
      return byMetric(['Processed', 'On Hold', 'F&F Settlement'], [entries.filter(r => !r.hold && !r.final).length, entries.filter(r => r.hold).length, entries.filter(r => r.final).length])
    }
    case 5:
      return chart(monthly(a => ({ net: amount(a, 'net'), deductions: amount(a, 'deductions'), employer: amount(a, 'employerTotal'),
        detail: detail(a, [['Gross Salary', 'gross'], ['Total Payroll Cost', 'cost']]) }), range(0, lastMonth)),
      [series('net', 'Net Pay', 'money'), series('deductions', 'Employee Deductions', 'money'), series('employer', 'Employer Contributions', 'money')])
    case 6:
      return chart(monthly(a => ({ variable: amount(a, 'variable') })), [series('variable', 'Variable Pay', 'money')])
    case 7: {
      const growth = (a, b) => b ? Math.round((a - b) * 10000 / b) / 100 : null
      return chart(monthly((a, m) => {
        const prev = history.filter(r => r.month === m - 1)
        return { cost: growth(amount(a, 'cost'), amount(prev, 'cost')), headcount: growth(a.filter(r => !r.final).length, prev.filter(r => !r.final).length) }
      }), [series('cost', 'Payroll Growth', 'percent'), series('headcount', 'Headcount Growth', 'percent')])
    }
    case 8: {
      const limits = [500000, 1000000, 1500000, 2500000, 4000000, Infinity]
      const latest = new Map(period.filter(r => !r.final && r.e.exit > end).map(r => [r.e.id, r]))
      return chart(grouped(['<= 5L', '>5 to <=10L', '>10 to <=15L', '>15 to <=25L', '>25 to <=40L', '>40L'], [...latest.values()],
        r => limits.findIndex(n => salary(r.e, r.month) <= n), a => ({ count: a.length })), [countSeries])
    }
    case 9:
      return chart(grouped(departments, period, r => departments.indexOf(r.e.department), a => ({
        headcount: unique(a.filter(r => !r.final && r.e.exit > end), r => r.e.id), cost: amount(a, 'cost'),
      })), [series('headcount', 'Headcount'), series('cost', 'Total Cost', 'money')])
    case 10: {
      const n = Math.min(12, Math.max(1, months.length))
      const rows = monthly(a => ({ actual: amount(a, 'cost'), projection: null }), range(11 - n, 10))
      for (const m of range(11, 13)) {
        const forecast = employees.filter(e => selected(e) && employed(e, m) && salary(e, m) > 0)
        rows.push({ label: label(m), actual: null, projection: sum(forecast, e => register(e, m, false, true).cost) })
      }
      return chart(rows, [series('actual', 'Actual', 'money'), series('projection', 'Projection', 'money')])
    }
    case 11: {
      const rows = componentNames.map((label, i) => ({ label, employee: sum(period, r => r.employee[i]), employer: sum(period, r => r.employer[i]) }))
      const employee = amount(rows, 'employee'), employer = amount(rows, 'employer')
      return chart(rows, [series('employer', 'Employer Contribution', 'money'), series('employee', 'Employee Contribution', 'money')],
        [item('Total Statutory Compliance', employer + employee, 'money'), item('Employer Contribution', employer, 'money'), item('Employee Contribution', employee, 'money')])
    }
    case 12: {
      const rows = monthly(a => {
        const taxed = a.filter(r => r.tds > 0)
        return { tds: amount(a, 'tds'), detail: [item('Total TDS', amount(a, 'tds'), 'money'), item('Employees', unique(taxed, r => r.e.id)), item('Total Taxable Salary', amount(taxed, 'gross'), 'money')] }
      })
      const total = amount(rows, 'tds')
      const high = [...rows].sort((a, b) => b.tds - a.tds)[0]
      return chart(rows, [series('tds', 'Total TDS', 'money')], [item('Average Monthly TDS', Math.round(total / (months.length || 1)), 'money'), item('Total TDS', total, 'money'), item('Highest TDS Month', high?.label, 'text', high ? formatValue(high.tds, 'money') : '')])
    }
    case 13: {
      const rows = months.map(m => {
        const a = claims.filter(c => selected(c.employee) && c.month === m)
        return { label: label(m), ...Object.fromEntries(kinds.map(k => [k, amount(a.filter(c => c.status === k), 'amount')])), total: amount(a, 'amount') }
      })
      const sorted = [...rows].sort((a, b) => a.total - b.total)
      const extreme = (name, r) => item(name, r?.label, 'text', r ? formatValue(r.total, 'money') : '')
      return chart(rows, kinds.map(k => series(k, k, 'money')), [extreme('Most Expensive Month', sorted.at(-1)), extreme('Least Expensive Month', sorted[0])])
    }
    case 14: {
      const book = loans.filter(l => selected(l.employee) && l.opened <= end)
      const outstanding = l => l.principal - amount(l.schedule.filter(p => p.month <= end && p.status === 'Paid'), 'amount')
      const open = book.filter(l => outstanding(l) > 0)
      const rows = months.map(m => ({ label: label(m), disbursed: amount(book.filter(l => l.opened === m), 'principal'), recovered: sum(book, l => amount(l.schedule.filter(p => p.month === m && p.status === 'Paid'), 'amount')) }))
      const balance = (name, a) => item(name, sum(a, outstanding), 'money', `${unique(a, l => l.employee.id)} employees`)
      const waiting = pendingLoans.filter(l => selected(l.employee) && l.month >= start && l.month <= end)
      return chart(rows, [series('recovered', 'Recovered', 'money'), series('disbursed', 'Disbursed', 'money')],
        [balance('Total Outstanding', open), balance('Active Loans', open.filter(l => l.kind === 'Active Loans')), balance('Salary Advances', open.filter(l => l.kind === 'Salary Advances')),
          item('Upcoming Payroll Deduction', sum(open, l => amount(l.schedule.filter(p => p.month === end + 1), 'amount')), 'money', label(end + 1)),
          item('Total Disbursed', amount(rows, 'disbursed'), 'money'), item('Total Recovered', amount(rows, 'recovered'), 'money'), item('Pending Approval', amount(waiting, 'amount'), 'money', `${waiting.length} requests`)])
    }
    case 15: {
      const total = onPayroll.length
      const schemes = [
        ['PF', e => e.pf],
        ['ESI', e => salary(e, lastMonth) / 12 <= 21000],
        ['LWF', e => e.lwf],
        ['NPS', e => e.nps],
        ['Gratuity', () => true],
      ]
      const rows = schemes.map(([label, test]) => {
        const count = onPayroll.filter(test).length
        return {
          label,
          count,
          total,
          pct: total ? Math.round((count / total) * 1000) / 10 : 0,
        }
      })
      return chart(rows, [series('count', 'Covered Employees')], [item('Active on Payroll', total)])
    }
    case 17: {
      const annual = [...new Set(history.filter(r => r.month >= yearOffset && r.month < yearOffset + 12).map(r => r.e))]
      const counts = [0, 0, 0, 0]
      for (const e of annual) {
        const rank = sample(e.id, 300 + yearOffset, 100)
        const stage = yearOffset < 0 ? (rank < 4 ? 0 : rank < 96 ? 1 : rank < 99 ? 2 : 3) : (rank < 32 ? 0 : rank < 99 ? 2 : 3)
        counts[stage]++
      }
      const labels = ['Ready to Publish', 'Published', 'Pending', 'Failed']
      return chart(labels.map((label, i) => ({ label, count: counts[i] })), [countSeries], [item('Total Employees', annual.length)])
    }
    case 18:
      return chart(monthly(a => ({ days: amount(a, 'lopDays') })), [series('days', 'LOP Days', 'days')])
    case 19: {
      const keys = ['pt', 'esi', 'pf', 'tds']
      const unit = BUSINESS_UNITS.findIndex(u => u.id === selection[0])
      const rows = range(yearOffset, yearOffset + 11).map(m => ({ label: label(m), ...Object.fromEntries(keys.map((k, i) =>
        [k, m >= 10 && sample(i + 5 * unit, m + 304, m === 11 ? 2 : 4) === 0 ? 'Pending' : 'Generated'])) }))
      return { ...chart(rows, []), columns: ['Payroll Month', 'Professional Tax', 'ESI', 'Provident Fund', 'TDS'].map((label, i) => ({ label, key: ['label', ...keys][i] })) }
    }
    case 20:
      return chart(grouped(['This month', 'Last month', 'Two or more months ago'], history.filter(r => r.hold), r => Math.min(2, lastMonth - r.month),
        a => ({ amount: amount(a, 'net'), count: unique(a, r => r.e.id) })), [series('amount', 'Hold Amount (₹)', 'money'), countSeries])
    case 21:
      return chart(grouped(['0–7 days', '8–30 days', '31 or more days'], claims.filter(c => selected(c.employee) && c.status === 'Pending'),
        c => ageInDays(c.created) <= 7 ? 0 : ageInDays(c.created) <= 30 ? 1 : 2, a => ({ count: a.length, amount: amount(a, 'amount') })),
      [series('count', 'Claims'), series('amount', 'Claim Amount (₹)', 'money')])
    case 22:
      return chart(BUSINESS_UNITS.filter(u => selection.includes(u.id)).map(u => ({ label: u.name, count: onPayroll.filter(e => e.unit === u.id && (!e.payMode || (e.payMode === 'Online Transfer' && (!e.hasAccount || !e.hasIfsc)))).length })), [countSeries])
    case 23:
      return chart(monthly(a => ({ net: amount(a.filter(r => r.final), 'net') })), [series('net', 'Net Payout (₹)', 'money')])
    case 24: {
      const changes = employees.filter(selected).flatMap(e => e.versions.slice(1).map((v, i) => ({ month: v.month, delta: v.annual - e.versions[i].annual })))
      return chart(months.map(m => {
        const a = changes.filter(v => v.month === m)
        const increase = sum(a, v => Math.max(0, v.delta)), decrease = sum(a, v => Math.max(0, -v.delta))
        return { label: label(m), increase, decrease, net: increase - decrease }
      }), [series('increase', 'Total Increase', 'money'), series('decrease', 'Total Decrease', 'money'), series('net', 'Net Change', 'money')])
    }
    case 25:
      return chart(monthly(a => {
        const regular = a.filter(r => !r.final)
        const n = unique(regular, r => r.e.id)
        const cost = amount(regular, 'cost')
        return { average: n ? Math.round(cost / n) : null, detail: [item('Total Payroll Cost', cost, 'money'), item('Employees', n)] }
      }), [series('average', 'Cost per Employee', 'money')])
    case 26:
      return chart(range(lastMonth, lastMonth + 2).map(m => ({ label: label(m), count: onPayroll.filter(e => e.appraisal === new Date(monthDate(m)).getUTCMonth()).length })), [countSeries])
    case 27: {
      const paid = new Set(history.filter(r => r.final && r.month >= r.e.exit).map(r => r.e.id))
      const awaiting = employees.filter(e => selected(e) && e.exitDate <= today && salary(e, e.exit) && !paid.has(e.id))
      return chart(grouped(['0–30 days', '31–60 days', '61 or more days'], awaiting, e => ageInDays(e.exitDate) <= 30 ? 0 : ageInDays(e.exitDate) <= 60 ? 1 : 2, a => ({ count: a.length })), [countSeries])
    }
    case 28: {
      const unpaid = loans.filter(l => selected(l.employee)).flatMap(l => l.schedule.filter(p => p.due < today && ['Overdue', 'Pending'].includes(p.status)).map(p => ({ ...p, employee: l.employee.id })))
      return chart(grouped(['1–30 days', '31–60 days', '61 or more days'], unpaid, p => ageInDays(p.due) <= 30 ? 0 : ageInDays(p.due) <= 60 ? 1 : 2,
        a => ({ installments: a.length, employees: unique(a, p => p.employee) })), [series('installments', 'Installments'), series('employees', 'Employees')])
    }
    case 29: {
      const paid = new Set(history.filter(r => r.final && r.month >= r.e.exit).map(r => r.e.id))
      const dateFmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
      const unitMap = Object.fromEntries(BUSINESS_UNITS.map(u => [u.id, u.name]))
      const rows = employees
        .filter(e => selected(e) && e.exitDate <= today && salary(e, e.exit) && !paid.has(e.id))
        .map(e => ({
          empId: `EMP${String(e.id + 101).padStart(3, '0')}`,
          name: e.name,
          bu: unitMap[e.unit] || e.unit,
          lwd: dateFmt.format(e.exitDate),
          days: ageInDays(e.exitDate),
        }))
        .sort((a, b) => b.days - a.days)
      return {
        rows,
        series: [],
        metrics: [
          item('Pending', rows.length),
          item('Pending > 15 Days', rows.filter(r => r.days > 15).length),
        ],
      }
    }
    case 30: {
      const gross = amount(period, 'gross')
      const tds = sum(period, r => r.employee[4])
      const pf = sum(period, r => r.employee[0])
      const loanRec = sum(period, r => r.final ? 0 : (loanDeductions.get(r.e.id + '/' + r.month) || 0))
      const pt = sum(period, r => r.employee[3])
      const esi = sum(period, r => r.employee[2])
      const other = sum(period, r => r.employee[1] + r.employee[5])
      const items = [
        { label: 'TDS', value: tds },
        { label: 'Employee PF', value: pf },
        { label: 'Loan Recovery', value: loanRec },
        { label: 'PT', value: pt },
        { label: 'ESI', value: esi },
        { label: 'Other', value: other },
      ]
      let running = gross
      const rows = [{ label: 'Gross', base: 0, value: gross, kind: 'gross' }]
      for (const d of items) {
        running -= d.value
        rows.push({ label: d.label, base: Math.max(0, running), value: d.value, kind: 'deduction' })
      }
      rows.push({ label: 'Net Pay', base: 0, value: Math.max(0, running), kind: 'net' })
      return {
        rows,
        series: [series('value', 'Amount', 'money')],
        metrics: [item('Gross', gross, 'money'), item('Net Pay', Math.max(0, running), 'money')],
      }
    }
    case 31: {
      const gross = amount(period, 'gross')
      const variable = amount(period, 'variable')
      const fixed = Math.max(0, gross - variable)
      const split = [
        { label: 'Basic', value: Math.round(fixed * 0.50), fill: '#4f46e5' },
        { label: 'HRA', value: Math.round(fixed * 0.20), fill: '#0ea5e9' },
        { label: 'Special Allowance', value: Math.round(fixed * 0.18), fill: '#10b981' },
        { label: 'Variable Pay', value: variable, fill: '#f59e0b' },
        { label: 'Statutory Bonus', value: Math.round(fixed * 0.07), fill: '#a855f7' },
        { label: 'Conveyance & Medical', value: Math.max(0, fixed - Math.round(fixed * 0.50) - Math.round(fixed * 0.20) - Math.round(fixed * 0.18) - Math.round(fixed * 0.07)), fill: '#f43f5e' },
      ]
      const total = sum(split, s => s.value) || 1
      const rows = split.map(s => ({ ...s, pct: Math.round((s.value / total) * 1000) / 10 }))
      return { rows, series: [series('value', 'Amount', 'money')], metrics: [item('Total Gross', total, 'money')] }
    }
    case 32: {
      const rows = monthly(a => {
        const pf = sum(a, r => r.employer[0])
        const gratuity = Math.round(sum(a, r => r.gross) * 0.022)
        const nps = sum(a, r => r.employer[1])
        const esi = sum(a, r => r.employer[2])
        const admin = Math.round(pf * 0.08) + sum(a, r => r.employer[5])
        return { pf, gratuity, nps, esi, admin }
      })
      const total = sum(rows, r => r.pf + r.gratuity + r.nps + r.esi + r.admin)
      return chart(rows, [
        series('pf', 'Employer PF', 'money'),
        series('gratuity', 'Gratuity', 'money'),
        series('nps', 'Employer NPS', 'money'),
        series('esi', 'Employer ESI', 'money'),
        series('admin', 'PF Admin & EDLI', 'money'),
      ], [item('Total', total, 'money')])
    }
    case 33: {
      const rows = departments.map(dept => {
        const inDept = onPayroll.filter(e => e.department === dept)
        const males = inDept.filter(e => e.gender === 'Male')
        const females = inDept.filter(e => e.gender === 'Female')
        const male = males.length ? Math.round(sum(males, e => salary(e, lastMonth) / 12) / males.length) : 0
        const female = females.length ? Math.round(sum(females, e => salary(e, lastMonth) / 12) / females.length) : 0
        return { label: dept, male, female, maleCount: males.length, femaleCount: females.length }
      })
      const allMales = onPayroll.filter(e => e.gender === 'Male')
      const allFemales = onPayroll.filter(e => e.gender === 'Female')
      const maleAvg = allMales.length ? Math.round(sum(allMales, e => salary(e, lastMonth) / 12) / allMales.length) : 0
      const femaleAvg = allFemales.length ? Math.round(sum(allFemales, e => salary(e, lastMonth) / 12) / allFemales.length) : 0
      const gapPct = maleAvg ? Math.round(((maleAvg - femaleAvg) / maleAvg) * 1000) / 10 : 0
      return chart(rows, [series('male', 'Male', 'money'), series('female', 'Female', 'money')], [
        item('Male Avg', maleAvg, 'money'),
        item('Female Avg', femaleAvg, 'money'),
        item('Pay Gap', gapPct, 'percent'),
      ])
    }
    case 34: {
      const rows = months.map(m => {
        const joinedList = employees.filter(e => selected(e) && e.assigned && e.join === m)
        const exitedList = employees.filter(e => selected(e) && e.assigned && e.exit === m)
        const added = sum(joinedList, e => register(e, m).cost)
        const removed = sum(exitedList, e => register(e, m - 1).cost)
        return {
          label: label(m),
          joiners: joinedList.length,
          exits: exitedList.length,
          added,
          removed,
          netImpact: added - removed,
        }
      })
      const totalJoiners = sum(rows, r => r.joiners)
      const totalExits = sum(rows, r => r.exits)
      const netImpact = sum(rows, r => r.netImpact)
      return chart(rows, [
        series('joiners', 'Joined'),
        series('exits', 'Exited'),
        series('netImpact', 'Net Cost Impact', 'money'),
      ], [
        item('Joined', totalJoiners),
        item('Exited', totalExits),
        item('Net Cost Impact', netImpact, 'money'),
      ])
    }
    default:
      throw new RangeError('Unknown Payroll widget')
  }
}
