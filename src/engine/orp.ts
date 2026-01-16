function stripEdgePunctuation(word: string) {
  return word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
}

export function computeOrpIndex(word: string) {
  if (!word) {
    return 0;
  }

  const core = stripEdgePunctuation(word) || word;
  const length = core.length;
  const coreIndex = length > 0 ? Math.floor(length / 2) : 0;

  const offset = word.indexOf(core);
  const start = offset >= 0 ? offset : 0;

  return Math.min(start + coreIndex, Math.max(word.length - 1, 0));
}

export function splitWordByOrp(word: string) {
  if (!word) {
    return { left: '', focus: '', right: '', index: 0 };
  }

  const index = computeOrpIndex(word);
  return {
    left: word.slice(0, index),
    focus: word.charAt(index),
    right: word.slice(index + 1),
    index,
  };
}
