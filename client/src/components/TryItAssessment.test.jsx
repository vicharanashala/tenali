import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TryItAssessment from './TryItAssessment';

const wait = (ms) => act(() => vi.advanceTimersByTimeAsync(ms));
const all = (c, selector) => [...c.querySelectorAll(selector)];
const pictures = (c) => all(c, '.tlf-scatter-item').length;
const button = (c, value) => all(c, '.tlf-option-btn').find((b) => b.textContent === String(value));
const submit = (c) => fireEvent.click(c.querySelector('.tlf-submit-btn'));

// Answer whatever is on screen, then wait for the next question.
async function answer(c, right) {
  const count = pictures(c);
  const input = c.querySelector('.tlf-numeric-input');
  if (input) {
    fireEvent.change(input, { target: { value: String(right ? count : count + 1) } });
  } else {
    const wrong = all(c, '.tlf-option-btn').find((b) => b.textContent !== String(count));
    fireEvent.click(right ? button(c, count) : wrong);
  }
  submit(c);
  await wait(3100);
}

// Let the "Tenali is counting" animation finish.
async function watchCounting() {
  for (let i = 0; i < 14; i += 1) await wait(1600);
}

describe('TryItAssessment', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows answer buttons with the right one glowing when help is needed on level 3', async () => {
    const { container } = render(<TryItAssessment onFinished={() => {}} />);
    await answer(container, true);
    await answer(container, true);
    expect(container.querySelector('.tlf-numeric-input')).not.toBeNull();

    for (let i = 0; i < 3; i += 1) await answer(container, false);
    await watchCounting();
    await answer(container, false);
    await watchCounting();

    expect(container.textContent).toContain('Tap the glowing answer!');
    const glowing = all(container, '.tlf-option-btn.assisted-highlight');
    expect(glowing.map((b) => b.textContent)).toEqual([String(pictures(container))]);

    fireEvent.click(glowing[0]);
    submit(container);
    expect(container.querySelector('.tlf-feedback-message.correct')).not.toBeNull();
  });

  it.each([
    [170, '36px'],
    [420, '56px'],
  ])('uses pictures that fit a %ipx wide box', (width, size) => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
    const { container } = render(<TryItAssessment onFinished={() => {}} />);
    expect(container.querySelector('.tlf-scatter-item').style.width).toBe(size);
  });
});
