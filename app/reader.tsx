import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Backdrop } from '../src/components/Backdrop';
import { ORPWord } from '../src/components/ORPWord';
import { ReanimatedSlider } from '../src/components/ReanimatedSlider';
import { useAuth } from '../src/context/auth';
import type { WordToken } from '../src/engine/rsvpEngine';
import { useRsvpPlayer } from '../src/hooks/useRsvpPlayer';
import { challengeService } from '../src/services/challengeService';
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

// Optimization: Memoized component to prevent re-rendering all paragraphs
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
          // Optimized opacity logic to avoid function call overhead if possible
          // Using the centralized function for consistency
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

  // Custom optimization: Only re-render if position is relevant to this paragraph
  // The visual state of a word depends on (word.index - position)
  // Visible changes happen when 0 < distance <= 20
  // Or when distance == 0 (active word)
  // So if position is in [startIndex - 20, endIndex], the paragraph *might* change.
  // If position is far before or far after, the paragraph is static (all transparent or all opaque).

  const s = next.paragraph.startIndex;
  const e = next.paragraph.endIndex;
  // Buffer range: 25 words
  const wasActive = prev.position >= (s - 25) && prev.position <= (e + 5);
  const isActive = next.position >= (s - 25) && next.position <= (e + 5);

  if (!wasActive && !isActive) return true; // Both inactive -> visual state identical
  if (prev.position === next.position) return true;

  return false;
});

