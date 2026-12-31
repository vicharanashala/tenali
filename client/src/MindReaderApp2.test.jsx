import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import MindReaderApp2 from './MindReaderApp2';
import { FAILURE_TITLES } from './mindReaderConstants';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));
vi.mock('./audioContext', () => ({ playSound: vi.fn() }));

function jsonResponse(body, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  });
}

describe('MindReaderApp2', () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    globalThis.fetch = vi.fn((url) => {
      if (url.includes('/api/mindreader/worlds')) {
        return jsonResponse({
          xp: 0,
          levelProgress: {},
          worlds: [
            {
              worldId: 'number_kingdom',
              worldName: 'Number Kingdom',
              requiredUnlockXP: 0,
              unlocked: true,
              stars: 0,
              completedLevelsCount: 0,
              totalLevelsCount: 12,
              levels: [{ levelNum: 1, levelName: 'Level 1' }],
            },
          ],
        });
      }
      if (url.includes('/api/mindreader/start')) {
        return jsonResponse({
          gameId: 'sess_test_loss',
          levelNum: 1,
          worldId: 'number_kingdom',
          clue: 'Clue 1',
          clueIndex: 0,
          hintsRemaining: 3,
          options: ['Whole Numbers', 'Integers', 'Fractions', 'Decimal Numbers'],
        });
      }
      if (url.includes('/api/mindreader/next-clue')) {
        return jsonResponse({
          clue: 'Next clue',
          clueIndex: 1,
          cluesExhausted: false,
        });
      }
      if (url.includes('/api/mindreader/submit-guess')) {
        return jsonResponse({
          correct: false,
          actualConcept: null,
          cluesRemaining: false,
          starsEarned: 0,
          xpEarned: 0,
          reward: { mrrChange: -5, mrr: 1000, xp: 0, authenticated: false, xpBreakdown: null },
        });
      }
      return jsonResponse({});
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not render the removed Tenali Guesses mode-switch button on the setup screen', async () => {
    render(<MindReaderApp2 onBack={vi.fn()} />);
    expect(await screen.findByText('Start Game')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /tenali guesses/i })).not.toBeInTheDocument();
  });

  it('shows a playful FAILURE_TITLES heading (not "Level Complete"), only one "Try Again" button, and hides the secret answer on a wrong final guess', async () => {
    render(<MindReaderApp2 onBack={vi.fn()} />);

    // Setup -> Worlds -> Levels -> Start Level 1
    fireEvent.click(await screen.findByRole('button', { name: 'Start Game' }));
    fireEvent.click(await screen.findByText('Number Kingdom'));
    fireEvent.click(await screen.findByTitle('Level 1'));

    // Wait for Round 1 to mount and advance through Rounds 1 -> 5 -> Make Final Guess
    await screen.findByText('Level 1');
    for (let i = 0; i < 4; i++) {
      fireEvent.click(await screen.findByRole('button', { name: /Next round/i }));
    }
    fireEvent.click(await screen.findByRole('button', { name: /Make Final Guess/i }));

    // Submit a wrong final guess
    fireEvent.click(await screen.findByRole('button', { name: /Fractions/i }));

    await waitFor(() => {
      const heading = screen.getByRole('heading', { level: 2 });
      expect(FAILURE_TITLES).toContain(heading.textContent);
    });

    // Failure screen assertions
    expect(screen.queryByText('Level Complete')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Retry$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Next Level/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Try Again/i })).toHaveLength(1);
    expect(screen.queryByText(/Whole Numbers/i)).not.toBeInTheDocument();
  });
});
