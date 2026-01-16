import { useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type ReanimatedSliderProps = {
  value: number;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  onValueChange?: (value: number) => void;
  onSlidingStart?: () => void;
  onSlidingComplete?: (value: number) => void;
  minimumTrackTintColor?: string;
  maximumTrackTintColor?: string;
  thumbTintColor?: string;
  height?: number;
  trackHeight?: number;
  thumbSize?: number;
  style?: StyleProp<ViewStyle>;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function applyStep(value: number, step: number | undefined, min: number, max: number) {
  if (!step || step <= 0) {
    return clamp(value, min, max);
  }
  const stepped = Math.round((value - min) / step) * step + min;
  return clamp(stepped, min, max);
}

function getProgress(value: number, min: number, max: number) {
  if (max <= min) {
    return 0;
  }
  return clamp((value - min) / (max - min), 0, 1);
}

export function ReanimatedSlider({
  value,
  minimumValue = 0,
  maximumValue = 1,
  step,
  onValueChange,
  onSlidingStart,
  onSlidingComplete,
  minimumTrackTintColor = '#E14B2F',
  maximumTrackTintColor = '#E6D7C6',
  thumbTintColor = '#E14B2F',
  height = 28,
  trackHeight = 6,
  thumbSize = 18,
  style,
}: ReanimatedSliderProps) {
  const trackWidth = useSharedValue(0);
  const progress = useSharedValue(getProgress(value, minimumValue, maximumValue));
  const thumbOpacity = useSharedValue(1);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Store props as shared values for worklet access
  const minValue = useSharedValue(minimumValue);
  const maxValue = useSharedValue(maximumValue);
  const stepValue = useSharedValue(step ?? 0);
  const thumbSizeValue = useSharedValue(thumbSize);

  useEffect(() => {
    minValue.value = minimumValue;
    maxValue.value = maximumValue;
    stepValue.value = step ?? 0;
    thumbSizeValue.value = thumbSize;
  }, [minimumValue, maximumValue, step, thumbSize, minValue, maxValue, stepValue, thumbSizeValue]);

  useEffect(() => {
    const stepped = applyStep(value, step, minimumValue, maximumValue);
    progress.value = withSpring(getProgress(stepped, minimumValue, maximumValue), {
      damping: 20,
      stiffness: 200,
    });
  }, [maximumValue, minimumValue, progress, step, value]);

  useEffect(() => {
    // Show thumb initially, then hide after 3 seconds
    thumbOpacity.value = 1;
    const timeout = setTimeout(() => {
      thumbOpacity.value = withTiming(0, { duration: 300 });
    }, 3000);

    return () => clearTimeout(timeout);
  }, []);

  const onLayout = (event: LayoutChangeEvent) => {
    trackWidth.value = event.nativeEvent.layout.width;
  };

  const showThumb = () => {
    'worklet';
    thumbOpacity.value = withTiming(1, { duration: 200 });
  };

  const hideThumbWithDelay = () => {
    'worklet';
    thumbOpacity.value = withDelay(3000, withTiming(0, { duration: 300 }));
  };

  const pan = Gesture.Pan()
    .onBegin(() => {
      showThumb();
      if (onSlidingStart) {
        scheduleOnRN(onSlidingStart);
      }
    })
    .onUpdate((event) => {
      const width = trackWidth.value;
      if (width <= 0) return;
      const clampedX = Math.min(Math.max(event.x, 0), width);
      const ratio = clampedX / width;
      let nextValue = minValue.value + ratio * (maxValue.value - minValue.value);

      if (stepValue.value > 0) {
        nextValue = Math.round((nextValue - minValue.value) / stepValue.value) * stepValue.value + minValue.value;
      }

      nextValue = Math.min(Math.max(nextValue, minValue.value), maxValue.value);
      const nextProgress = maxValue.value <= minValue.value
        ? 0
        : Math.min(Math.max((nextValue - minValue.value) / (maxValue.value - minValue.value), 0), 1);

      progress.value = nextProgress;
      if (onValueChange) {
        scheduleOnRN(onValueChange, nextValue);
      }
    })
    .onEnd((event) => {
      const width = trackWidth.value;
      if (width <= 0) return;

      const clampedX = Math.min(Math.max(event.x, 0), width);
      const ratio = clampedX / width;
      let nextValue = minValue.value + ratio * (maxValue.value - minValue.value);

      if (stepValue.value > 0) {
        nextValue = Math.round((nextValue - minValue.value) / stepValue.value) * stepValue.value + minValue.value;
      }

      nextValue = Math.min(Math.max(nextValue, minValue.value), maxValue.value);
      const nextProgress = maxValue.value <= minValue.value
        ? 0
        : Math.min(Math.max((nextValue - minValue.value) / (maxValue.value - minValue.value), 0), 1);

      progress.value = nextProgress;

      if (onSlidingComplete) {
        scheduleOnRN(onSlidingComplete, nextValue);
      }

      hideThumbWithDelay();
    });

  const fillStyle = useAnimatedStyle(() => ({
    width: trackWidth.value * progress.value,
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    opacity: thumbOpacity.value,
    transform: [
      {
        translateX: trackWidth.value * progress.value - thumbSizeValue.value / 2,
      },
    ],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.container, { height }, style]} onLayout={onLayout}>
        <View
          pointerEvents="none"
          style={[
            styles.track,
            { height: trackHeight, backgroundColor: maximumTrackTintColor },
          ]}
        >
          <Animated.View
            style={[
              styles.fill,
              { backgroundColor: minimumTrackTintColor },
              fillStyle,
            ]}
          />
        </View>
        <Animated.View
          style={[
            styles.thumb,
            {
              width: thumbSize,
              height: thumbSize,
              borderRadius: thumbSize / 2,
              backgroundColor: thumbTintColor,
              marginTop: -thumbSize / 2,
            },
            thumbStyle,
          ]}
        />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
  },
  track: {
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  thumb: {
    position: 'absolute',
    top: '50%',
  },
});
