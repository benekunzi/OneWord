import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { splitWordByOrp } from '../engine/orp';
import { colors, fonts } from '../theme';

type ORPWordProps = {
  word: string;
  fontSize?: number;
  highlightColor?: string;
  showGuide?: boolean;
};

export function ORPWord({
  word,
  fontSize = 56,
  highlightColor = colors.accent,
  showGuide = true,
}: ORPWordProps) {
  const segments = useMemo(() => splitWordByOrp(word), [word]);
  const [containerWidth, setContainerWidth] = useState(0);
  const [focusWidth, setFocusWidth] = useState(0);
  const fallbackAxis = Math.round(fontSize * 2.4);
  const axisX = containerWidth ? containerWidth / 2 : fallbackAxis;
  const focusBoxWidth = focusWidth || Math.round(fontSize * 0.45);
  const leftWidth = Math.max(0, Math.round(axisX - focusBoxWidth / 2));
  const rightWidth = Math.max(
    0,
    Math.round((containerWidth || axisX * 2) - leftWidth - focusBoxWidth)
  );

  return (
    <View
      style={styles.container}
      onLayout={(event) => setContainerWidth(event.nativeEvent.layout.width)}
    >
      {showGuide ? (
        <View
          pointerEvents="none"
          style={[
            styles.guide,
            { left: axisX, height: fontSize * 1.2 },
          ]}
        />
      ) : null}
      <View style={styles.wordRow}>
        <Text
          style={[
            styles.text,
            { fontSize, width: leftWidth, textAlign: 'right' },
          ]}
        >
          {segments.left}
        </Text>
        <Text
          onLayout={(event) => {
            const next = Math.round(event.nativeEvent.layout.width);
            if (next && next !== focusWidth) {
              setFocusWidth(next);
            }
          }}
          style={[
            styles.text,
            {
              fontSize,
              color: highlightColor,
            },
          ]}
        >
          {segments.focus}
        </Text>
        <Text
          style={[
            styles.text,
            { fontSize, width: rightWidth, textAlign: 'left' },
          ]}
        >
          {segments.right}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  guide: {
    position: 'absolute',
    width: 1,
    backgroundColor: colors.guide,
    opacity: 0.8,
    transform: [{ translateX: -0.5 }],
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    width: '100%',
  },
  text: {
    fontFamily: fonts.display,
    color: colors.ink,
    letterSpacing: 0,
  },
});
