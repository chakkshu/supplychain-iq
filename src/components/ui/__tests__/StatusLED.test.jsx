import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import StatusLED from '../StatusLED.jsx';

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

describe('StatusLED', () => {
  it('renders a label and status-specific text color', () => {
    render(<StatusLED state="critical" label="Stockout alert" />);
    expect(screen.getByText('Stockout alert').className).toContain('text-status-criticalText');
  });

  it('defaults the label to the state name', () => {
    render(<StatusLED state="ok" />);
    expect(screen.getByText('ok').className).toContain('text-status-okText');
  });

  it('falls back to offline styling for an unknown state', () => {
    render(<StatusLED state="unknown" label="No signal" />);
    expect(screen.getByText('No signal').className).toContain('text-text-muted');
  });
});
