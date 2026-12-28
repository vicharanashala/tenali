/**
 * Where the "Why" screens send the student.
 *
 * 1. Every button on the Why Mathematics finish screen opens a real mode.
 * 2. A topic chip used on the Angles Learn/Test chooser opens that topic
 *    itself, not a Learn/Test chooser for it.
 */

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import WhyMathApp from './WhyMathApp.jsx';
import App from './App.jsx';
import appSource from './App.jsx?raw';
import { I18nProvider } from './lib/i18n.jsx';
import { AccessibilityProvider } from './lib/AccessibilityProvider.jsx';
import { ProctorProvider } from './proctor/ProctorContext';

describe('Why Mathematics finish screen', () => {
  test.each([
    [/Start today's Gym/, 'gym'],
    [/See how topics connect/, 'pathmap'],
  ])('%s opens %s, which exists in modeMap', (name, mode) => {
    const onNavigate = vi.fn();
    render(<WhyMathApp onBack={() => {}} onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    fireEvent.click(screen.getByRole('button', { name }));
    expect(onNavigate).toHaveBeenCalledWith(mode);

    const modeMap = appSource.slice(appSource.indexOf('const modeMap = {'));
    expect(modeMap.slice(0, modeMap.indexOf('\n  }'))).toMatch(new RegExp(`^\\s*${mode}:`, 'm'));
  });
});

describe('changing topic from the Angles chooser', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    window.localStorage.setItem('tenali_tour_seen', 'true');
    window.history.replaceState({}, '', '/?mode=angles');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, '', '/');
  });
  const go = (key) => act(async () => {
    window.dispatchEvent(new CustomEvent('tenali-change-mode', { detail: key }));
  });

  test('another topic opens directly, and Angles still opens its chooser', async () => {
    await act(async () => { render(<I18nProvider><AccessibilityProvider><ProctorProvider><App /></ProctorProvider></AccessibilityProvider></I18nProvider>); });
    expect(screen.getByText(/How would you like to proceed/)).toBeInTheDocument();
    await go('triangles');
    expect(screen.queryByText(/How would you like to proceed/)).toBeNull();
    expect(screen.getAllByText(/Triangles/).length).toBeGreaterThan(0);
    await go('angles');
    expect(screen.getByText(/How would you like to proceed/)).toBeInTheDocument();
  });
});
