import { Route, Routes } from 'react-router-dom';
import DesignPreviewPage from './pages/DesignPreviewPage.jsx';

const placeholderPage = (
  <main className="flex min-h-screen items-center justify-center bg-bg-base bg-blueprint bg-blueprint p-6 font-body">
    <div className="relative border border-edge bg-surface p-8 rounded-panel">
      <span aria-hidden="true" className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -top-px -right-px h-3 w-3 border-t-2 border-r-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-accent" />
      <div className="font-mono text-xs uppercase tracking-widest text-accent">SCIQ / OPS-20</div>
      <h1 className="mt-2 font-display text-5xl font-bold uppercase tracking-wide text-primary">
        SupplyChain IQ
      </h1>
      <p className="mt-3 text-sm text-text-secondary">Inventory decision console scaffold ready.</p>
    </div>
  </main>
);

export default function App() {
  return (
    <Routes>
      <Route path="/design-preview" element={<DesignPreviewPage />} />
      <Route path="*" element={placeholderPage} />
    </Routes>
  );
}
