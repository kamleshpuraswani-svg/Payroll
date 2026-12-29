// COPIED from insights.html and pay_dashboard_full.html (Insights page header, sub-heading, Business Unit filter, 12-column dashboard grid, widget cards, and single-BU message).
// Embedded in the payroll app's "Insights" screen: the app supplies the sidebar and header,
// so the original AppShell / Breadcrumb wrapper (and react-router) are not used here.
import { useState, useEffect } from 'react'
import { supabase } from '../../services/supabaseClient.ts'
import InfoTip from '../components/cc/InfoTip.jsx'
import Button from '../components/cc/Button.jsx'
import { PeopleMultiSelect } from '../components/Select.jsx'
import DateRangeFilter from '../components/DateRangeFilter.jsx'
import PayrollChart from '../components/PayrollChart.jsx'
import WidgetLogic from '../components/WidgetLogic.jsx'
import WidgetSelection from '../components/WidgetSelection.jsx'
import { BUSINESS_UNITS, getWidgetData } from '../data/payroll.js'
import { widgets } from '../data/widgetCatalog.js'

const DEFAULT_MONTH_RANGE = { startMonth: '2026-04', endMonth: '2027-03' }
const DEFAULT_YEAR = { year: 2026 }
const INSIGHTS_CONFIG_KEY = 'insights_widget_selection'
const VALID_WIDGET_IDS = new Set(widgets.map(w => w.id))

const FULL_WIDGETS = new Set([5, 14, 18, 19])
const THIRD_WIDGETS = new Set([26, 27])

function cardSpanClass(id) {
  if (FULL_WIDGETS.has(id)) return 'min-w-0 md:col-span-6 xl:col-span-12'
  if (THIRD_WIDGETS.has(id)) return 'min-w-0 md:col-span-2 xl:col-span-4'
  return 'min-w-0 md:col-span-3 xl:col-span-6'
}

