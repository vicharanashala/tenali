import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const mockRecorderState = {
  peakVolume: 0,
  durationMs: 1200,
  audioChunk: new Float32Array(16000)
};

const mockStopFn = vi.fn(() => mockRecorderState.audioChunk);
const mockStartFn = vi.fn(async () => {});
const mockConsumeSegmentFn = vi.fn(() => ({
  audioChunk: mockRecorderState.audioChunk,
  peakVolume: mockRecorderState.peakVolume
}));
const mockGetStatsFn = vi.fn(() => ({
  peakVolume: mockRecorderState.peakVolume,
  durationMs: mockRecorderState.durationMs
}));
let latestMockRecorder = null;

vi.mock('./audioChunkRecorder.js', () => ({
  AudioChunkRecorder: class MockAudioChunkRecorder {
    constructor() {
      this.onVolumeChange = null;
      latestMockRecorder = this;
    }
    start() {
      return mockStartFn();
    }
    consumeSegment() {
      return mockConsumeSegmentFn();
    }
    stop() {
      return mockStopFn();
    }
    getStats() {
      return mockGetStatsFn();
    }
    destroy() {}
  }
}));

import { useWhisperVoice } from './useWhisperVoice.js';

describe('useWhisperVoice 100% in-browser Whisper pipeline', () => {
  let postedMessages = [];
  let activeMockWorker = null;
  let originalWorker;
  let originalSpeechRecognition;
  let originalWebkitSpeechRecognition;

  beforeEach(() => {
    postedMessages = [];
    mockRecorderState.peakVolume = 0;
    mockRecorderState.durationMs = 1200;
    mockRecorderState.audioChunk = new Float32Array(16000);
    vi.clearAllMocks();

    originalSpeechRecognition = window.SpeechRecognition;
    originalWebkitSpeechRecognition = window.webkitSpeechRecognition;
    originalWorker = globalThis.Worker;

    globalThis.Worker = class MockWorker {
      constructor() {
        this.onmessage = null;
        this.onerror = null;
        activeMockWorker = this;
      }
      postMessage(msg) {
        postedMessages.push(msg);
      }
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    globalThis.Worker = originalWorker;
    window.SpeechRecognition = originalSpeechRecognition;
    window.webkitSpeechRecognition = originalWebkitSpeechRecognition;
  });

  it('skips Whisper worker transcription when no speech is detected in stopRecording', async () => {
    mockRecorderState.peakVolume = 0.005;
    const onNumberDetected = vi.fn();

    const { result } = renderHook(() => useWhisperVoice({ onNumberDetected }));

    await act(async () => {
      await result.current.startRecording();
    });

    await act(async () => {
      await result.current.stopRecording();
    });

    const transcribeCalls = postedMessages.filter((m) => m?.type === 'transcribe');
    expect(transcribeCalls).toHaveLength(0);
    expect(onNumberDetected).not.toHaveBeenCalled();
    expect(result.current.errorMessage).toBe('No speech detected. Please try again.');
    expect(result.current.lastDetectedNumber).toBeNull();
  });

  it('reports muted mic message when peakVolume is near zero (< 0.003)', async () => {
    mockRecorderState.peakVolume = 0.001;
    const onNumberDetected = vi.fn();

    const { result } = renderHook(() => useWhisperVoice({ onNumberDetected }));

    await act(async () => {
      await result.current.startRecording();
    });

    await act(async () => {
      await result.current.stopRecording();
    });

    const transcribeCalls = postedMessages.filter((m) => m?.type === 'transcribe');
    expect(transcribeCalls).toHaveLength(0);
    expect(onNumberDetected).not.toHaveBeenCalled();
    expect(result.current.errorMessage).toBe(
      'Microphone appears muted or quiet. Please check system mic settings.'
    );
  });

  it('never invokes window.SpeechRecognition or webkitSpeechRecognition when available', async () => {
    const speechRecConstructorSpy = vi.fn();
    window.SpeechRecognition = speechRecConstructorSpy;
    window.webkitSpeechRecognition = speechRecConstructorSpy;
    mockRecorderState.peakVolume = 0.2;

    const { result } = renderHook(() => useWhisperVoice({ onNumberDetected: vi.fn() }));

    await act(async () => {
      await result.current.startRecording();
    });

    expect(speechRecConstructorSpy).not.toHaveBeenCalled();
  });

  it('delivers normal Whisper completion only to the hook instance that started recording', async () => {
    mockRecorderState.peakVolume = 0.25;
    const onNumA = vi.fn();
    const onTextA = vi.fn();
    const onNumB = vi.fn();
    const onTextB = vi.fn();

    const hookA = renderHook(() =>
      useWhisperVoice({ onNumberDetected: onNumA, onTextHeard: onTextA })
    );
    const hookB = renderHook(() =>
      useWhisperVoice({ onNumberDetected: onNumB, onTextHeard: onTextB })
    );

    await act(async () => {
      await hookA.result.current.startRecording();
    });

    let stopPromise;
    await act(async () => {
      stopPromise = hookA.result.current.stopRecording();
    });

    expect(activeMockWorker).not.toBeNull();
    await act(async () => {
      activeMockWorker.onmessage({
        data: { status: 'complete', output: { text: 'five' } }
      });
      await stopPromise;
    });

    expect(onNumA).toHaveBeenCalledTimes(1);
    expect(onNumA).toHaveBeenCalledWith(5, 'five');
    expect(onTextA).toHaveBeenCalledWith('five');
    expect(hookA.result.current.heardText).toBe('five');
    expect(hookA.result.current.lastDetectedNumber).toBe(5);

    expect(onNumB).not.toHaveBeenCalled();
    expect(onTextB).not.toHaveBeenCalled();
    expect(hookB.result.current.heardText).toBe('');
    expect(hookB.result.current.lastDetectedNumber).toBeNull();
  });

  it('routes late Whisper completions (after timeout) only to the initiating hook instance', async () => {
    vi.useFakeTimers();
    mockRecorderState.peakVolume = 0.25;
    const onNumA = vi.fn();
    const onNumB = vi.fn();

    const hookA = renderHook(() => useWhisperVoice({ onNumberDetected: onNumA }));
    const hookB = renderHook(() => useWhisperVoice({ onNumberDetected: onNumB }));

    await act(async () => {
      await hookA.result.current.startRecording();
    });

    let stopPromise;
    await act(async () => {
      stopPromise = hookA.result.current.stopRecording();
    });

    // Advance past the 60s safety timeout
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60100);
      await stopPromise;
    });

    expect(onNumA).not.toHaveBeenCalled();

    await act(async () => {
      activeMockWorker.onmessage({
        data: { status: 'complete', output: { text: 'three' } }
      });
    });

    expect(onNumA).toHaveBeenCalledTimes(1);
    expect(onNumA).toHaveBeenCalledWith(3, 'three');
    expect(hookA.result.current.lastDetectedNumber).toBe(3);

    expect(onNumB).not.toHaveBeenCalled();
    expect(hookB.result.current.lastDetectedNumber).toBeNull();
  });

  it('handles continuous VAD segments via Whisper worker without stopping recording', async () => {
    vi.useFakeTimers();
    mockRecorderState.peakVolume = 0.3;
    const onNumContinuous = vi.fn();

    const { result } = renderHook(() =>
      useWhisperVoice({ onNumberDetected: onNumContinuous, continuous: true })
    );
    const ContinuousRecorder = latestMockRecorder;

    await act(async () => {
      await result.current.startRecording();
    });

    // Simulate child speaking ("one"), then pausing > 600ms
    await act(async () => {
      ContinuousRecorder.onVolumeChange(0.5, 0.04);
      ContinuousRecorder.onVolumeChange(0.01, 0.001);
      await vi.advanceTimersByTimeAsync(650);
    });

    expect(mockConsumeSegmentFn).toHaveBeenCalledTimes(1);
    expect(postedMessages.some((m) => m?.type === 'transcribe')).toBe(true);

    await act(async () => {
      activeMockWorker.onmessage({
        data: { status: 'complete', output: { text: 'one' } }
      });
    });

    expect(onNumContinuous).toHaveBeenCalledWith(1, 'one');
    expect(result.current.isRecording).toBe(true);
  });
});
