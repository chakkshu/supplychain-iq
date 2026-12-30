import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ActionCard from '../ActionCard.jsx';

const ACTION = {
  id: 'ACT-401',
  ticketCode: 'ACT-401',
  type: 'Reorder',
  title: 'Replenish whole milk',
  detail: 'Branch 01 — projected stockout in 2 days.',
  impact: 4230,
  impactUnit: 'USD',
  quantity: 120,
  source: 'Modeled impact from generateActions.',
};

describe('ActionCard', () => {
  it('renders action details with units and a source tooltip', () => {
    render(<ActionCard action={ACTION} />);
    expect(screen.getByRole('heading', { name: /Replenish whole milk/i })).toBeTruthy();
    expect(screen.getByText('ACT-401')).toBeTruthy();
    expect(screen.getByText('$4,230')).toBeTruthy();
    expect(screen.getByText('120 units ⓘ')).toBeTruthy();
    expect(screen.getByRole('tooltip').textContent).toBe('Modeled impact from generateActions.');
  });

  it('calls onApprove when the Approve button is clicked', () => {
    const onApprove = vi.fn();
    render(<ActionCard action={ACTION} onApprove={onApprove} />);
    fireEvent.click(screen.getByRole('button', { name: /Approve/i }));
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onApprove).toHaveBeenCalledWith(ACTION);
  });

  it('calls onDismiss when the Dismiss button is clicked', () => {
    const onDismiss = vi.fn();
    render(<ActionCard action={ACTION} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole('button', { name: /Dismiss/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith(ACTION);
  });
});
