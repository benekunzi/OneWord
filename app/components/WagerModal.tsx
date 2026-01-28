import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../src/theme';

interface WagerModalProps {
    visible: boolean;
    onClose: () => void;
    onStartConfirm: (wpm: number) => void;
    baseWpm?: number;
}

export default function WagerModal({ visible, onClose, onStartConfirm, baseWpm = 300 }: WagerModalProps) {
    const [selectedWpm, setSelectedWpm] = useState(500);

    const difficultyLevels = [
        { label: 'Safe', wpm: 300, multiplier: '1x', color: '#4CAF50' },
        { label: 'Risk', wpm: 500, multiplier: '2x', color: colors.accent },
        { label: 'Legend', wpm: 800, multiplier: '4x', color: '#F44336' },
    ];

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.modalContainer}>
                    <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                        <Ionicons name="close" size={24} color={colors.mutedInk} />
                    </TouchableOpacity>

                    <Text style={styles.title}>Place Your Wager</Text>
                    <Text style={styles.subtitle}>
                        Faster speed = Higher score.{'\n'}But you MUST pass the quiz.
                    </Text>

                    <View style={styles.cardsContainer}>
                        {difficultyLevels.map((level) => {
                            const isSelected = selectedWpm === level.wpm;
                            return (
                                <TouchableOpacity
                                    key={level.wpm}
                                    style={[
                                        styles.card,
                                        isSelected && styles.selectedCard,
                                        isSelected && { borderColor: level.color }
                                    ]}
                                    onPress={() => setSelectedWpm(level.wpm)}
                                >
                                    <Text style={[styles.cardTitle, { color: level.color }]}>{level.label}</Text>
                                    <Text style={styles.wpmText}>{level.wpm}</Text>
                                    <Text style={styles.unitText}>WPM</Text>
                                    <View style={[styles.badge, { backgroundColor: level.color }]}>
                                        <Text style={styles.badgeText}>{level.multiplier}</Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <View style={styles.infoBox}>
                        <Text style={styles.infoTitle}>Potential Score</Text>
                        <Text style={styles.infoValue}>~{selectedWpm} pts</Text>
                    </View>

                    <TouchableOpacity
                        style={styles.startButton}
                        onPress={() => onStartConfirm(selectedWpm)}
                    >
                        <Text style={styles.startButtonText}>Start Challenge</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: colors.background,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: spacing.lg,
        paddingBottom: 40,
        minHeight: 450,
    },
    closeButton: {
        alignSelf: 'flex-end',
        padding: spacing.sm,
    },
    title: {
        ...typography.h2,
        color: colors.ink,
        textAlign: 'center',
        marginBottom: spacing.xs,
    },
    subtitle: {
        ...typography.body,
        color: colors.mutedInk,
        textAlign: 'center',
        marginBottom: spacing.xl,
    },
    cardsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.xl,
    },
    card: {
        flex: 1,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.md,
        alignItems: 'center',
        marginHorizontal: spacing.xs,
        borderWidth: 2,
        borderColor: 'transparent',
        ...(Platform.OS === 'web'
            ? { boxShadow: '0px 2px 4px rgba(0,0,0,0.1)' }
            : {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 2,
            }),
    },
    selectedCard: {
        backgroundColor: colors.surfaceAlt,
    },
    cardTitle: {
        ...typography.body,
        fontWeight: 'bold',
        marginBottom: spacing.xs,
    },
    wpmText: {
        ...typography.h2,
        color: colors.ink,
    },
    unitText: {
        ...typography.caption,
        color: colors.mutedInk,
        marginBottom: spacing.md,
    },
    badge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radius.sm,
    },
    badgeText: {
        ...typography.caption,
        color: '#fff',
        fontWeight: 'bold',
    },
    infoBox: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    infoTitle: {
        ...typography.caption,
        color: colors.mutedInk,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    infoValue: {
        ...typography.h1,
        color: colors.ink,
        fontSize: 32,
    },
    startButton: {
        backgroundColor: colors.accent,
        paddingVertical: spacing.md,
        borderRadius: radius.lg,
        alignItems: 'center',
    },
    startButtonText: {
        ...typography.body,
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 18,
    },
});
