import React from 'react';

/**
 * Insights screen. The Payroll Insights prototype (insights/) is a separate page with its own
 * Tailwind theme and icon fonts, so it is shown in an iframe to keep its styles away from the rest of the app.
 */
const Insights: React.FC = () => (
  <iframe
    src="/insights.html"
    title="Insights"
    className="block w-full h-full border-0 bg-gray-100"
  />
);

export default Insights;
