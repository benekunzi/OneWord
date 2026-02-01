import { Feather } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Backdrop } from '../src/components/Backdrop';
import { ORPWord } from '../src/components/ORPWord';
import { SimpleSlider } from '../src/components/SimpleSlider';
import type { WordToken } from '../src/engine/rsvpEngine';
import { useRsvpPlayer } from '../src/hooks/useRsvpPlayer';
import { useNavigation } from '../src/navigation/NavigationContext';
import { useReaderStore } from '../src/store/readerStore';
import { colors, fonts, radius, spacing } from '../src/theme';
import QuizModal from './components/QuizModal';

function formatTime(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

const FUTURE_FADE_DISTANCE = 20;
const FUTURE_FADE_MIN = 0.22;
const FUTURE_FADE_MAX = 0.75;
const WORD_WIDTH_RATIO = 0.56;
const WORD_WIDTH_SAFETY = 1.5;

function getFutureOpacity(distance: number) {
  const clamped = Math.min(Math.max(distance, 0), FUTURE_FADE_DISTANCE);
  const range = FUTURE_FADE_MAX - FUTURE_FADE_MIN;
  return FUTURE_FADE_MAX - (range * clamped) / FUTURE_FADE_DISTANCE;
}

type ParagraphWord = {
  token: WordToken;
  index: number;
};

type ParagraphBlock = {
  startIndex: number;
  endIndex: number;
  words: ParagraphWord[];
};

const ScrubParagraph = React.memo<{
  paragraph: ParagraphBlock;
  position: number;
  fontSize: number;
  lineHeight: number;
  spacing: number;
}>(({ paragraph, position, fontSize, lineHeight, spacing }) => {
  return (
    <View style={[styles.scrubParagraph, { paddingBottom: spacing }]}>
      <Text style={[styles.scrubParagraphText, { fontSize, lineHeight }]}>
        {paragraph.words.map((word) => {
          const distance = word.index - position;
          const opacity = distance > 0 ? getFutureOpacity(distance) : 1;

          return (
            <Text
              key={`word-${word.index}`}
              style={[
                styles.scrubWord,
                opacity < 1 ? { opacity } : null,
                word.index === position ? styles.scrubWordActive : null,
              ]}
            >
              {word.token.text}{' '}
            </Text>
          );
        })}
      </Text>
    </View>
  );
}, (prev, next) => {
  if (prev.fontSize !== next.fontSize || prev.paragraph !== next.paragraph) return false;
  const s = next.paragraph.startIndex;
  const e = next.paragraph.endIndex;
  const wasActive = prev.position >= (s - 25) && prev.position <= (e + 5);
  const isActive = next.position >= (s - 25) && next.position <= (e + 5);
  if (!wasActive && !isActive) return true;
  if (prev.position === next.position) return true;
  return false;
});

export default function ReaderScreen() {
  const { goBack } = useNavigation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === 'web';
  const fontSize = useMemo(() => {
    if (width >= 960) return 68;
    if (width >= 720) return 58;
    return 48;
  }, [width]);
  const sliderWidth = useMemo(() => {
    const target = width * 0.4;
    return Math.min(300, Math.max(180, Math.round(target)));
  }, [width]);
  const showOrpGuide = useReaderStore((state: any) => state.settings.showOrpGuide);
  const {
    session,
    status,
    position,
    currentWord,
    remainingMs,
    wpm,
    toggle,
    stepForward,
    stepBack,
    seek,
    setWpm,
    tokens,
  } = useRsvpPlayer();

  const challengeData = session?.meta.challenge;
  const isChallengeMode = !!challengeData;
  const [quizVisible, setQuizVisible] = useState(false);

  useEffect(() => {
    if (isChallengeMode && status === 'finished') {
      setQuizVisible(true);
    }
  }, [status, isChallengeMode]);

  const handleQuizComplete = async (accuracy: number) => {
    setQuizVisible(false);
    if (!challengeData) return;
    const result = {
      wpm: challengeData.targetWpm,
      accuracy: accuracy,
      pass: accuracy >= 70
    };
    try {
      // Show result (simplified for web - just alert and go back)
      alert(`Challenge Complete!\nWPM: ${result.wpm}\nAccuracy: ${result.accuracy}%\n${result.pass ? 'PASSED!' : 'Try again!'}`);
      goBack();
    } catch (e) {
      console.error("Failed to submit", e);
    }
  };

  const controlsVisible = status !== 'playing';
  const [isScrubbing, setIsScrubbing] = useState(false);
  const metaVisible = controlsVisible || isScrubbing;

  // Simple animated values for web
  const controlsAnim = useRef(new Animated.Value(controlsVisible ? 1 : 0)).current;
  const metaAnim = useRef(new Animated.Value(metaVisible ? 1 : 0)).current;

  const flatListRef = useRef<FlatList>(null);
  const [scrubViewportHeight, setScrubViewportHeight] = useState(0);

  const scrubBaseTextSize = useMemo(() => {
    if (width >= 960) return 22;
    if (width >= 720) return 20;
    return 18;
  }, [width]);
  const scrubMaxWidth = useMemo(
    () => Math.max(0, width - spacing.lg * 2),
    [width]
  );

  const longestWordLength = useMemo(() => {
    if (!tokens.length) return 0;
    const MAX_CONSIDERED_LENGTH = 26;
    return tokens.reduce((max: number, token: any) => Math.min(MAX_CONSIDERED_LENGTH, Math.max(max, token.text.length)), 0);
  }, [tokens]);

  const scrubWordSize = useMemo(() => {
    const baseSize = Math.max(32, Math.round(fontSize * 0.65));
    if (!longestWordLength || scrubMaxWidth <= 0) return baseSize;
    const estimatedWidth = longestWordLength * baseSize * WORD_WIDTH_RATIO * WORD_WIDTH_SAFETY;
    if (estimatedWidth <= scrubMaxWidth) return baseSize;
    const scale = scrubMaxWidth / estimatedWidth;
    return Math.round(baseSize * scale);
  }, [fontSize, longestWordLength, scrubMaxWidth]);

  const scrubTextSize = useMemo(() => {
    if (!longestWordLength || scrubMaxWidth <= 0) return scrubBaseTextSize;
    const estimatedWidth = longestWordLength * scrubBaseTextSize * WORD_WIDTH_RATIO;
    if (estimatedWidth <= scrubMaxWidth) return scrubBaseTextSize;
    const scale = scrubMaxWidth / estimatedWidth;
    return Math.max(10, Math.round(scrubBaseTextSize * scale));
  }, [longestWordLength, scrubBaseTextSize, scrubMaxWidth]);

  const scrubLineHeight = useMemo(() => Math.round(scrubTextSize * 1.6), [scrubTextSize]);
  const paragraphSpacing = useMemo(() => Math.round(scrubTextSize * 0.9), [scrubTextSize]);

  const scrubPaddingTop = spacing.lg + insets.top + 52;
  const scrubPaddingBottom = spacing.lg + insets.bottom + 140;
  const totalWords = session?.words.length ?? 0;
  const scrubValue = totalWords > 1 ? position / (totalWords - 1) : 0;

  const readerMaxWidth = useMemo(() => Math.max(0, width - spacing.lg * 4), [width]);
  const readerFontSize = useMemo(() => {
    if (isWeb) return fontSize;
    if (!longestWordLength || readerMaxWidth <= 0) return fontSize;
    const estimatedWidth = longestWordLength * fontSize * WORD_WIDTH_RATIO;
    if (estimatedWidth <= readerMaxWidth) return fontSize;
    const scale = (readerMaxWidth / estimatedWidth) * 1.2;
    return Math.round(fontSize * scale);
  }, [fontSize, longestWordLength, readerMaxWidth, isWeb]);

  const paragraphs = useMemo<ParagraphBlock[]>(() => {
    if (!tokens.length) return [];
    const result: ParagraphBlock[] = [];
    let current: ParagraphWord[] = [];
    let startIndex = 0;
    tokens.forEach((token: any, index: number) => {
      current.push({ token, index });
      const isEnd = token.isParagraphEnd || index === tokens.length - 1;
      if (isEnd) {
        result.push({ startIndex, endIndex: index, words: current });
        current = [];
        startIndex = index + 1;
      }
    });
    return result;
  }, [tokens]);

  const wordToParagraph = useMemo(() => {
    const mapping = new Array(tokens.length).fill(0);
    paragraphs.forEach((paragraph, index) => {
      for (let i = paragraph.startIndex; i <= paragraph.endIndex; i += 1) {
        mapping[i] = index;
      }
    });
    return mapping;
  }, [paragraphs, tokens.length]);

  useEffect(() => {
    Animated.timing(controlsAnim, {
      toValue: controlsVisible ? 1 : 0,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [controlsAnim, controlsVisible]);

  useEffect(() => {
    Animated.timing(metaAnim, {
      toValue: metaVisible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [metaAnim, metaVisible]);

  useEffect(() => {
    if (!isWeb || typeof window === 'undefined') return;
    const handler = (event: { key: string; code?: string; preventDefault?: () => void }) => {
      if (event.code === 'Space') {
        event.preventDefault?.();
        toggle();
      } else if (event.key === 'ArrowLeft') {
        stepBack();
      } else if (event.key === 'ArrowRight') {
        stepForward();
      } else if (event.key === '+' || event.key === '=') {
        setWpm(Math.min(800, wpm + 10));
      } else if (event.key === '-' || event.key === '_') {
        setWpm(Math.max(120, wpm - 10));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setWpm, stepBack, stepForward, toggle, wpm]);

  useEffect(() => {
    if (!isScrubbing || !paragraphs.length) return;
    const paragraphIndex = wordToParagraph[position] ?? 0;
    flatListRef.current?.scrollToIndex({
      index: paragraphIndex,
      animated: true,
      viewPosition: 0.5,
    });
  }, [position, isScrubbing, paragraphs.length, wordToParagraph]);

  if (!session) {
    return (
      <View style={styles.emptyContainer}>
        <Backdrop />
        <Text style={styles.emptyTitle}>No session loaded</Text>
        <Text style={styles.emptyBody}>Paste text in Try to start reading.</Text>
      </View>
    );
  }

  const handleScrub = (value: number) => {
    if (!totalWords) return;
    const index = totalWords > 1 ? Math.round(value * (totalWords - 1)) : 0;
    seek(index);
  };

  const controlsStyle = {
    opacity: controlsAnim,
    transform: [{ translateY: controlsAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
  };
  const topControlsStyle = {
    opacity: controlsAnim,
    transform: [{ translateY: controlsAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
  };
  const metaStyle = {
    opacity: metaAnim,
    transform: [{ translateY: metaAnim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
  };

  const [outlineVisible, setOutlineVisible] = useState(false);

  const handleJumpToPage = (pageIndex: number) => {
    if (!session?.pageWordCounts || pageIndex < 0) return;
    let wordIndex = 0;
    for (let i = 0; i < pageIndex; i++) {
      wordIndex += session.pageWordCounts[i] || 0;
    }
    wordIndex = Math.min(wordIndex, totalWords - 1);
    seek(wordIndex);
    setOutlineVisible(false);
  };

  const renderOutlineItem = (item: any, depth = 0) => {
    return (
      <View key={`${item.title}-${depth}`}>
        <Pressable
          style={({ pressed }) => [
            styles.outlineItem,
            { paddingLeft: spacing.md + (depth * spacing.lg) },
            pressed && { backgroundColor: colors.surfaceAlt }
          ]}
          onPress={() => handleJumpToPage(item.pageIndex)}
        >
          <Text numberOfLines={1} style={styles.outlineItemText}>{item.title}</Text>
        </Pressable>
        {item.items?.map((subItem: any) => renderOutlineItem(subItem, depth + 1))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Backdrop />
      <Animated.View
        pointerEvents={controlsVisible ? 'auto' : 'none'}
        style={[
          styles.topBar,
          { top: spacing.lg + insets.top },
          topControlsStyle,
        ]}
      >
        <View style={styles.topLeftControls}>
          <Pressable style={styles.closeButton} onPress={() => goBack()}>
            <Text style={styles.closeButtonText}>Close</Text>
          </Pressable>

          {session?.outline && session.outline.length > 0 && (
            <Pressable
              style={[styles.outlineButton, outlineVisible && styles.outlineButtonActive]}
              onPress={() => setOutlineVisible(!outlineVisible)}
            >
              <Feather name="list" size={20} color={outlineVisible ? colors.accent : colors.ink} />
            </Pressable>
          )}
        </View>

        {!isChallengeMode && (
          <View style={styles.speedDock}>
            <SimpleSlider
              minimumValue={200}
              maximumValue={800}
              step={10}
              value={wpm}
              onValueChange={(value) => setWpm(Math.round(value))}
              minimumTrackTintColor={colors.accent}
              maximumTrackTintColor={colors.stroke}
              thumbTintColor={colors.accent}
              height={36}
              trackHeight={4}
              thumbSize={18}
              style={{ width: sliderWidth }}
            />
            <Text style={styles.sliderValue}>{wpm} WPM</Text>
          </View>
        )}
      </Animated.View>

      {outlineVisible && (
        <View
          style={[
            styles.outlineDropdown,
            { top: spacing.lg + insets.top + 45 + spacing.sm }
          ]}
        >
          <ScrollView style={styles.outlineScroll} contentContainerStyle={{ paddingVertical: spacing.sm }}>
            {session?.outline?.map((item: any) => renderOutlineItem(item))}
          </ScrollView>
        </View>
      )}

      <View style={styles.stage}>
        <ORPWord word={currentWord} fontSize={readerFontSize} showGuide={showOrpGuide} />
      </View>

      {isScrubbing ? (
        <View
          pointerEvents="auto"
          style={[
            styles.scrubOverlay,
            { paddingTop: scrubPaddingTop, paddingBottom: scrubPaddingBottom },
          ]}
        >
          <View style={styles.scrubHeader}>
            <Text style={styles.scrubLabel}>Scrubbing</Text>
            <ORPWord word={currentWord} fontSize={scrubWordSize} showGuide={showOrpGuide} />
          </View>

          <FlatList
            ref={flatListRef}
            data={paragraphs}
            keyExtractor={(item) => item.startIndex.toString()}
            showsVerticalScrollIndicator={false}
            style={styles.scrubScroll}
            contentContainerStyle={styles.scrubScrollContent}
            initialNumToRender={8}
            maxToRenderPerBatch={10}
            windowSize={5}
            renderItem={({ item }) => (
              <ScrubParagraph
                paragraph={item}
                position={position}
                fontSize={scrubTextSize}
                lineHeight={scrubLineHeight}
                spacing={paragraphSpacing}
              />
            )}
            onScrollToIndexFailed={(info) => {
              flatListRef.current?.scrollToOffset({
                offset: info.averageItemLength * info.index,
                animated: true
              });
            }}
            onLayout={(event) => setScrubViewportHeight(event.nativeEvent.layout.height)}
          />
        </View>
      ) : null}

      {status === 'playing' ? (
        <Pressable
          style={[styles.tapOverlay, { bottom: spacing.lg + 70 + insets.bottom }]}
          onPress={toggle}
        />
      ) : null}

      <View style={[styles.progressDock, { bottom: spacing.lg + insets.bottom }]}>
        <SimpleSlider
          minimumValue={0}
          maximumValue={1}
          value={scrubValue}
          onValueChange={handleScrub}
          onSlidingStart={() => setIsScrubbing(true)}
          onSlidingComplete={(value) => {
            handleScrub(value);
            setIsScrubbing(false);
          }}
          minimumTrackTintColor={colors.accent}
          maximumTrackTintColor={colors.surfaceAlt}
          thumbTintColor={colors.accent}
          height={28}
          trackHeight={6}
          thumbSize={18}
          style={styles.progressSlider}
        />
      </View>
      <Animated.View
        pointerEvents={metaVisible ? 'auto' : 'none'}
        style={[
          styles.progressMeta,
          { bottom: spacing.lg + 18 + insets.bottom },
          metaStyle,
        ]}
      >
        <View style={styles.progressRow}>
          <Text style={styles.progressText}>
            {position + 1} / {session.words.length}
          </Text>
          <Text style={styles.progressText}>{formatTime(remainingMs)}</Text>
        </View>
      </Animated.View>

      <Animated.View
        pointerEvents={controlsVisible ? 'auto' : 'none'}
        style={[
          styles.controlsDock,
          { bottom: spacing.lg + 70 + insets.bottom },
          controlsStyle,
        ]}
      >
        <View style={styles.controlRow}>
          <Pressable style={styles.controlButton} onPress={() => stepBack()}>
            <Feather name="skip-back" size={26} color={colors.ink} />
            <View style={styles.controlButtonLabel}>
              <Text style={styles.controlButtonLabelValue}>10</Text>
              <Text style={styles.controlButtonLabelUnit}>words</Text>
            </View>
          </Pressable>
          <Pressable style={styles.controlButtonPrimary} onPress={toggle}>
            <Feather
              name={status === 'playing' ? 'pause' : 'play'}
              size={28}
              color="#fff"
            />
          </Pressable>
          <Pressable style={styles.controlButton} onPress={() => stepForward()}>
            <Feather name="skip-forward" size={26} color={colors.ink} />
            <View style={styles.controlButtonLabel}>
              <Text style={styles.controlButtonLabelValue}>10</Text>
              <Text style={styles.controlButtonLabelUnit}>words</Text>
            </View>
          </Pressable>
        </View>
        {isWeb ? (
          <View style={styles.hintRow}>
            <Text style={styles.hintBody}>Space = play/pause</Text>
            <Text style={styles.hintBody}>Left/Right = step</Text>
            <Text style={styles.hintBody}>+/- = WPM</Text>
          </View>
        ) : null}
      </Animated.View>

      {isChallengeMode && challengeData && (
        <QuizModal
          visible={quizVisible}
          questions={challengeData.questions}
          onComplete={handleQuizComplete}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  tapOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  } as any,
  progressDock: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    zIndex: 50,
  },
  progressSlider: {
    height: 28,
  },
  progressMeta: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg + 18,
    zIndex: 50,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    fontFamily: fonts.mono,
    color: colors.mutedInk,
  },
  topBar: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    zIndex: 50,
  },
  closeButton: {
    height: 36,
    minWidth: 80,
    borderWidth: 1,
    borderColor: colors.stroke,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontFamily: fonts.mono,
    color: colors.ink,
  },
  speedDock: {
    height: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  controlsDock: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg + 70,
    padding: spacing.lg,
    gap: spacing.lg,
    zIndex: 50,
  },
  controlRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  controlButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.stroke,
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    gap: spacing.xs,
  },
  controlButtonLabel: {
    alignItems: 'center',
    gap: 2,
  },
  controlButtonLabelValue: {
    fontFamily: fonts.mono,
    color: colors.ink,
    textAlign: 'center',
    fontSize: 13,
  },
  controlButtonLabelUnit: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.mutedInk,
  },
  controlButtonPrimary: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  sliderValue: {
    fontFamily: fonts.mono,
    color: colors.ink,
  },
  hintRow: {
    gap: spacing.xs,
    alignItems: 'flex-end',
  },
  hintBody: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.mutedInk,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 24,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  emptyBody: {
    fontFamily: fonts.mono,
    color: colors.mutedInk,
  },
  topLeftControls: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  outlineButton: {
    height: 36,
    width: 36,
    borderWidth: 1,
    borderColor: colors.stroke,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outlineButtonActive: {
    borderColor: colors.accent,
  },
  outlineDropdown: {
    position: 'absolute',
    left: spacing.lg,
    maxHeight: 300,
    width: 280,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.stroke,
    zIndex: 100,
  },
  outlineScroll: {
    maxHeight: 280,
  },
  outlineItem: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  outlineItemText: {
    fontFamily: fonts.mono,
    color: colors.ink,
    fontSize: 14,
  },
  scrubOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.background,
    zIndex: 40,
    paddingHorizontal: spacing.lg,
  } as any,
  scrubHeader: {
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  scrubLabel: {
    fontFamily: fonts.mono,
    color: colors.mutedInk,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  scrubScroll: {
    flex: 1,
  },
  scrubScrollContent: {
    paddingHorizontal: spacing.sm,
  },
  scrubParagraph: {},
  scrubParagraphText: {
    color: colors.ink,
  },
  scrubWord: {
    color: colors.ink,
  },
  scrubWordActive: {
    color: colors.accent,
    fontWeight: 'bold',
  },
});
