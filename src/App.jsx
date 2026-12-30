import { AppProvider } from './store/AppContext.jsx';
import AppRoutes from './routes.jsx';

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}
