import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '../../src/navigation/NavigationContext';
import { colors, radius, spacing, typography } from '../../src/theme';


interface LeaderboardEntry {
    uid: string;
    displayName: string;
    photoURL?: string;
    wpm: number;
    accuracy: number;
    rank?: number;
}

import { useReaderStore } from '../../src/store/readerStore';
import { ChallengeContent } from '../../src/types/challenge';
import WagerModal from '../components/WagerModal';

export default function ChallengesScreen() {
    const { navigate } = useNavigation();
    const [challenge, setChallenge] = useState<{ id: string, content: ChallengeContent } | null>(null);
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(false);
    const [wagerModalVisible, setWagerModalVisible] = useState(false);
    const setTextSession = useReaderStore(state => state.setTextSession);

    const handleOpenFriends = () => {
        // Friends page not available in simplified navigation - could show alert
        alert('Friends feature coming soon!');
    };

    const handleStartPress = () => {
        if (challenge) {
            setWagerModalVisible(true);
        }
    };

    const handleWagerConfirm = (targetWpm: number) => {
        if (!challenge) return;
        setWagerModalVisible(false);

        // Initialize reader session
        setTextSession(challenge.content.text, {
            title: challenge.content.title,
            challenge: {
                id: challenge.id,
                questions: challenge.content.questions,
                targetWpm: targetWpm
            }
        });

        navigate('reader');
    };

    const renderLeaderboardItem = ({ item }: { item: LeaderboardEntry }) => {
        return (
            <View style={[styles.rankItem, styles.myRankItem]}>
                <Text style={styles.rankNumber}>{item.rank}</Text>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.displayName[0]}</Text>
                </View>
                <View style={styles.rankInfo}>
                    <Text style={styles.rankName}>{item.displayName}</Text>
                    <Text style={styles.rankStats}>{item.wpm} WPM • {item.accuracy}% Acc</Text>
                </View>
                {item.rank === 1 && <Ionicons name="trophy" size={20} color="#FFD700" />}
                {item.rank === 2 && <Ionicons name="trophy" size={20} color="#C0C0C0" />}
                {item.rank === 3 && <Ionicons name="trophy" size={20} color="#CD7F32" />}
            </View>
        );
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.center]}>
                <ActivityIndicator color={colors.ink} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Challenges</Text>
                <TouchableOpacity onPress={handleOpenFriends} style={styles.iconButton}>
                    <Ionicons name="people-outline" size={24} color={colors.ink} />
                </TouchableOpacity>
            </View>

            <View style={styles.content}>
                {challenge && (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>{challenge.content.title}</Text>
                        <Text style={styles.cardSubtitle}>{challenge.content.subtitle}</Text>
                        <View style={styles.actionRow}>
                            <TouchableOpacity style={styles.button} onPress={handleStartPress}>
                                <Text style={styles.buttonText}>Start</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                <Text style={styles.sectionTitle}>Leaderboard</Text>
                <View style={styles.leaderboardContainer}>
                    <FlatList
                        data={leaderboard}
                        renderItem={renderLeaderboardItem}
                        keyExtractor={item => item.uid}
                        scrollEnabled={false}
                        ListEmptyComponent={<Text style={styles.emptyText}>No results yet. Be the first!</Text>}
                    />
                </View>
            </View>
            <WagerModal
                visible={wagerModalVisible}
                onClose={() => setWagerModalVisible(false)}
                onStartConfirm={handleWagerConfirm}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: 60, // Safe area approximate
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.xl,
    },
    title: {
        ...typography.h2,
        color: colors.ink,
    },
    iconButton: {
        padding: spacing.sm,
    },
    content: {
        paddingHorizontal: spacing.lg,
    },
    card: {
        backgroundColor: colors.surface,
        padding: spacing.lg,
        borderRadius: radius.lg,
        ...(Platform.OS === 'web'
            ? { boxShadow: '0px 2px 8px rgba(0,0,0,0.05)' }
            : {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
                elevation: 2,
            }),
        marginBottom: spacing.xl,
    },
    cardTitle: {
        ...typography.h3,
        color: colors.ink,
        marginBottom: spacing.xs,
    },
    cardSubtitle: {
        ...typography.body,
        color: colors.mutedInk,
        marginBottom: spacing.lg,
    },
    actionRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
    },
    button: {
        backgroundColor: colors.accent,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.md,
    },
    buttonText: {
        ...typography.body,
        fontWeight: 'bold',
        color: colors.surface,
    },
    sectionTitle: {
        ...typography.h3,
        color: colors.ink,
        marginBottom: spacing.md,
    },
    leaderboardContainer: {
        backgroundColor: colors.surface,
        padding: spacing.lg,
        borderRadius: radius.lg,
        minHeight: 200,
    },
    emptyText: {
        ...typography.body,
        color: colors.mutedInk,
        textAlign: 'center',
        marginTop: spacing.xl,
    },
    center: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    rankItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.stroke,
    },
    myRankItem: {
        backgroundColor: colors.surfaceAlt,
        marginHorizontal: -spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
    },
    rankNumber: {
        width: 30,
        ...typography.h3,
        color: colors.mutedInk,
        textAlign: 'center',
        marginRight: spacing.sm,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.accent,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    avatarText: {
        ...typography.body,
        color: colors.surface,
        fontWeight: 'bold',
    },
    rankInfo: {
        flex: 1,
    },
    rankName: {
        ...typography.body,
        fontWeight: 'bold',
        color: colors.ink,
    },
    rankStats: {
        ...typography.caption,
        color: colors.mutedInk,
    },
});
