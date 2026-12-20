import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioNote } from '../types';
import { fileToDataUrl } from '../lib/image';

const MAX_SECONDS = 30;

export type RecorderStatus = 'idle' | 'requesting' | 'recording' | 'processing' | 'error';

type RecorderState = {
  status: RecorderStatus;
  seconds: number;
  note: AudioNote | null;
  error: string;
  supported: boolean;
  start: () => Promise<void>;
  stop: () => void;
  clear: () => void;
};

export function useAudioRecorder(initialNote: AudioNote | null = null): RecorderState {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [seconds, setSeconds] = useState(0);
  const [note, setNote] = useState<AudioNote | null>(initialNote);
  const [error, setError] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef(0);
  const [supported] = useState(
    () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
  );

  const cleanup = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stop = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
      setStatus('processing');
    }
  }, []);

  const start = useCallback(async () => {
    if (status === 'recording' || status === 'requesting') return;
    setError('');
    setStatus('requesting');
    setSeconds(0);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Audio recording is not available in this browser.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 48_000, ...(preferred ? { mimeType: preferred } : {}) });
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        try {
          const blob = new Blob(chunksRef.current, { type: preferred || 'audio/webm' });
          if (blob.size === 0) throw new Error('Nothing was recorded.');
          const dataUrl = await fileToDataUrl(blob);
          setNote({
            dataUrl,
            mimeType: blob.type || 'audio/webm',
            durationSeconds: Math.min(MAX_SECONDS, Math.max(0.1, (performance.now() - startedAtRef.current) / 1000))
          });
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : 'The voice note could not be saved.');
        } finally {
          cleanup();
          setStatus('idle');
        }
      };
      recorder.onerror = () => {
        setError('The voice note stopped unexpectedly.');
        setStatus('error');
        cleanup();
      };
      recorderRef.current = recorder;
      recorder.start();
      startedAtRef.current = performance.now();
      setStatus('recording');
      timerRef.current = window.setInterval(() => {
        const elapsed = (performance.now() - startedAtRef.current) / 1000;
        setSeconds(Math.min(MAX_SECONDS, elapsed));
        if (elapsed >= MAX_SECONDS) stop();
      }, 200);
    } catch (caught) {
      cleanup();
      setStatus('error');
      setError(caught instanceof Error ? caught.message : 'Microphone access was not granted.');
    }
  }, [cleanup, status, stop]);

  const clear = useCallback(() => {
    setNote(null);
    setSeconds(0);
    setStatus('idle');
    setError('');
  }, []);

  return { status, seconds, note, error, supported, start, stop, clear };
}
