import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppRoutes, { NAV_ROUTES } from '../routes.jsx';
import { AppProvider } from '../store/AppContext.jsx';

const ROUTE_HEADINGS = {
  '/': /Stop stockouts/i,
  '/dashboard': /Network Overview/i,
  '/intake': /Ingest & Clean/i,
  '/forecast': /Forecast Explorer/i,
  '/risk': /Exposure Monitor/i,
  '/actions': /Decision Tickets/i,
  '/simulator': /What-If Console/i,
  '/suppliers': /Vendor Reliability/i,
  '/reports': /Impact Summary/i,
};

function renderRoute(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </MemoryRouter>
  );
}

describe('App routes smoke test', () => {
  let errorSpy;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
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
    errorSpy.mockRestore();
  });

  it('wires every required route', () => {
    expect(NAV_ROUTES.map((route) => route.to)).toEqual([
      '/dashboard',
      '/intake',
      '/forecast',
      '/risk',
      '/actions',
      '/simulator',
      '/suppliers',
      '/reports',
    ]);
  });

  Object.entries(ROUTE_HEADINGS).forEach(([path, heading]) => {
    it(`renders ${path} without console errors`, () => {
      renderRoute(path);
      expect(screen.getAllByRole('heading', { name: heading }).length).toBeGreaterThan(0);
      expect(errorSpy).not.toHaveBeenCalled();
    });
  });

  it('loads sample data from the Intake page', async () => {
    renderRoute('/intake');
    const buttons = screen.getAllByRole('button', { name: /Load sample data/i });
    fireEvent.click(buttons[0]);

    await waitFor(
      () => {
        expect(screen.getByText(/Sample data loaded/i)).toBeTruthy();
      },
      { timeout: 15000 }
    );
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
