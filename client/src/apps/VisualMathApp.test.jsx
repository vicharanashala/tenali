import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import React from 'react';

vi.mock('../App.jsx', () => ({
  API: '',
  QuizLayout: ({ title, subtitle, onBack, children }) => (
    <div>
      <h1>{title}</h1>
      <p>{subtitle}</p>
      <button onClick={onBack}>Back</button>
      {children}
    </div>
  ),
}));

import VisualMathApp from './VisualMathApp.jsx';

function mockFetchQuestion(question) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    json: async () => question,
  });
}

describe('VisualMathApp (#218)', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('uses "Visual Math Lab" title consistently on setup, quiz, and results screens', async () => {
    mockFetchQuestion({
      id: 'q-title-1',
      type: 'multiply',
      mode: 'skip',
      emoji: '🐸',
      step: 2,
      hops: 3,
      target: 6,
      prompt: 'Jump by 2s. How many jumps to reach 6?',
      answer: 3,
      a: 2,
      b: 3,
    });

    render(<VisualMathApp onBack={() => {}} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Visual Math Lab');
    expect(screen.queryByText('Multiplication & division')).not.toBeInTheDocument();

    fireEvent.change(screen.getByDisplayValue('10'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /Start Lab/i }));

    await waitFor(() => {
      expect(screen.getByText(/Position:/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Visual Math Lab');

    fireEvent.click(screen.getByRole('button', { name: /Submit/i }));
    fireEvent.click(screen.getByRole('button', { name: /See Results/i }));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Visual Math Lab');
    expect(screen.queryByText('Multiplication & division')).not.toBeInTheDocument();
  });

  it('rejects unequal Fair Share [3,2,2,2] with 3 remaining for 12 ÷ 4', async () => {
    mockFetchQuestion({
      id: 'q-share-1',
      type: 'divide',
      mode: 'share',
      emoji: '🍎',
      total: 12,
      divisor: 4,
      quotient: 3,
      prompt: 'Share 12 🍎 equally among 4 plates. How many on each?',
      answer: 3,
      a: 12,
      b: 4,
    });

    render(<VisualMathApp onBack={() => {}} />);
    fireEvent.click(screen.getByRole('radio', { name: /Division/i }));
    fireEvent.click(screen.getByRole('button', { name: /Start Lab/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Give One/i })).toBeInTheDocument();
    });

    const giveOne = screen.getByRole('button', { name: /Give One/i });
    for (let i = 0; i < 9; i++) {
      fireEvent.click(giveOne);
    }

    expect(screen.getByText(/Plates: 3, 2, 2, 2 \(3 left\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Submit/i }));
    expect(screen.getByText(/Incorrect\. Answer = 12 ÷ 4 = 3/i)).toBeInTheDocument();
  });

  it('accepts equal Fair Share [3,3,3,3] with 0 remaining for 12 ÷ 4', async () => {
    mockFetchQuestion({
      id: 'q-share-2',
      type: 'divide',
      mode: 'share',
      emoji: '🍎',
      total: 12,
      divisor: 4,
      quotient: 3,
      prompt: 'Share 12 🍎 equally among 4 plates. How many on each?',
      answer: 3,
      a: 12,
      b: 4,
    });

    render(<VisualMathApp onBack={() => {}} />);
    fireEvent.click(screen.getByRole('radio', { name: /Division/i }));
    fireEvent.click(screen.getByRole('button', { name: /Start Lab/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Give One/i })).toBeInTheDocument();
    });

    const giveOne = screen.getByRole('button', { name: /Give One/i });
    for (let i = 0; i < 12; i++) {
      fireEvent.click(giveOne);
    }

    expect(screen.getByText(/Each plate: 3 🍎/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Submit/i }));
    expect(screen.getByText(/Correct! Answer = 12 ÷ 4 = 3/i)).toBeInTheDocument();
  });

  it('rejects Equal Groups [12,0,0] even though the sum equals 12', async () => {
    mockFetchQuestion({
      id: 'q-groups-1',
      type: 'multiply',
      mode: 'groups',
      emoji: '🍊',
      numGroups: 3,
      perGroup: 4,
      prompt: 'Put 4 🍊 into each of 3 buckets. Total?',
      answer: 12,
      a: 3,
      b: 4,
    });

    vi.spyOn(Math, 'random').mockReturnValue(0.4); // picks index 1 ('groups') in ['array', 'groups', 'skip']

    render(<VisualMathApp onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /Start Lab/i }));

    await waitFor(() => {
      expect(screen.getByText(/Bkt 1 \(0\)/i)).toBeInTheDocument();
    });

    const plusButtons = screen.getAllByRole('button', { name: '+' });
    expect(plusButtons).toHaveLength(3);

    for (let i = 0; i < 12; i++) {
      fireEvent.click(plusButtons[0]);
    }

    expect(screen.getByText(/Total: 12/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Submit/i }));
    expect(screen.getByText(/Incorrect\. Answer = 3 × 4 = 12/i)).toBeInTheDocument();
  });

  it('accepts Equal Groups [4,4,4] when every bucket has the expected count', async () => {
    mockFetchQuestion({
      id: 'q-groups-2',
      type: 'multiply',
      mode: 'groups',
      emoji: '🍊',
      numGroups: 3,
      perGroup: 4,
      prompt: 'Put 4 🍊 into each of 3 buckets. Total?',
      answer: 12,
      a: 3,
      b: 4,
    });

    vi.spyOn(Math, 'random').mockReturnValue(0.4); // picks 'groups'

    render(<VisualMathApp onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /Start Lab/i }));

    await waitFor(() => {
      expect(screen.getByText(/Bkt 1 \(0\)/i)).toBeInTheDocument();
    });

    const plusButtons = screen.getAllByRole('button', { name: '+' });
    for (const btn of plusButtons) {
      for (let i = 0; i < 4; i++) {
        fireEvent.click(btn);
      }
    }

    fireEvent.click(screen.getByRole('button', { name: /Submit/i }));
    expect(screen.getByText(/Correct! Answer = 3 × 4 = 12/i)).toBeInTheDocument();
  });
});
