import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { get, ref } from 'firebase/database';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../src/context/auth';
import { db } from '../../src/firebase/firebase';
import { colors, radius, spacing, typography } from '../../src/theme';


interface LeaderboardEntry {
    uid: string;
    displayName: string;
    photoURL?: string;
    wpm: number;
    accuracy: number;
    rank?: number;
}

import { challengeService } from '../../src/services/challengeService';
import { useReaderStore } from '../../src/store/readerStore';
import { ChallengeContent } from '../../src/types/challenge';
import WagerModal from '../components/WagerModal';

export default function ChallengesScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [challenge, setChallenge] = useState<{ id: string, content: ChallengeContent } | null>(null);
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [wagerModalVisible, setWagerModalVisible] = useState(false);
    const setTextSession = useReaderStore(state => state.setTextSession);

    useEffect(() => {
        if (!user) return;
        fetchData();
    }, [user]);

    const fetchData = async () => {
        setLoading(true);
        try {
            // 1. Get Active Challenge
            const active = await challengeService.getActiveChallenge('en');
            if (active) {
                setChallenge(active);
            } else {
                // Fallback or empty state
                console.log("No active challenge found");
            }

            // 2. Get Friends
            const friendsSnapshot = await get(ref(db, `friends/${user?.uid}`));
            const friendIds = friendsSnapshot.exists() ? Object.keys(friendsSnapshot.val()) : [];

            // Include self
            const participantIds = [user!.uid, ...friendIds];

            // 3. Fetch Results for Participants
            const entries: LeaderboardEntry[] = [];

            if (challenge) {
                for (const uid of participantIds) {
                    const resultSnapshot = await get(ref(db, `results/${challenge.id}/${uid}`));
                    if (resultSnapshot.exists()) {
                        const resultData = resultSnapshot.val(); // { wpm, accuracy }

                        // Fetch user info (optimize by caching or already having it?)
                        // fetching again for simplicity
                        const userSnapshot = await get(ref(db, `users/${uid}`));
                        if (userSnapshot.exists()) {
                            const userData = userSnapshot.val();
                            entries.push({
                                uid,
                                displayName: userData.displayName || 'Unknown',
                                photoURL: userData.photoURL,
                                wpm: resultData.wpm,
                                accuracy: resultData.accuracy
                            });
                        }
                    }
                }

                // 4. Sort by WPM desc
                entries.sort((a, b) => b.wpm - a.wpm);

                // Assign ranks
                entries.forEach((entry, index) => entry.rank = index + 1);

                setLeaderboard(entries);
            }

            setLoading(false);
        } catch (error) {
            console.error("Error fetching challenge data:", error);
        }
    };

    const handleOpenFriends = () => {
        router.push('/friends');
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

        router.push('/reader');
    };

    const renderLeaderboardItem = ({ item }: { item: LeaderboardEntry }) => {
        const isMe = item.uid === user?.uid;
        return (
            <View style={[styles.rankItem, isMe && styles.myRankItem]}>
                <Text style={styles.rankNumber}>{item.rank}</Text>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.displayName[0]}</Text>
                </View>
                <View style={styles.rankInfo}>
                    <Text style={styles.rankName}>{isMe ? 'You' : item.displayName}</Text>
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
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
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
