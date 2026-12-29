// Entry for the separate Insights page (insights.html). It is shown inside the app's
// "Insights" screen in an iframe, so its own Tailwind theme and icon fonts never touch the rest of the app.
import React from 'react'
import ReactDOM from 'react-dom/client'
import PayrollInsights from './pages/PayrollInsights.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PayrollInsights />
  </React.StrictMode>
)
