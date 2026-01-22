import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View
} from 'react-native';

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../../src/components/Backdrop';
import { ReanimatedSlider } from '../../src/components/ReanimatedSlider';
import { auth } from '../../src/firebase/firebase';
import { useReaderStore } from '../../src/store/readerStore';
import { colors, fonts, radius, spacing, typography } from '../../src/theme';

export default function SettingsScreen() {
  const settings = useReaderStore((state: any) => state.settings);
  const setDefaultWpm = useReaderStore((state: any) => state.setDefaultWpm);
  const updatePauses = useReaderStore((state: any) => state.updatePauses);
  const setShowOrpGuide = useReaderStore((state: any) => state.setShowOrpGuide);
  const insets = useSafeAreaInsets();

  return (
    <GestureHandlerRootView style={[styles.container, { paddingTop: insets.top }]}>
      <Backdrop />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Settings</Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Reading speed</Text>
          <View style={styles.sliderLabelRow}>
            <Text style={styles.sliderLabel}>Default WPM</Text>
            <Text style={styles.sliderValue}>{settings.defaultWpm} WPM</Text>
          </View>
          <ReanimatedSlider
            minimumValue={200}
            maximumValue={800}
            step={10}
            value={settings.defaultWpm}
            onValueChange={(value) => setDefaultWpm(value)}
            onSlidingComplete={(value) => setDefaultWpm(value)}
            minimumTrackTintColor={colors.accent}
            maximumTrackTintColor={colors.stroke}
            thumbTintColor={colors.accent}
            height={28}
            trackHeight={5}
            thumbSize={18}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pauses</Text>
          <SettingRow
            label="Punctuation multiplier"
            value={settings.pauses.punctuationMultiplier}
            onDecrease={() =>
              updatePauses({
                punctuationMultiplier: Math.max(
                  1,
                  Number((settings.pauses.punctuationMultiplier - 0.1).toFixed(2))
                ),
              })
            }
            onIncrease={() =>
              updatePauses({
                punctuationMultiplier: Math.min(
                  3,
                  Number((settings.pauses.punctuationMultiplier + 0.1).toFixed(2))
                ),
              })
            }
          />
          <SettingRow
            label="Paragraph multiplier"
            value={settings.pauses.paragraphMultiplier}
            onDecrease={() =>
              updatePauses({
                paragraphMultiplier: Math.max(
                  1,
                  Number((settings.pauses.paragraphMultiplier - 0.1).toFixed(2))
                ),
              })
            }
            onIncrease={() =>
              updatePauses({
                paragraphMultiplier: Math.min(
                  4,
                  Number((settings.pauses.paragraphMultiplier + 0.1).toFixed(2))
                ),
              })
            }
          />
          <SettingRow
            label="Sentence start slowdown"
            value={settings.pauses.sentenceStartMultiplier}
            onDecrease={() =>
              updatePauses({
                sentenceStartMultiplier: Math.max(
                  1,
                  Number((settings.pauses.sentenceStartMultiplier - 0.05).toFixed(2))
                ),
              })
            }
            onIncrease={() =>
              updatePauses({
                sentenceStartMultiplier: Math.min(
                  2,
                  Number((settings.pauses.sentenceStartMultiplier + 0.05).toFixed(2))
                ),
              })
            }
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Enable sentence slowdown</Text>
            <Switch
              value={settings.pauses.enableSentenceStartSlowdown}
              onValueChange={(value) =>
                updatePauses({ enableSentenceStartSlowdown: value })
              }
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>ORP display</Text>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Show guide line</Text>
            <Switch
              value={settings.showOrpGuide}
              onValueChange={setShowOrpGuide}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Account</Text>
          <Pressable style={styles.logoutButton} onPress={() => auth.signOut()}>
            <Text style={styles.logoutText}>Log Out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </GestureHandlerRootView>
  );
}

type SettingRowProps = {
  label: string;
  value: number;
  onDecrease: () => void;
  onIncrease: () => void;
};

function SettingRow({ label, value, onDecrease, onIncrease }: SettingRowProps) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable style={styles.stepperButton} onPress={onDecrease}>
          <Text style={styles.stepperText}>-</Text>
        </Pressable>
        <Text style={styles.stepperValue}>{value.toFixed(2)}</Text>
        <Pressable style={styles.stepperButton} onPress={onIncrease}>
          <Text style={styles.stepperText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 26,
    color: colors.ink,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.stroke,
    gap: spacing.md,
  },
  sectionTitle: {
    fontFamily: fonts.mono,
    color: colors.mutedInk,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sliderLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sliderLabel: {
    fontFamily: fonts.mono,
    color: colors.mutedInk,
  },
  sliderValue: {
    fontFamily: fonts.mono,
    color: colors.ink,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingLabel: {
    color: colors.ink,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepperButton: {
    borderWidth: 1,
    borderColor: colors.stroke,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    backgroundColor: colors.surfaceAlt,
  },
  stepperText: {
    fontFamily: fonts.mono,
    color: colors.ink,
  },
  stepperValue: {
    fontFamily: fonts.mono,
    color: colors.ink,
    minWidth: 46,
    textAlign: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    color: colors.ink,
  },
  logoutButton: {
    backgroundColor: colors.surfaceAlt,
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  logoutText: {
    ...typography.body,
    fontWeight: 'bold',
    color: colors.accent,
  },
});
