import { useState, useEffect, useRef, useCallback } from 'react';
import { AudioChunkRecorder } from './audioChunkRecorder.js';
import { resolveTextToNumber } from './phoneticResolver.js';

// Module-level shared Web Worker singleton (pre-warms model once across all tabs)
let sharedWorker = null;
let sharedModelStatus = 'loading'; // 'loading' | 'ready'
let sharedLoadingProgress = 0;
let sharedWorkerResolver = null;
let nextInstanceId = 1;
let nextRequestId = 1;
let timedOutOwnerId = null;
const sharedStatusListeners = new Set();
const sharedLateListeners = new Map();

function extractTranscriptText(output) {
  let extracted = '';
  if (typeof output === 'string') {
    extracted = output;
  } else if (output && typeof output.text === 'string') {
    extracted = output.text;
  } else if (Array.isArray(output) && output.length > 0) {
    extracted = typeof output[0] === 'string' ? output[0] : (output[0]?.text || '');
  }
  return extracted.trim();
}

function runWorkerTranscription(audioChunk, ownerId) {
  const worker = getOrCreateSharedWorker();
  if (!worker) return Promise.resolve('');

  const requestId = nextRequestId++;
  timedOutOwnerId = null;

  return new Promise((resolve, reject) => {
    // 60-second safety timeout for cold-start model initialization
    const timeoutId = setTimeout(() => {
      if (sharedWorkerResolver && sharedWorkerResolver.requestId === requestId) {
        console.warn('[useWhisperVoice] Worker transcription timeout');
        timedOutOwnerId = ownerId;
        sharedWorkerResolver = null;
        resolve(null);
      }
    }, 60000);

    sharedWorkerResolver = { resolve, reject, ownerId, requestId, timeoutId };
    worker.postMessage({
      type: 'transcribe',
      audio: audioChunk
    });
  }).then((res) => extractTranscriptText(res));
}

function getOrCreateSharedWorker() {
  if (typeof window === 'undefined') return null;
  if (!sharedWorker) {
    try {
      sharedWorker = new Worker(
        new URL('./whisper-worker.js', import.meta.url),
        { type: 'module' }
      );

      sharedWorker.onmessage = (event) => {
        const { status, output, error, data } = event.data || {};

        if (status === 'progress') {
          if (data && typeof data.progress === 'number') {
            sharedLoadingProgress = Math.round(data.progress);
            sharedStatusListeners.forEach((fn) => fn(sharedModelStatus, sharedLoadingProgress));
          }
        } else if (status === 'ready') {
          sharedModelStatus = 'ready';
          sharedLoadingProgress = 100;
          sharedStatusListeners.forEach((fn) => fn('ready', 100));
        } else if (status === 'complete') {
          console.info('[useWhisperVoice] Worker transcription result:', output);
          if (sharedWorkerResolver) {
            const resolver = sharedWorkerResolver;
            sharedWorkerResolver = null;
            timedOutOwnerId = null;
            clearTimeout(resolver.timeoutId);
            resolver.resolve(output);
          } else if (timedOutOwnerId !== null) {
            // Late completion after safety timeout: route strictly to the initiating hook instance
            const ownerId = timedOutOwnerId;
            timedOutOwnerId = null;
            const listener = sharedLateListeners.get(ownerId);
            if (listener) {
              try { listener(output); } catch (e) { }
            }
          }
        } else if (status === 'error') {
          console.warn('[useWhisperVoice] Worker error:', error);
          if (sharedWorkerResolver) {
            const resolver = sharedWorkerResolver;
            sharedWorkerResolver = null;
            clearTimeout(resolver.timeoutId);
            resolver.reject(new Error(error || 'Worker error'));
          }
          timedOutOwnerId = null;
          sharedModelStatus = 'ready';
          sharedStatusListeners.forEach((fn) => fn('ready', 100));
        }
      };

      sharedWorker.onerror = (e) => {
        console.error('[useWhisperVoice] Web Worker error:', e?.message || e);
        sharedModelStatus = 'ready';
        sharedStatusListeners.forEach((fn) => fn('ready', 100));
      };

      sharedWorker.postMessage({ type: 'load' });
    } catch (err) {
      console.warn('[useWhisperVoice] Failed to spawn worker:', err);
      sharedModelStatus = 'ready';
    }
  }
  return sharedWorker;
}

