import { useCallback, useEffect, useMemo, useRef } from 'react';

import {
  clampIndex,
  estimateRemainingMs,
  getWordDelayMs,
} from '../engine/rsvpEngine';
import { useReaderStore } from '../store/readerStore';

export function useRsvpPlayer() {
  const {
    session,
    tokens,
    status,
    setStatus,
    setPosition,
    setWpm,
    settings,
  } = useReaderStore();
  const position = session?.position ?? 0;
  const wpm = session?.meta.wpm ?? settings.defaultWpm;
  const pauses = session?.meta.pauses ?? settings.pauses;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentWord = session?.words[position] ?? '';
  const progress = tokens.length ? (position + 1) / tokens.length : 0;
  const remainingMs = useMemo(
    () => estimateRemainingMs(tokens, position, wpm, pauses),
    [tokens, position, wpm, pauses]
  );

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const play = useCallback(() => {
    if (!tokens.length) {
      return;
    }
    if (status === 'finished') {
      setPosition(0);
    }
    setStatus('playing');
  }, [setPosition, setStatus, status, tokens.length]);

  const pause = useCallback(() => {
    setStatus('paused');
  }, [setStatus]);

  const toggle = useCallback(() => {
    if (status === 'playing') {
      pause();
    } else {
      play();
    }
  }, [pause, play, status]);

  const seek = useCallback(
    (nextIndex: number) => {
      if (!tokens.length) {
        return;
      }
      const clamped = clampIndex(nextIndex, tokens.length);
      setPosition(clamped);
      if (clamped >= tokens.length - 1) {
        setStatus('finished');
      } else if (status === 'finished') {
        setStatus('paused');
      }
    },
    [setPosition, setStatus, status, tokens.length]
  );

  const stepForward = useCallback(
    (count = 10) => seek(position + count),
    [position, seek]
  );
  const stepBack = useCallback(
    (count = 10) => seek(position - count),
    [position, seek]
  );

  useEffect(() => {
    clearTimer();
    if (status !== 'playing') {
      return;
    }
    if (!tokens.length) {
      setStatus('idle');
      return;
    }
    if (position >= tokens.length - 1) {
      setStatus('finished');
      return;
    }

    const delay = getWordDelayMs(tokens[position], wpm, pauses);
    timerRef.current = setTimeout(() => {
      const nextIndex = position + 1;
      if (nextIndex >= tokens.length) {
        setStatus('finished');
      } else {
        setPosition(nextIndex);
      }
    }, delay);

    return clearTimer;
  }, [clearTimer, pauses, position, setPosition, setStatus, status, tokens, wpm]);

  return {
    session,
    tokens,
    status,
    position,
    currentWord,
    progress,
    remainingMs,
    wpm,
    play,
    pause,
    toggle,
    seek,
    stepForward,
    stepBack,
    setWpm,
  };
}
