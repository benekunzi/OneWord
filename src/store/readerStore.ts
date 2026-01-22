import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import {
  createSessionFromText,
  DEFAULT_PAUSES,
  DEFAULT_WPM,
  type PauseConfig,
  type Session,
  type WordToken,
} from '../engine/rsvpEngine';

export type ReaderStatus = 'idle' | 'playing' | 'paused' | 'finished';

type Settings = {
  defaultWpm: number;
  pauses: PauseConfig;
  showOrpGuide: boolean;
};

type ReaderState = {
  session: Session | null;
  tokens: WordToken[];
  status: ReaderStatus;
  settings: Settings;
  sessions: Session[];
  setTextSession: (text: string, options?: { title?: string; save?: boolean; type?: 'text' | 'pdf'; outline?: any[]; pageWordCounts?: number[]; wpm?: number; challenge?: { id: string; questions: any[]; targetWpm: number } }) => void;
  setStatus: (status: ReaderStatus) => void;
  setPosition: (position: number) => void;
  setWpm: (wpm: number) => void;
  setDefaultWpm: (wpm: number) => void;
  updatePauses: (next: Partial<PauseConfig>) => void;
  setShowOrpGuide: (value: boolean) => void;
  clearSession: () => void;
};

const STORAGE_KEYS = {
  SETTINGS: '@oneword_settings',
  SESSIONS: '@oneword_sessions',
  CURRENT_SESSION: '@oneword_current_session',
};

let stateListeners: Array<(state: ReaderState) => void> = [];
let currentState: ReaderState = {
  session: null,
  tokens: [],
  status: 'idle',
  settings: {
    defaultWpm: DEFAULT_WPM,
    pauses: DEFAULT_PAUSES,
    showOrpGuide: true,
  },
  sessions: [],
  setTextSession: () => { },
  setStatus: () => { },
  setPosition: () => { },
  setWpm: () => { },
  setDefaultWpm: () => { },
  updatePauses: () => { },
  setShowOrpGuide: () => { },
  clearSession: () => { },
};

const notifyListeners = () => {
  stateListeners.forEach(listener => listener(currentState));
};

const updateState = (updater: Partial<ReaderState> | ((state: ReaderState) => Partial<ReaderState>)) => {
  const updates = typeof updater === 'function' ? updater(currentState) : updater;
  currentState = { ...currentState, ...updates };
  notifyListeners();
};

const loadSettings = async (): Promise<Settings> => {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
  return {
    defaultWpm: DEFAULT_WPM,
    pauses: DEFAULT_PAUSES,
    showOrpGuide: true,
  };
};

const saveSettings = async (settings: Settings) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
};

const loadSessions = async (): Promise<Session[]> => {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEYS.SESSIONS);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Failed to load sessions:', error);
  }
  return [];
};

const saveSessions = async (sessions: Session[]) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  } catch (error) {
    console.error('Failed to save sessions:', error);
  }
};

const setTextSession = (text: string, options?: { title?: string; save?: boolean; type?: 'text' | 'pdf'; outline?: any[]; pageWordCounts?: number[]; wpm?: number; challenge?: { id: string; questions: any[]; targetWpm: number } }) => {
  const { session, tokens } = createSessionFromText(text, {
    title: options?.title,
    wpm: options?.challenge ? options.challenge.targetWpm : (options?.wpm ?? currentState.settings.defaultWpm),
    pauses: currentState.settings.pauses,
    type: options?.type,
    outline: options?.outline,
    pageWordCounts: options?.pageWordCounts,
    challenge: options?.challenge,

  });

  const newSessions = options?.save ? [session, ...currentState.sessions] : currentState.sessions;

  updateState({
    session,
    tokens,
    status: session.words.length ? 'paused' : 'idle',
    sessions: newSessions,
  });

  if (options?.save) {
    saveSessions(newSessions);
  }
};

const setStatus = (status: ReaderStatus) => {
  updateState({ status });
};

const setPosition = (position: number) => {
  if (currentState.session) {
    updateState({
      session: {
        ...currentState.session,
        position,
      },
    });
  }
};

const setWpm = (wpm: number) => {
  if (currentState.session) {
    updateState({
      session: {
        ...currentState.session,
        meta: { ...currentState.session.meta, wpm },
      },
    });
  }
};

const setDefaultWpm = (wpm: number) => {
  const newSettings = { ...currentState.settings, defaultWpm: wpm };
  updateState({
    settings: newSettings,
    session: currentState.session
      ? {
        ...currentState.session,
        meta: { ...currentState.session.meta, wpm },
      }
      : currentState.session,
  });
  saveSettings(newSettings);
};

const updatePauses = (next: Partial<PauseConfig>) => {
  const newSettings = {
    ...currentState.settings,
    pauses: { ...currentState.settings.pauses, ...next },
  };
  updateState({
    settings: newSettings,
    session: currentState.session
      ? {
        ...currentState.session,
        meta: {
          ...currentState.session.meta,
          pauses: { ...currentState.session.meta.pauses, ...next },
        },
      }
      : currentState.session,
  });
  saveSettings(newSettings);
};

const setShowOrpGuide = (value: boolean) => {
  const newSettings = {
    ...currentState.settings,
    showOrpGuide: value,
  };
  updateState({
    settings: newSettings,
  });
  saveSettings(newSettings);
};

const clearSession = () => {
  updateState({
    session: null,
    tokens: [],
    status: 'idle',
  });
};

currentState = {
  ...currentState,
  setTextSession,
  setStatus,
  setPosition,
  setWpm,
  setDefaultWpm,
  updatePauses,
  setShowOrpGuide,
  clearSession,
};

export const useReaderStore = (selector?: (state: ReaderState) => any) => {
  const [state, setState] = useState<ReaderState>(currentState);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadInitialData = async () => {
      const [settings, sessions] = await Promise.all([
        loadSettings(),
        loadSessions(),
      ]);

      updateState({
        settings,
        sessions,
      });
      setIsLoaded(true);
    };

    loadInitialData();
  }, []);

  useEffect(() => {
    const listener = (newState: ReaderState) => {
      setState(newState);
    };

    stateListeners.push(listener);

    return () => {
      stateListeners = stateListeners.filter(l => l !== listener);
    };
  }, []);

  if (selector) {
    return selector(state);
  }

  return state;
};
