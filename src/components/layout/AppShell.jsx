import Sidebar from './Sidebar.jsx';
import StatusBar from './StatusBar.jsx';
import TopBar from './TopBar.jsx';

export default function AppShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-bg-base bg-blueprint bg-blueprint font-body text-text-primary">
      <TopBar />
      <div className="flex flex-1 flex-col md:flex-row">
        <Sidebar />
        <main className="min-w-0 flex-1 p-4 pb-20 md:p-6 md:pb-6">{children}</main>
      </div>
      <StatusBar />
    </div>
  );
}
