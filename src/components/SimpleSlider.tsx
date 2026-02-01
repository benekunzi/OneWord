import { useEffect, useRef, useState } from 'react';
import {
    PanResponder,
    StyleSheet,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

type SimpleSliderProps = {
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

export function SimpleSlider({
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
}: SimpleSliderProps) {
    const [trackWidth, setTrackWidth] = useState(0);
    const [progress, setProgress] = useState(getProgress(value, minimumValue, maximumValue));
    const [showThumb, setShowThumb] = useState(true);
    const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const trackRef = useRef<View>(null);

    useEffect(() => {
        const stepped = applyStep(value, step, minimumValue, maximumValue);
        setProgress(getProgress(stepped, minimumValue, maximumValue));
    }, [value, minimumValue, maximumValue, step]);

    useEffect(() => {
        // Show thumb initially, then hide after 3 seconds
        setShowThumb(true);
        const timeout = setTimeout(() => {
            setShowThumb(false);
        }, 3000);

        return () => clearTimeout(timeout);
    }, []);

    const updateValue = (locationX: number) => {
        if (trackWidth <= 0) return;

        const clampedX = clamp(locationX, 0, trackWidth);
        const ratio = clampedX / trackWidth;
        let nextValue = minimumValue + ratio * (maximumValue - minimumValue);

        if (step && step > 0) {
            nextValue = applyStep(nextValue, step, minimumValue, maximumValue);
        }

        const nextProgress = getProgress(nextValue, minimumValue, maximumValue);
        setProgress(nextProgress);
        return nextValue;
    };

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: (event) => {
                setShowThumb(true);
                if (hideTimeoutRef.current) {
                    clearTimeout(hideTimeoutRef.current);
                }
                onSlidingStart?.();
                const nextValue = updateValue(event.nativeEvent.locationX);
                if (nextValue !== undefined) {
                    onValueChange?.(nextValue);
                }
            },
            onPanResponderMove: (event) => {
                const nextValue = updateValue(event.nativeEvent.locationX);
                if (nextValue !== undefined) {
                    onValueChange?.(nextValue);
                }
            },
            onPanResponderRelease: (event) => {
                const nextValue = updateValue(event.nativeEvent.locationX);
                if (nextValue !== undefined) {
                    onSlidingComplete?.(nextValue);
                }
                hideTimeoutRef.current = setTimeout(() => {
                    setShowThumb(false);
                }, 3000);
            },
        })
    ).current;

    const onLayout = (event: any) => {
        setTrackWidth(event.nativeEvent.layout.width);
    };

    const fillWidth = trackWidth * progress;
    const thumbPosition = trackWidth * progress - thumbSize / 2;

    return (
        <View
            ref={trackRef}
            style={[styles.container, { height }, style]}
            onLayout={onLayout}
            {...panResponder.panHandlers}
        >
            <View
                pointerEvents="none"
                style={[
                    styles.track,
                    { height: trackHeight, backgroundColor: maximumTrackTintColor },
                ]}
            >
                <View
                    style={[
                        styles.fill,
                        { backgroundColor: minimumTrackTintColor, width: fillWidth },
                    ]}
                />
            </View>
            <View
                style={[
                    styles.thumb,
                    {
                        width: thumbSize,
                        height: thumbSize,
                        borderRadius: thumbSize / 2,
                        backgroundColor: thumbTintColor,
                        marginTop: -thumbSize / 2,
                        transform: [{ translateX: thumbPosition }],
                        opacity: showThumb ? 1 : 0,
                    },
                ]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        cursor: 'pointer',
    } as any,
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
        transition: 'opacity 0.3s',
    } as any,
});
