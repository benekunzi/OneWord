import { StyleSheet, Text, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../../src/components/Backdrop';
import { useReaderStore } from '../../src/store/readerStore';
import { colors, fonts, radius, spacing } from '../../src/theme';

export default function LibraryScreen() {
  const sessions = useReaderStore((state) => state.sessions);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 40 }]}>
      <Backdrop />
      <Text style={styles.title}>Library</Text>
      {sessions.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>No saved sessions yet</Text>
          <Text style={styles.cardBody}>
            Paste text in Try to create a session. Try Mode is not saved.
          </Text>
        </View>
      ) : (
        <View style={styles.card}>
          {sessions.map((session: any) => (
            <View key={session.id} style={styles.sessionRow}>
              <Text style={styles.sessionTitle}>{session.title}</Text>
              <Text style={styles.sessionMeta}>
                {session.words.length} words
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    backgroundColor: colors.background,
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
  cardTitle: {
    fontFamily: fonts.mono,
    color: colors.ink,
  },
  cardBody: {
    color: colors.mutedInk,
  },
  sessionRow: {
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    paddingBottom: spacing.sm,
    marginBottom: spacing.sm,
  },
  sessionTitle: {
    fontFamily: fonts.mono,
    color: colors.ink,
  },
  sessionMeta: {
    color: colors.mutedInk,
  },
});
