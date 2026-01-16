import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';

export function Backdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.sun} />
      <View style={styles.orb} />
      <View style={styles.sheen} />
    </View>
  );
}

const styles = StyleSheet.create({
  sun: {
    position: 'absolute',
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: colors.accentSoft,
    opacity: 0.35,
    top: -140,
    right: -120,
  },
  orb: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.surfaceAlt,
    opacity: 0.6,
    bottom: -140,
    left: -80,
  },
  sheen: {
    position: 'absolute',
    height: 220,
    width: 220,
    borderRadius: 110,
    backgroundColor: colors.surface,
    opacity: 0.7,
    top: 120,
    left: -110,
  },
});