export default function PayrollInsights() {
  const [selectedIds, setSelectedIds] = useState(() => widgets.map(w => w.id))
  const [selectedUnitNames, setSelectedUnitNames] = useState([])
  const [globalRange, setGlobalRange] = useState(DEFAULT_MONTH_RANGE)
  const [monthRanges, setMonthRanges] = useState({})
  const [yearFilters, setYearFilters] = useState({})
  const [panelOpen, setPanelOpen] = useState(false)
  const [logicWidget, setLogicWidget] = useState(null)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('operational_config')
      .select('config_value')
      .eq('config_key', INSIGHTS_CONFIG_KEY)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled || error || !data?.config_value) return
        const cfg = data.config_value
        if (Array.isArray(cfg.selectedIds)) {
          const valid = cfg.selectedIds.filter(id => VALID_WIDGET_IDS.has(id))
          if (valid.length > 0 || cfg.selectedIds.length === 0) {
            setSelectedIds(valid)
          }
        }
        if (Array.isArray(cfg.selectedUnitNames)) {
          setSelectedUnitNames(cfg.selectedUnitNames)
        }
        if (cfg.globalRange?.startMonth && cfg.globalRange?.endMonth) {
          setGlobalRange(cfg.globalRange)
        }
      })
    return () => { cancelled = true }
  }, [])

  function persistInsightsConfig(patch) {
    const nextConfig = {
      selectedIds,
      selectedUnitNames,
      globalRange,
      ...patch
    }
    supabase
      .from('operational_config')
      .upsert(
        {
          config_key: INSIGHTS_CONFIG_KEY,
          config_value: nextConfig,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'config_key' }
      )
      .then(({ error }) => {
        if (error) console.error('Error saving Insights preferences:', error)
      })
  }

  const activeUnits = selectedUnitNames.length
    ? BUSINESS_UNITS.filter(u => selectedUnitNames.includes(u.name))
    : BUSINESS_UNITS
  const selectedUnitIds = selectedUnitNames.length ? activeUnits.map(u => u.id) : []

  function handleUnitsChange(names) {
    setSelectedUnitNames(names)
    persistInsightsConfig({ selectedUnitNames: names })
  }

  function handleGlobalRangeChange(range) {
    setGlobalRange(range)
    setMonthRanges({})
    persistInsightsConfig({ globalRange: range })
  }

  const getMonthRange = (id) => monthRanges[id] || globalRange
  const getYearFilter = (id) => yearFilters[id] || DEFAULT_YEAR

  const visibleWidgets = widgets.filter(w => selectedIds.includes(w.id))

  return (
    <>
      <div className="flex flex-col h-screen bg-gray-100">
        <div className="flex items-center justify-between gap-4 bg-white border-b border-gray-200 2xl:px-6 px-4 2xl:h-[60px] 2xl-to-xl:h-[52px] h-[52px] shrink-0">
          <h1 className="flex items-center min-w-0">
            <span className="font-semibold text-gray-900 2xl:text-lg 2xl-to-xl:text-base text-base leading-tight">Insights</span>
          </h1>
          <div className="flex items-center shrink-0 2xl:gap-4 gap-3">
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="outline-none font-semibold rounded-lg disabled:cursor-not-allowed border disabled:opacity-100 focus-visible:border-indigo-300 focus-visible:shadow-outline-purple hover:opacity-90 disabled:bg-indigo-200 px-3.5 border-transparent bg-indigo-600 text-white flex items-center shrink-0 2xl:py-1.5 2xl-to-xl:py-1 py-1 2xl:h-9 2xl-to-xl:h-8 h-8 2xl:text-sm 2xl-to-xl:text-xs text-xs"
            >
              <div className="flex items-center justify-center gap-2">
                Add Widgets
                <span className="icon-plus 2xl:text-lg text-base" />
              </div>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 bg-white border-b border-gray-200 2xl:px-6 px-4 py-1.5 shrink-0">
          <p className="min-w-0 truncate text-gray-500 2xl:text-sm text-xs">
            Your snapshot across every portal. Pick the widgets that matter to you.
          </p>
          <div className="flex items-center gap-3">
            <div className="has-mini-multi-select">
              <PeopleMultiSelect
                values={selectedUnitNames}
                options={BUSINESS_UNITS.map(u => u.name)}
                onChange={handleUnitsChange}
                placeholder="Select Business Unit"
                id={3}
                width={210}
              />
            </div>
            <DateRangeFilter
              mode="month"
              value={globalRange}
              onChange={handleGlobalRangeChange}
              ariaLabel="Global date filter"
            />
            <div className="flex">
              <InfoTip
                text="Applies selected business units and months across matching widgets. Fixed cards keep their own period."
                className="icon-info-circle 2xl:text-lg text-base text-gray-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto 2xl:p-4 p-3">
          {visibleWidgets.length === 0 ? (
            <div className="h-full bg-white rounded-lg border border-gray-200 flex flex-col items-center justify-center p-8 text-center">
              <div className="p-6 rounded-full bg-gray-100 mb-4">
                <span className="icon-bar-chart-square-01 text-3xl text-gray-500" />
              </div>
              <p className="text-sm font-semibold text-gray-900 mb-1">No widgets selected</p>
              <p className="text-xs text-gray-600 mb-4">Choose Payroll widgets to display on your board.</p>
              <Button onClick={() => setPanelOpen(true)}>Add Widgets</Button>
            </div>
          ) : (
            <div className="grid-flow-row-dense grid grid-cols-1 md:grid-cols-6 xl:grid-cols-12 2xl:gap-4 gap-3">
              {visibleWidgets.map(w => {
                const singleBuBlocked = Boolean(w.bu) && selectedUnitIds.length !== 1
                const monthRange = getMonthRange(w.id)
                const yearFilter = getYearFilter(w.id)
                const data = singleBuBlocked
                  ? null
                  : getWidgetData(w.id, {
                      unitIds: selectedUnitIds,
                      startMonth: monthRange.startMonth,
                      endMonth: monthRange.endMonth,
                      year: yearFilter.year,
                    })

                return (
                  <div
                    key={w.id}
                    data-widget-card={w.id}
                    className={cardSpanClass(w.id)}
                  >
                    <div className="bg-white rounded-lg border border-gray-200 h-full flex flex-col">
                      <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1.5 2xl:px-4 px-3 2xl:py-3 py-2.5 border-b">
                        <div className="flex items-center gap-2 min-w-0 max-w-full">
                          <div className="font-semibold text-gray-900 2xl:text-base text-sm min-w-0 max-w-full">
                            <span className="flex items-center gap-1.5 min-w-0">
                              <span
                                aria-hidden="true"
                                className="flex shrink-0 items-center justify-center 2xl:size-6 size-5 -ml-1.5 rounded-md text-gray-300"
                              >
                                <i className="icon-dots-vertical 2xl:text-base text-sm" />
                                <i className="icon-dots-vertical 2xl:text-base text-sm 2xl:-ml-2.5 -ml-2" />
                              </span>
                              <span className="truncate" title={w.title}>{w.title}</span>
                              {w.id === 5 && (
                                <span className="rounded-2xl border flex w-max font-medium items-center border-indigo-200 bg-indigo-50 text-indigo-700 py-0.5 px-2 text-xs shrink-0">
                                  12 Months
                                </span>
                              )}
                              <InfoTip
                                text={w.tooltip}
                                className="text-base icon-info-circle cursor-pointer text-gray-500 shrink-0"
                              />
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 ml-auto shrink-0">
                          {w.date === 'Month Range Picker' && (
                            <DateRangeFilter
                              mode="month"
                              value={monthRange}
                              onChange={(range) => setMonthRanges(prev => ({ ...prev, [w.id]: range }))}
                              ariaLabel={`Date filter for ${w.title}`}
                            />
                          )}
                          {w.date === 'Year Range Picker' && (
                            <DateRangeFilter
                              mode="year"
                              value={yearFilter}
                              onChange={(yr) => setYearFilters(prev => ({ ...prev, [w.id]: yr }))}
                              ariaLabel={`Year filter for ${w.title}`}
                            />
                          )}
                          <button
                            type="button"
                            title="Logic"
                            aria-label={`Logic for ${w.title}`}
                            data-logic-button={w.id}
                            onClick={() => setLogicWidget(w)}
                            className="bg-white flex justify-center items-center h-8 w-8 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                          >
                            <span className="icon-file-question-02 text-base text-gray-700" />
                          </button>
                        </div>
                      </div>

                      {singleBuBlocked ? (
                        <div className="flex flex-1 flex-col justify-center min-h-0">
                          {/* NEG-OK: exact message copied from insights.html */}
                          <p className="flex flex-1 items-center justify-center min-h-[200px] 2xl:p-6 p-4 text-center 2xl:text-sm 2xl-to-xl:text-xs text-xs text-gray-600">Insights available only if one business unit is selected.</p>
                        </div>
                      ) : (
                        <PayrollChart
                          id={w.id}
                          data={data}
                          units={activeUnits}
                        />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {panelOpen && (
        <WidgetSelection
          selected={selectedIds}
          onClose={() => setPanelOpen(false)}
          onSave={(next) => {
            setSelectedIds(next)
            setPanelOpen(false)
            persistInsightsConfig({ selectedIds: next })
          }}
        />
      )}

      {logicWidget && (
        <WidgetLogic
          widget={logicWidget}
          onClose={() => setLogicWidget(null)}
        />
      )}
    </>
  )
}