/**
 * useWhisperVoice
 *
 * 100% In-Browser Speech Recognition hook for Numbers 1 to 10 activities.
 *
 * Architecture:
 * 1. 100% In-Browser Inference: Spawns dedicated Web Worker (whisper-worker.js)
 *    running quantized Whisper ONNX weights via @huggingface/transformers & ONNX Runtime Web.
 * 2. Zero External Speech Servers: Captures 16kHz PCM locally via AudioChunkRecorder
 *    with VAD silence gating and per-instance result isolation.
 * 3. Reactive Audio VU Meter: Computes live RMS decibel energy to drive real-time visual
 *    sound wave feedback and provide clear hardware diagnostics.
 */
export function useWhisperVoice({
  onNumberDetected,
  onTextHeard,
  continuous = false
} = {}) {
  const [modelStatus, setModelStatus] = useState(sharedModelStatus);
  const [loadingProgress, setLoadingProgress] = useState(sharedLoadingProgress);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [heardText, setHeardText] = useState('');
  const [lastDetectedNumber, setLastDetectedNumber] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [serverOnline, setServerOnline] = useState(true);

  const recorderRef = useRef(null);
  const onNumberDetectedRef = useRef(onNumberDetected);
  const onTextHeardRef = useRef(onTextHeard);
  const continuousRef = useRef(continuous);
  const isRecordingRef = useRef(false);
  const autoStopTimerRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const speechDetectedInSessionRef = useRef(false);
  const segmentSpeechDetectedRef = useRef(false);
  const continuousProcessingRef = useRef(false);
  const processContinuousSegmentRef = useRef(null);
  const stopRecordingRef = useRef(null);
  const lastToggleTimeRef = useRef(0);
  const lastWorkerErrorRef = useRef(null);
  const instanceIdRef = useRef(null);
  if (instanceIdRef.current === null) {
    instanceIdRef.current = nextInstanceId++;
  }

  useEffect(() => {
    continuousRef.current = continuous;
  }, [continuous]);

  useEffect(() => {
    onNumberDetectedRef.current = onNumberDetected;
  }, [onNumberDetected]);

  useEffect(() => {
    onTextHeardRef.current = onTextHeard;
  }, [onTextHeard]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  // Track shared Web Worker status and pre-warm model
  useEffect(() => {
    const handleStatus = (status, progress) => {
      setModelStatus(status);
      setLoadingProgress(progress);
    };
    sharedStatusListeners.add(handleStatus);

    if (sharedModelStatus === 'ready') {
      setModelStatus('ready');
      setLoadingProgress(100);
    } else {
      getOrCreateSharedWorker();
    }

    return () => {
      sharedStatusListeners.delete(handleStatus);
    };
  }, []);

  // Subscribe only this instance for late worker completions (after 60s safety timeout)
  useEffect(() => {
    const instanceId = instanceIdRef.current;
    const handleSharedComplete = (output) => {
      const text = extractTranscriptText(output);
      if (!text) return;

      const num = resolveTextToNumber(text);
      console.info('[useWhisperVoice] Late worker transcription resolved:', text, '-> number:', num);

      setHeardText(text);
      if (onTextHeardRef.current) {
        onTextHeardRef.current(text);
      }

      if (num !== null && num >= 1 && num <= 10) {
        setLastDetectedNumber(num);
        setErrorMessage('');
        if (onNumberDetectedRef.current) {
          onNumberDetectedRef.current(num, text);
        }
      } else {
        setErrorMessage(`Heard "${text}", but did not match a number (1-10).`);
      }
      setIsTranscribing(false);
    };

    sharedLateListeners.set(instanceId, handleSharedComplete);
    return () => {
      sharedLateListeners.delete(instanceId);
      if (timedOutOwnerId === instanceId) {
        timedOutOwnerId = null;
      }
    };
  }, []);

  const handleVolumeChange = useCallback((normalized, rms) => {
    setAudioLevel(normalized);

    // Voice Activity Detection (VAD): Detect speech onset
    if ((normalized > 0.08 || rms > 0.008) && isRecordingRef.current) {
      speechDetectedInSessionRef.current = true;
      segmentSpeechDetectedRef.current = true;
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    } else if (
      isRecordingRef.current &&
      !silenceTimerRef.current &&
      (continuousRef.current ? segmentSpeechDetectedRef.current && !continuousProcessingRef.current : speechDetectedInSessionRef.current)
    ) {
      const delayMs = continuousRef.current ? 600 : 650;
      silenceTimerRef.current = setTimeout(() => {
        silenceTimerRef.current = null;
        if (!isRecordingRef.current) return;
        if (continuousRef.current && processContinuousSegmentRef.current) {
          processContinuousSegmentRef.current();
        } else if (!continuousRef.current && stopRecordingRef.current) {
          console.info('[useWhisperVoice] Speech followed by silence detected; stopping for rapid recognition.');
          stopRecordingRef.current();
        }
      }, delayMs);
    }
  }, []);

  // Initialize and cleanup audio recorder
  useEffect(() => {
    const recorder = new AudioChunkRecorder(16000);
    recorder.onVolumeChange = handleVolumeChange;
    recorderRef.current = recorder;

    return () => {
      if (autoStopTimerRef.current) {
        clearTimeout(autoStopTimerRef.current);
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
      if (recorderRef.current) {
        try { recorderRef.current.destroy(); } catch (e) { }
      }
    };
  }, [handleVolumeChange]);

  const scheduleAutoStop = useCallback(() => {
    if (autoStopTimerRef.current) clearTimeout(autoStopTimerRef.current);
    autoStopTimerRef.current = setTimeout(() => {
      if (isRecordingRef.current && stopRecordingRef.current) {
        stopRecordingRef.current();
      }
    }, 7000);
  }, []);

  const processContinuousSegment = useCallback(async () => {
    if (!isRecordingRef.current || continuousProcessingRef.current || !recorderRef.current) return;

    const hadSpeech = segmentSpeechDetectedRef.current;
    segmentSpeechDetectedRef.current = false;
    const segment = recorderRef.current.consumeSegment
      ? recorderRef.current.consumeSegment()
      : { audioChunk: null, peakVolume: 0 };

    if (!hadSpeech && segment.peakVolume < 0.01) {
      return;
    }

    if (!segment.audioChunk || segment.audioChunk.length < 800) {
      return;
    }

    continuousProcessingRef.current = true;
    scheduleAutoStop();

    try {
      const recognizedRaw = await runWorkerTranscription(segment.audioChunk, instanceIdRef.current);
      if (recognizedRaw) {
        const num = resolveTextToNumber(recognizedRaw);
        setHeardText(recognizedRaw);
        if (onTextHeardRef.current) {
          onTextHeardRef.current(recognizedRaw);
        }
        if (num !== null && num >= 1 && num <= 10) {
          setLastDetectedNumber(num);
          setErrorMessage('');
          if (onNumberDetectedRef.current) {
            onNumberDetectedRef.current(num, recognizedRaw);
          }
        }
      }
    } catch (workerErr) {
      console.warn('[useWhisperVoice] Continuous segment transcription failed:', workerErr);
    } finally {
      continuousProcessingRef.current = false;
    }
  }, [scheduleAutoStop]);

  processContinuousSegmentRef.current = processContinuousSegment;

  /**
   * Click to Stop Recording & Recognize Spoken Number
   */
  const stopRecording = useCallback(async () => {
    if (!isRecordingRef.current) return;
    setIsRecording(false);
    isRecordingRef.current = false;
    setAudioLevel(0);
    setErrorMessage(''); // Clear previous error immediately so UI is clean during transcription

    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    try {
      setIsTranscribing(true);

      // Stop recorder and retrieve audio diagnostics
      let audioChunk = null;
      if (recorderRef.current) {
        audioChunk = recorderRef.current.stop();
      }
      const stats = recorderRef.current ? recorderRef.current.getStats() : { peakVolume: 0, durationMs: 0 };

      // Skip Whisper worker when no speech was detected so silence cannot hallucinate a digit
      if (!speechDetectedInSessionRef.current && stats.peakVolume < 0.01) {
        setErrorMessage(
          stats.peakVolume < 0.003
            ? 'Microphone appears muted or quiet. Please check system mic settings.'
            : 'No speech detected. Please try again.'
        );
        return;
      }

      let recognizedRaw = '';
      let detectedNumber = null;

      // 100% In-Browser Web Worker (ONNX Runtime Web / Transformers.js)
      if (audioChunk && audioChunk.length >= 800) {
        try {
          const extractedText = await runWorkerTranscription(audioChunk, instanceIdRef.current);
          if (extractedText) {
            recognizedRaw = extractedText;
            const num = resolveTextToNumber(recognizedRaw);
            if (num) {
              detectedNumber = num;
            }
          }
        } catch (workerErr) {
          console.warn('[useWhisperVoice] In-browser worker failed:', workerErr);
          lastWorkerErrorRef.current = workerErr?.message || String(workerErr);
        }
      }

      const finalDisplay = recognizedRaw || (detectedNumber ? String(detectedNumber) : '');
      setHeardText(finalDisplay);

      if (finalDisplay && onTextHeardRef.current) {
        onTextHeardRef.current(finalDisplay);
      }

      if (detectedNumber !== null && detectedNumber >= 1 && detectedNumber <= 10) {
        setLastDetectedNumber(detectedNumber);
        setErrorMessage('');
        if (onNumberDetectedRef.current) {
          onNumberDetectedRef.current(detectedNumber, finalDisplay);
        }
      } else if (finalDisplay) {
        setErrorMessage(`Heard "${finalDisplay}", but did not match a number (1-10).`);
      } else if (lastWorkerErrorRef.current) {
        setErrorMessage(`AI speech worker notice: ${lastWorkerErrorRef.current}`);
      } else if (stats.peakVolume < 0.003) {
        setErrorMessage('Microphone appears muted or quiet. Please check system mic settings.');
      } else if (stats.durationMs < 400) {
        setErrorMessage('Recording was very short. Click mic, say the number, then stop.');
      } else {
        setErrorMessage('No speech detected. Please speak closer to the mic.');
      }
    } catch (err) {
      console.error('[useWhisperVoice] Recognition error:', err);
      setErrorMessage('Speech recognition error. Please try again.');
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  stopRecordingRef.current = stopRecording;

  /**
   * Click to Start Recording
   */
  const startRecording = useCallback(async () => {
    if (isRecordingRef.current || isTranscribing) return;
    setErrorMessage('');
    setHeardText('');
    setLastDetectedNumber(null);
    lastWorkerErrorRef.current = null;
    speechDetectedInSessionRef.current = false;
    segmentSpeechDetectedRef.current = false;
    continuousProcessingRef.current = false;
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    try {
      if (!recorderRef.current) {
        const recorder = new AudioChunkRecorder(16000);
        recorder.onVolumeChange = handleVolumeChange;
        recorderRef.current = recorder;
      }
      await recorderRef.current.start();
      setIsRecording(true);
      isRecordingRef.current = true;

      // Automatically stop after 7 seconds if no speech is detected
      scheduleAutoStop();
    } catch (err) {
      console.warn('[useWhisperVoice] Mic start error:', err);
      setErrorMessage(err.message || 'Microphone access denied. Please allow mic permissions in your browser.');
    }
  }, [isTranscribing, handleVolumeChange, scheduleAutoStop]);

  /**
   * Click-to-toggle helper with accidental double-click protection
   */
  const toggleRecording = useCallback(() => {
    const now = Date.now();
    if (now - lastToggleTimeRef.current < 500) {
      return; // Protect against rapid double click/tap
    }
    lastToggleTimeRef.current = now;

    if (isRecordingRef.current) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [startRecording, stopRecording]);

  return {
    ready: true,
    modelStatus,
    loadingProgress,
    isRecording,
    isTranscribing,
    audioLevel,
    heardText,
    lastDetectedNumber,
    errorMessage,
    serverOnline: true,
    startRecording,
    stopRecording,
    toggleRecording
  };
}

export default useWhisperVoice;
