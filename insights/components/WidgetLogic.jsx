// DIVERGES: NEW — modelled on the centered CollabCRM modal in c2_row_action.html and the widget table in yop_deal_analytics.html.
import Modal from './cc/Modal.jsx'
import WidgetBadge from './WidgetBadge.jsx'

const heading = 'text-sm font-semibold text-gray-900'
const body = 'text-sm text-gray-600'
const cell = 'px-3 py-2 text-left text-xs text-gray-600'

export default function WidgetLogic({ widget, onClose }) {
  const source = widget.source.replace(/^Existing cards?: |^New widget\. Data: /, '').replaceAll(' > ', ' › ')
  const rule = widget.bu ? 'Select one business unit.' : 'Include employees in the selected business units.'
  return (
    <Modal title={widget.title} onClose={onClose} widthClass="max-w-3xl">
      <div data-widget-logic className="space-y-4">
        <div className="flex items-center gap-2"><WidgetBadge existing={widget.existing} /><p className={body}>{source}</p></div>
        <div><h3 className={heading}>Info Tooltip</h3><p className={body}>{widget.tooltip}</p></div>
        <div><h3 className={heading}>Logical Notes</h3>
          <ul className="list-disc pl-5 space-y-1">
            {widget.notes.split('\n').filter(Boolean).map(line => <li key={line} className={body}>{line.replace(/^>\s*/, '')}</li>)}
          </ul>
        </div>
        <dl className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div><dt className={heading}>Date filter</dt><dd className={body}>{widget.date || 'Fixed'}{!widget.date && (widget.id === 2 || widget.id === 3) ? ' · Current financial year' : ''}</dd></div>
          <div><dt className={heading}>Business Unit rule</dt><dd className={body}>{rule}</dd></div>
          <div><dt className={heading}>Visible To</dt><dd className={body}>{widget.visible}</dd></div>
        </dl>
        <div><h3 className={heading}>Fields used</h3>
          <table className="w-full divide-y divide-gray-200 mt-2">
            <thead className="bg-gray-50"><tr>{['Field label', 'Screen', 'Why this widget needs it'].map(label => <th key={label} className={cell}>{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-gray-200">{widget.fields.map(([label, screen, why]) =>
              <tr key={label + screen}><td className={cell}>{label}</td><td className={cell}>{screen}</td><td className={cell}>{why}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </Modal>
  )
}
