// DIVERGES: NEW — modelled on the CollabCRM status pill in helpdesk_add_ticket_drawer_2026-10-05.html.
import StatusPill from './cc/StatusPill.jsx'

export default function WidgetBadge({ existing }) {
  return <span data-widget-badge><StatusPill label={existing ? 'Existing' : 'New'} family={existing ? 'gray' : 'indigo'} /></span>
}
