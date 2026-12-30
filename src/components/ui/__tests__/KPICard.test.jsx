import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import KPICard from '../KPICard.jsx';

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
});

describe('KPICard', () => {
  it('renders label, numeric value with unit, delta, tone, and source tooltip', () => {
    render(
      <KPICard
        label="Forecast demand"
        value={1234.5}
        unit="units / 14d"
        delta={4.2}
        tone="critical"
        source="Holt-Winters forecast over 14 days."
      />
    );

    expect(screen.getByRole('heading', { name: /Forecast demand/i })).toBeTruthy();
    expect(screen.getByRole('tooltip').textContent).toBe('Holt-Winters forecast over 14 days.');
    expect(screen.getByLabelText(/1,234\.5 units \/ 14d\. Source:/i)).toBeTruthy();
    expect(screen.getByText('▲ +4.2%')).toBeTruthy();
    expect(document.querySelector('article').className).toContain('border-status-critical');
  });

  it('renders non-numeric values and a delta string without crashing', () => {
    render(<KPICard label="Model health" value="Healthy" delta="Stable" source="Cleaned dataset check." />);
    expect(screen.getByLabelText(/Healthy\. Source: Cleaned dataset check\./i)).toBeTruthy();
    expect(screen.getByText('Stable')).toBeTruthy();
  });
});
