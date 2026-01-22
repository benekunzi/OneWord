export type PauseConfig = {
  punctuationMultiplier: number;
  paragraphMultiplier: number;
  sentenceStartMultiplier: number;
  enableSentenceStartSlowdown: boolean;
};

export type WordToken = {
  text: string;
  isParagraphEnd: boolean;
  isSentenceStart: boolean;
};

export type Session = {
  id: string;
  title: string;
  type: 'text' | 'pdf';
  words: string[];
  outline?: any[]; // PDF Outline
  pageWordCounts?: number[]; // PDF page word counts
  meta: {
    wpm: number;
    pauses: PauseConfig;
    challenge?: {
      id: string;
      questions: any[];
      targetWpm: number;
    };
  };
  position: number;
};

export const DEFAULT_WPM = 360;

export const DEFAULT_PAUSES: PauseConfig = {
  punctuationMultiplier: 1.6,
  paragraphMultiplier: 2.3,
  sentenceStartMultiplier: 1.2,
  enableSentenceStartSlowdown: true,
};

export function normalizeText(text: string) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function stripTrailingQuotes(word: string) {
  return word.replace(/["')\]]+$/g, '');
}

function isSentenceEnd(word: string) {
  const trimmed = stripTrailingQuotes(word);
  if (!trimmed) {
    return false;
  }
  const lastChar = trimmed[trimmed.length - 1];
  return lastChar === '.' || lastChar === '!' || lastChar === '?';
}

export function hasPunctuationPause(word: string) {
  const trimmed = stripTrailingQuotes(word);
  if (!trimmed) {
    return false;
  }
  const lastChar = trimmed[trimmed.length - 1];
  return (
    lastChar === ',' ||
    lastChar === '.' ||
    lastChar === '!' ||
    lastChar === '?' ||
    lastChar === ';' ||
    lastChar === ':'
  );
}

export function tokenizeText(text: string): WordToken[] {
  const normalized = normalizeText(text);
  if (!normalized) {
    return [];
  }

  const paragraphs = normalized
    .split(/\n\s*\n/g)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const tokens: WordToken[] = [];
  let previousSentenceEnd = true;
  let previousParagraphEnd = false;

  paragraphs.forEach((paragraph, paragraphIndex) => {
    const words = paragraph.split(/\s+/g).filter(Boolean);
    words.forEach((word, wordIndex) => {
      const isParagraphEnd =
        paragraphIndex < paragraphs.length - 1 &&
        wordIndex === words.length - 1;
      const isSentenceStart = previousSentenceEnd || previousParagraphEnd;

      tokens.push({
        text: word,
        isParagraphEnd,
        isSentenceStart,
      });

      previousSentenceEnd = isSentenceEnd(word);
      previousParagraphEnd = isParagraphEnd;
    });
  });

  return tokens;
}

export function createSessionFromText(
  text: string,
  options?: {
    title?: string;
    type?: 'text' | 'pdf';
    outline?: any[];
    pageWordCounts?: number[];
    wpm?: number;
    pauses?: PauseConfig;
    challenge?: {
      id: string;
      questions: any[];
      targetWpm: number;
    };
  }
) {
  const tokens = tokenizeText(text);
  const words = tokens.map((token) => token.text);
  const session: Session = {
    id: `session_${Date.now().toString(36)}`,
    title: options?.title?.trim() || 'Untitled',
    type: options?.type || 'text',
    words,
    outline: options?.outline,
    pageWordCounts: options?.pageWordCounts,
    meta: {
      wpm: options?.wpm ?? DEFAULT_WPM,
      pauses: { ...(options?.pauses ?? DEFAULT_PAUSES) },
      challenge: options?.challenge,
    },
    position: 0,
  };

  return { session, tokens };
}

export function getWordDelayMs(
  token: WordToken,
  wpm: number,
  pauses: PauseConfig
) {
  const baseInterval = 60000 / Math.max(1, wpm);
  let multiplier = 1;

  if (pauses.enableSentenceStartSlowdown && token.isSentenceStart) {
    multiplier *= pauses.sentenceStartMultiplier;
  }

  if (token.isParagraphEnd) {
    multiplier *= pauses.paragraphMultiplier;
  }

  if (hasPunctuationPause(token.text)) {
    multiplier *= pauses.punctuationMultiplier;
  }

  return Math.round(baseInterval * multiplier);
}

export function clampIndex(index: number, max: number) {
  if (max <= 0) {
    return 0;
  }
  return Math.min(Math.max(index, 0), max - 1);
}

export function estimateRemainingMs(
  tokens: WordToken[],
  fromIndex: number,
  wpm: number,
  pauses: PauseConfig
) {
  if (!tokens.length) {
    return 0;
  }
  const start = clampIndex(fromIndex, tokens.length);
  let total = 0;
  for (let i = start; i < tokens.length; i += 1) {
    total += getWordDelayMs(tokens[i], wpm, pauses);
  }
  return total;
}
