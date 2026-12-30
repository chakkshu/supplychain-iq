import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { generateSampleData } from './data/sampleData.js';
import { cleanDataset } from './lib/cleaning.js';
import './index.css';

// Browser console utility: call runCleaning() to log the cleaning report.
function runCleaning() {
  const report = cleanDataset(generateSampleData());
  console.log('[SupplyChain IQ] Cleaning report', report.counts);
  return report;
}

if (typeof window !== 'undefined') window.runCleaning = runCleaning;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
