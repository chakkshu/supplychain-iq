import { Route, Routes } from 'react-router-dom';
import InventoryProvider from './state/InventoryContext.jsx';
import AppShell from './components/AppShell.jsx';
import BranchesPage from './pages/BranchesPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ForecastPage from './pages/ForecastPage.jsx';
import ReorderPage from './pages/ReorderPage.jsx';

export default function App() {
  return (
    <InventoryProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/forecast" element={<ForecastPage />} />
          <Route path="/branches" element={<BranchesPage />} />
          <Route path="/reorder" element={<ReorderPage />} />
          <Route path="*" element={<DashboardPage />} />
        </Route>
      </Routes>
    </InventoryProvider>
  );
}