export default function ReaderScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === 'web';
  const fontSize = useMemo(() => {
    if (width >= 960) {
      return 68;
    }
    if (width >= 720) {
      return 58;
    }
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

  // Monitor for completion in challenge mode
  useEffect(() => {
    if (isChallengeMode && status === 'finished') {
      setQuizVisible(true);
    }
  }, [status, isChallengeMode]);

  const handleQuizComplete = async (accuracy: number) => {
    setQuizVisible(false);

    if (!user || !challengeData) return;

    // Submit result
    // Score is calculated in service or here? Service does it.
    const result = {
      wpm: challengeData.targetWpm,
      accuracy: accuracy,
      pass: accuracy >= 70 // Simple pass logic for now
    };

    // Optimistic UI or wait? Let's just go to results.
    try {
      await challengeService.submitResultWithLang(user.uid, challengeData.id, 'en', { wpm: result.wpm, accuracy: result.accuracy });
      // Navigate to results
      // For simple MVP, go back to challenges with params? Or a result screen?
      // Plan says "Result Screen". Let's assume we have one or just go back with alert.
      // Let's go back for now as Result Screen is another task.
      router.replace({
        pathname: '/result' as any,
        params: {
          wpm: result.wpm,
          accuracy: result.accuracy,
          passed: String(result.pass)
        }
      });
    } catch (e) {
      console.error("Failed to submit", e);
    }
  };

  const controlsVisible = status !== 'playing';
  const [isScrubbing, setIsScrubbing] = useState(false);
  const metaVisible = controlsVisible || isScrubbing;
  const controlsAnim = useSharedValue(controlsVisible ? 1 : 0);
  const metaAnim = useSharedValue(metaVisible ? 1 : 0);

  // Use FlatList ref instead of ScrollView
  const flatListRef = useRef<FlatList>(null);
  const [scrubViewportHeight, setScrubViewportHeight] = useState(0);

  const scrubBaseTextSize = useMemo(() => {
    if (width >= 960) {
      return 22;
    }
    if (width >= 720) {
      return 20;
    }
    return 18;
  }, [width]);
  const scrubMaxWidth = useMemo(
    () => Math.max(0, width - spacing.lg * 2),
    [width]
  );

  const longestWordLength = useMemo(() => {
    if (!tokens.length) {
      return 0;
    }
    // Cap at 18 chars to prevent outliers (URLs) from shrinking text too much
    const MAX_CONSIDERED_LENGTH = 26;
    return tokens.reduce((max, token) => Math.min(MAX_CONSIDERED_LENGTH, Math.max(max, token.text.length)), 0);
  }, [tokens]);

  const scrubWordSize = useMemo(() => {
    const baseSize = Math.max(32, Math.round(fontSize * 0.65));
    if (!longestWordLength || scrubMaxWidth <= 0) {
      return baseSize;
    }
    const estimatedWidth =
      longestWordLength * baseSize * WORD_WIDTH_RATIO * WORD_WIDTH_SAFETY;
    if (estimatedWidth <= scrubMaxWidth) {
      return baseSize;
    }
    const scale = scrubMaxWidth / estimatedWidth;
    return Math.round(baseSize * scale);
  }, [fontSize, longestWordLength, scrubMaxWidth]);

  const scrubTextSize = useMemo(() => {
    if (!longestWordLength || scrubMaxWidth <= 0) {
      return scrubBaseTextSize;
    }
    const estimatedWidth = longestWordLength * scrubBaseTextSize * WORD_WIDTH_RATIO;
    if (estimatedWidth <= scrubMaxWidth) {
      return scrubBaseTextSize;
    }
    const scale = scrubMaxWidth / estimatedWidth;
    return Math.max(10, Math.round(scrubBaseTextSize * scale));
  }, [longestWordLength, scrubBaseTextSize, scrubMaxWidth]);

  const scrubLineHeight = useMemo(
    () => Math.round(scrubTextSize * 1.6),
    [scrubTextSize]
  );
  const paragraphSpacing = useMemo(
    () => Math.round(scrubTextSize * 0.9),
    [scrubTextSize]
  );

  const scrubPaddingTop = spacing.lg + insets.top + 52;
  const scrubPaddingBottom = spacing.lg + insets.bottom + 140;
  const totalWords = session?.words.length ?? 0;
  const scrubValue = totalWords > 1 ? position / (totalWords - 1) : 0;

  const readerMaxWidth = useMemo(
    () => Math.max(0, width - spacing.lg * 4),
    [width]
  );
  const readerFontSize = useMemo(() => {
    if (isWeb) {
      return fontSize;
    }
    if (!longestWordLength || readerMaxWidth <= 0) {
      return fontSize;
    }
    const estimatedWidth =
      longestWordLength * fontSize * WORD_WIDTH_RATIO;
    if (estimatedWidth <= readerMaxWidth) {
      return fontSize;
    }
    const scale = (readerMaxWidth / estimatedWidth) * 1.2;
    return Math.round(fontSize * scale);
  }, [fontSize, longestWordLength, readerMaxWidth, isWeb]);

  const paragraphs = useMemo<ParagraphBlock[]>(() => {
    if (!tokens.length) {
      return [];
    }
    const result: ParagraphBlock[] = [];
    let current: ParagraphWord[] = [];
    let startIndex = 0;
    tokens.forEach((token, index) => {
      current.push({ token, index });
      const isEnd = token.isParagraphEnd || index === tokens.length - 1;
      if (isEnd) {
        result.push({
          startIndex,
          endIndex: index,
          words: current,
        });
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
    controlsAnim.value = withTiming(controlsVisible ? 1 : 0, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
  }, [controlsAnim, controlsVisible]);

  useEffect(() => {
    metaAnim.value = withTiming(metaVisible ? 1 : 0, {
      duration: 200,
      easing: Easing.out(Easing.cubic),
    });
  }, [metaAnim, metaVisible]);

  useEffect(() => {
    if (!isWeb || typeof window === 'undefined') {
      return;
    }
    const handler = (event: {
      key: string;
      code?: string;
      preventDefault?: () => void;
    }) => {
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

  // Sync scroll position when scrubbing
  useEffect(() => {
    if (!isScrubbing || !paragraphs.length) return;

    const paragraphIndex = wordToParagraph[position] ?? 0;

    // We can't scroll immediately if the list isn't ready or item layout is unknown
    // But FlatList's scrollToIndex is generally robust if we don't need pixel-perfect line alignment
    // Centering the paragraph (viewPosition 0.5) is usually good enough context.

    // Defer slightly to avoid conflict with render cycle or rapid updates
    // Actually for scrubbing we want immediate feedback.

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
        <Text style={styles.emptyBody}>
          Paste text in Try to start reading.
        </Text>
      </View>
    );
  }

  const handleScrub = (value: number) => {
    if (!totalWords) {
      return;
    }
    const index =
      totalWords > 1 ? Math.round(value * (totalWords - 1)) : 0;
    seek(index);
  };

  const controlsStyle = useAnimatedStyle(() => ({
    opacity: controlsAnim.value,
    transform: [{ translateY: 30 * (1 - controlsAnim.value) }],
  }));
  const topControlsStyle = useAnimatedStyle(() => ({
    opacity: controlsAnim.value,
    transform: [{ translateY: -20 * (1 - controlsAnim.value) }],
  }));
  const metaStyle = useAnimatedStyle(() => ({
    opacity: metaAnim.value,
    transform: [{ translateY: 12 * (1 - metaAnim.value) }],
  }));

  const [outlineVisible, setOutlineVisible] = useState(false);

  const handleJumpToPage = (pageIndex: number) => {
    if (!session?.pageWordCounts || pageIndex < 0) return;

    let wordIndex = 0;
    for (let i = 0; i < pageIndex; i++) {
      wordIndex += session.pageWordCounts[i] || 0;
    }

    // Ensure we don't exceed total words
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
    <GestureHandlerRootView style={styles.container}>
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
          <Pressable style={styles.closeButton} onPress={() => router.back()}>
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
            <ReanimatedSlider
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

      {/* Outline Dropdown */}
      {
        outlineVisible && (
          <Animated.View
            style={[
              styles.outlineDropdown,
              { top: spacing.lg + insets.top + 45 + spacing.sm }
            ]}
          >
            <ScrollView style={styles.outlineScroll} contentContainerStyle={{ paddingVertical: spacing.sm }}>
              {session?.outline?.map((item) => renderOutlineItem(item))}
            </ScrollView>
          </Animated.View>
        )
      }

      <View style={styles.stage}>
        <ORPWord word={currentWord} fontSize={readerFontSize} showGuide={showOrpGuide} />
      </View>

      {
        isScrubbing ? (
          <View
            pointerEvents="auto"
            style={[
              styles.scrubOverlay,
              { paddingTop: scrubPaddingTop, paddingBottom: scrubPaddingBottom },
            ]}
          >
            <View style={styles.scrubHeader}>
              <Text style={styles.scrubLabel}>Scrubbing</Text>
              <ORPWord
                word={currentWord}
                fontSize={scrubWordSize}
                showGuide={showOrpGuide}
              />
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
                // Fallback: estimate offset based on average length 
                // (Note: works best if items are similar height)
                flatListRef.current?.scrollToOffset({
                  offset: info.averageItemLength * info.index,
                  animated: true
                });
              }}
              onLayout={(event) => setScrubViewportHeight(event.nativeEvent.layout.height)}
            />
          </View>
        ) : null
      }

      {
        status === 'playing' ? (
          <Pressable
            style={[styles.tapOverlay, { bottom: spacing.lg + 70 + insets.bottom }]}
            onPress={toggle}
          />
        ) : null
      }

      <View style={[styles.progressDock, { bottom: spacing.lg + insets.bottom }]}>
        <ReanimatedSlider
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



      {
        isChallengeMode && challengeData && (
          <QuizModal
            visible={quizVisible}
            questions={challengeData.questions}
            onComplete={handleQuizComplete}
          />
        )
      }

    </GestureHandlerRootView >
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
  },
  sessionTitle: {
    fontFamily: fonts.mono,
    color: colors.mutedInk,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  progressDock: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
  progressSlider: {
    height: 28,
  },
  progressMeta: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg + 18,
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
    color: colors.mutedInk,
    fontSize: 12,
  },
  emptyContainer: {
    flex: 1,
    padding: spacing.lg,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: colors.ink,
  },
  emptyBody: {
    fontSize: 16,
    color: colors.mutedInk,
    textAlign: 'center',
    maxWidth: 420,
  },
  scrubOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(248,243,237,0.96)',
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  scrubHeader: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  scrubLabel: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.mutedInk,
  },
  scrubScroll: {
    flex: 1,
  },
  scrubScrollContent: {
    paddingBottom: spacing.xl,
  },
  scrubParagraph: {
    alignSelf: 'stretch',
  },
  scrubParagraphText: {
    fontFamily: fonts.display,
    color: colors.ink,
  },
  scrubWord: {
    fontFamily: fonts.display,
    color: colors.ink,
  },
  scrubWordActive: {
    color: colors.accent,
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
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.accent,
  },
  outlineDropdown: {
    position: 'absolute',
    left: spacing.lg,
    width: 260,
    maxHeight: '50%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.stroke,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  outlineScroll: {
    flex: 1,
  },
  outlineItem: {
    paddingVertical: 12,
    paddingRight: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceAlt,
  },
  outlineItemText: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.ink,
  },
});
