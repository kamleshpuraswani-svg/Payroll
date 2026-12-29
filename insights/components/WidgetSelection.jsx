// COPIED from insights_add_widgets_panel.html. The group and its rows come from the Payroll workbook.
import { useState } from 'react'
import { widgets } from '../data/widgetCatalog.js'
import Drawer from './cc/Drawer.jsx'
import Button from './cc/Button.jsx'
import InfoTip from './cc/InfoTip.jsx'

const tick = 'border border-gray-300 rounded 2xl:!size-4 2xl-to-xl:!size-3.5 !size-3.5 2xl:!min-h-4 2xl:!min-w-4 2xl-to-xl:!min-h-3.5 !min-h-3.5 2xl-to-xl:!min-w-3.5 !min-w-3.5 focus:border-indigo-300 focus:shadow-outline-purple after:!bg-cover 2xl:after:!size-2.5 2xl-to-xl:after:!size-1.5 after:!size-1.5 tick-checkbox'

export default function WidgetSelection({ selected, onSave, onClose }) {
  const [draft, setDraft] = useState(selected)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('All')
  const visible = widgets.filter(w => [w.title, w.tooltip, w.group].some(t => t.toLowerCase().includes(search.trim().toLowerCase())))
  const all = visible.length > 0 && visible.every(w => draft.includes(w.id))
  const toggle = id => setDraft(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id])
  function toggleGroup() {
    const matches = visible.map(w => w.id)
    setDraft(ids => all ? ids.filter(id => !matches.includes(id)) : [...new Set([...ids, ...matches])])
  }
  return (
    <Drawer title="Add Widgets" onClose={onClose} width="2xl:w-[480px] w-[420px] max-w-[100vw]" bodyCls="flex flex-col flex-1 min-h-0"
      titleSuffix={<InfoTip text="Pick the widgets that matter to you." />}>
      <div className="relative flex shrink-0 items-center gap-3 border-b border-gray-200 px-5 py-4">
        <span className="icon-search-md shrink-0 text-base text-gray-400" />
        <input autoFocus aria-label="Search widgets" placeholder="Search widgets..." className="block h-6 w-full border-0 bg-transparent p-0 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-gray-200 px-4 py-2">
        {['All', 'Payroll'].map(item => <button key={item} aria-pressed={item === tab} onClick={() => setTab(item)}
          className={item === tab ? 'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium bg-gray-200 text-gray-900' : 'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50'}>
          {item === 'Payroll' && <span className="size-1.5 rounded-full bg-indigo-700" />}{item}</button>)}
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {visible.length ? <section>
          <div className="flex items-center justify-between gap-2 px-5 pt-3 pb-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-gray-900">Payroll</h3>
            <div className="flex items-center gap-2 text-[11px] font-medium">
              <button className="text-gray-500 hover:text-gray-700" onClick={toggleGroup}>{all ? 'Deselect All' : 'Select All'}</button>
              <span className="text-gray-400">{draft.length}/{widgets.length}</span>
            </div>
          </div>
          <ul className="px-3 pb-1">{visible.map(w => <li key={w.id}>
            <label className="mx-1 flex cursor-pointer select-none items-center rounded-[10px] px-4 py-3 transition-colors hover:bg-indigo-50">
              <span className="mr-3 size-1.5 shrink-0 rounded-full bg-indigo-700" />
              <span className="flex min-w-0 flex-1 flex-col justify-center">
                <span className="truncate text-xs font-semibold text-gray-900" title={w.title}>{w.title}</span>
                <span className="truncate text-xs text-gray-600" title={w.tooltip}>{w.tooltip}</span>
              </span>
              <span className="flex items-center gap-2 ml-4 shrink-0"><input type="checkbox" className={tick} aria-label={w.title} checked={draft.includes(w.id)} onChange={() => toggle(w.id)} /></span>
            </label>
          </li>)}</ul>
        </section> : <p className="p-4 text-sm text-gray-500">No results found</p>}
      </div>
      <div className="shrink-0 bg-white border-t border-gray-200 2xl:px-4 px-3 2xl:pb-4 pb-3 pt-2">
        <div className="2xl:pt-2 2xl-to-xl:pt-1 pt-1 flex items-center 2xl:gap-x-4 2xl-to-xl:gap-x-3 gap-x-3">
          <Button variant="white" onClick={onClose}>Cancel</Button><Button onClick={() => onSave(draft)}>Save</Button>
        </div>
      </div>
    </Drawer>
  )
}
