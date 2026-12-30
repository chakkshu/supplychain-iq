import { Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
import { NAV_ITEMS } from './navigation.js';
import ActionQueue from './pages/ActionQueue.jsx';
import ControlTower from './pages/ControlTower.jsx';
import DesignPreviewPage from './pages/DesignPreviewPage.jsx';
import Forecast from './pages/Forecast.jsx';
import Intake from './pages/Intake.jsx';
import Landing from './pages/Landing.jsx';
import Reports from './pages/Reports.jsx';
import RiskCenter from './pages/RiskCenter.jsx';
import Simulator from './pages/Simulator.jsx';
import Suppliers from './pages/Suppliers.jsx';

const PAGE_COMPONENTS = {
  '/dashboard': ControlTower,
  '/intake': Intake,
  '/forecast': Forecast,
  '/risk': RiskCenter,
  '/actions': ActionQueue,
  '/simulator': Simulator,
  '/suppliers': Suppliers,
  '/reports': Reports,
};

export const NAV_ROUTES = NAV_ITEMS.map((item) => ({
  ...item,
  element: PAGE_COMPONENTS[item.to],
}));

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      {NAV_ROUTES.map(({ to, element: Element }) => (
        <Route key={to} path={to} element={<AppShell><Element /></AppShell>} />
      ))}
      <Route path="/design-preview" element={<DesignPreviewPage />} />
      <Route path="*" element={<Landing />} />
    </Routes>
  );
}
