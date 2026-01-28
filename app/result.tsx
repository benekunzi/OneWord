import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Platform, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Backdrop } from '../src/components/Backdrop';
import { colors, radius, spacing, typography } from '../src/theme';

export default function ResultScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();

    // Parse params (they come as strings)
    const wpm = Number(params.wpm) || 0;
    const accuracy = Number(params.accuracy) || 0;
    const score = Math.round(wpm * (accuracy / 100));
    const passed = params.passed === 'true';

    const handleShare = async () => {
        try {
            await Share.share({
                message: `I just scored ${score} points in the OneWord Weekly Challenge! Can you beat my ${wpm} WPM?`,
            });
        } catch (error) {
            console.error(error);
        }
    };

    const handleDone = () => {
        router.replace('/(tabs)/challenges');
    };

    return (
        <View style={styles.container}>
            <Backdrop />
            <View style={styles.content}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Challenge Complete</Text>
                </View>

                <View style={styles.scoreCard}>
                    <Text style={styles.scoreLabel}>Final Score</Text>
                    <Text style={styles.scoreValue}>{score}</Text>

                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{wpm}</Text>
                            <Text style={styles.statLabel}>WPM</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{accuracy}%</Text>
                            <Text style={styles.statLabel}>Accuracy</Text>
                        </View>
                    </View>
                </View>

                {passed ? (
                    <View style={styles.messageBox}>
                        <Ionicons name="checkmark-circle" size={48} color={colors.accent} />
                        <Text style={styles.messageTitle}>Great Job!</Text>
                        <Text style={styles.messageBody}>You successfully completed the challenge. Check the leaderboard to see where you stand.</Text>
                    </View>
                ) : (
                    <View style={styles.messageBox}>
                        <Ionicons name="close-circle" size={48} color='#D32F2F' />
                        <Text style={styles.messageTitle}>Challenge Failed</Text>
                        <Text style={styles.messageBody}>Accuracy too low. Minimum 70% required to qualify.</Text>
                    </View>
                )}

                <View style={styles.actions}>
                    <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
                        <Ionicons name="share-outline" size={20} color={colors.ink} />
                        <Text style={styles.shareButtonText}>Share Result</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.doneButton} onPress={handleDone}>
                        <Text style={styles.doneButtonText}>Done</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    content: {
        flex: 1,
        padding: spacing.lg,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        marginBottom: spacing.xl,
    },
    headerTitle: {
        ...typography.h2,
        color: colors.ink,
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    scoreCard: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.xl,
        alignItems: 'center',
        width: '100%',
        maxWidth: 340,
        ...(Platform.OS === 'web'
            ? { boxShadow: '0px 4px 12px rgba(0,0,0,0.1)' }
            : {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
                elevation: 4,
            }),
        marginBottom: spacing.xl,
    },
    scoreLabel: {
        ...typography.caption,
        color: colors.mutedInk,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: spacing.xs,
    },
    scoreValue: {
        ...typography.h1,
        fontSize: 64,
        lineHeight: 72,
        color: colors.accent,
        marginBottom: spacing.lg,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        justifyContent: 'space-around',
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        ...typography.h2,
        color: colors.ink,
    },
    statLabel: {
        ...typography.caption,
        color: colors.mutedInk,
    },
    divider: {
        width: 1,
        height: 40,
        backgroundColor: colors.stroke,
    },
    messageBox: {
        alignItems: 'center',
        marginBottom: spacing.xl * 2,
        paddingHorizontal: spacing.lg,
    },
    messageTitle: {
        ...typography.h2,
        color: colors.ink,
        marginTop: spacing.sm,
        marginBottom: spacing.xs,
    },
    messageBody: {
        ...typography.body,
        color: colors.mutedInk,
        textAlign: 'center',
    },
    actions: {
        width: '100%',
        maxWidth: 340,
        gap: spacing.md,
    },
    shareButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.stroke,
        backgroundColor: colors.surface,
        gap: spacing.sm,
    },
    shareButtonText: {
        ...typography.body,
        fontWeight: 'bold',
        color: colors.ink,
    },
    doneButton: {
        backgroundColor: colors.ink,
        padding: spacing.md,
        borderRadius: radius.lg,
        alignItems: 'center',
    },
    doneButtonText: {
        ...typography.body,
        fontWeight: 'bold',
        color: colors.surface,
    },
});
