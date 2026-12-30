import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppRoutes from '../routes.jsx';
import { AppProvider, useApp } from '../store/AppContext.jsx';

function StateProbe() {
  const { baseline, summary, cleaningReport } = useApp();
  return (
    <output data-testid="state-probe">
      {JSON.stringify({
        actions: baseline.actions.length,
        actionCards: summary.actionView.length,
        approvedImpact: summary.approvedImpact,
        stockoutRows: summary.stockoutRows.length,
        censoredDemandEstimated: cleaningReport.counts.censoredDemandEstimated,
        duplicatesRemoved: cleaningReport.counts.duplicatesRemoved.total,
      })}
    </output>
  );
}

describe('End-to-end data flow', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    if (!window.matchMedia) {
      window.matchMedia = (query) => ({
        matches: false,
        media: query,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      });
    }
    if (!global.ResizeObserver) {
      global.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('loads sample data, runs the pipeline, and generates optimizer actions', async () => {
    render(
      <MemoryRouter initialEntries={['/intake']}>
        <AppProvider>
          <StateProbe />
          <AppRoutes />
        </AppProvider>
      </MemoryRouter>
    );

    const intakePanel = screen.getByText('Upload CSV files').closest('section');
    fireEvent.click(within(intakePanel).getByRole('button', { name: /Load sample data/i }));

    await waitFor(() => {
      expect(screen.getByText(/Sample data loaded/i)).toBeTruthy();
    }, { timeout: 15000 });

    // Walk all four intake steps, including the pipeline stage labels.
    fireEvent.click(screen.getByRole('button', { name: /02 Map Columns/i }));
    expect(screen.getByText(/Auto-detected mappings/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /03 Run Analysis/i }));
    ['Cleaning', 'Estimating hidden demand', 'Forecasting', 'Detecting risks', 'Optimizing'].forEach((label) => {
      expect(screen.getByText(label)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /04 Results/i }));
    expect(screen.getByText(/Censored demand estimated/i)).toBeTruthy();

    const state = JSON.parse(screen.getByTestId('state-probe').textContent);
    expect(state.duplicatesRemoved).toBeGreaterThan(0);
    expect(state.censoredDemandEstimated).toBeGreaterThan(0);
    expect(state.stockoutRows).toBeGreaterThan(0);
    expect(state.actions).toBeGreaterThan(0);
    expect(state.actionCards).toBe(state.actions);
    expect(state.approvedImpact).toBe(0);
    expect(console.error).not.toHaveBeenCalled();
  });
});
