import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { equalTo, get, onValue, orderByChild, query, ref, remove, set } from 'firebase/database';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../src/context/auth';
import { db } from '../src/firebase/firebase';
import { colors, radius, spacing, typography } from '../src/theme';

interface UserProfile {
    uid: string;
    username: string;
    displayName: string;
    photoURL?: string;
}

export default function FriendsScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const [searchQuery, setSearchQuery] = useState('');

    const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
    const [friends, setFriends] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(false);
    const [searching, setSearching] = useState(false);

    useEffect(() => {
        if (!user) return;

        const friendsRef = ref(db, `friends/${user.uid}`);
        const unsubscribe = onValue(friendsRef, async (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const friendIds = Object.keys(data);
                const friendsData: UserProfile[] = [];

                // Fetch details for each friend
                for (const friendId of friendIds) {
                    const userRef = ref(db, `users/${friendId}`);
                    const userSnapshot = await get(userRef);
                    if (userSnapshot.exists()) {
                        friendsData.push({ uid: friendId, ...userSnapshot.val() });
                    }
                }
                setFriends(friendsData);
            } else {
                setFriends([]);
            }
        });

        return () => unsubscribe();
    }, [user]);

    const handleBack = () => {
        router.back();
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setSearching(true);
        setSearchResults([]);

        try {
            const usersRef = ref(db, 'users');
            const q = query(usersRef, orderByChild('username'), equalTo(searchQuery.trim()));
            const snapshot = await get(q);

            if (snapshot.exists()) {
                const results: UserProfile[] = [];
                snapshot.forEach((child) => {
                    const userData = child.val();
                    // Don't show self
                    if (child.key !== user?.uid) {
                        results.push({ uid: child.key!, ...userData });
                    }
                });
                setSearchResults(results);
            } else {
                Alert.alert('No user found', `No user found with username "${searchQuery}"`);
            }
        } catch (error: any) {
            console.error("Search error:", error);
            Alert.alert('Error', error.message);
        } finally {
            setSearching(false);
        }
    };

    const addFriend = async (friendUid: string) => {
        if (!user) return;
        try {
            await set(ref(db, `friends/${user.uid}/${friendUid}`), true);
            Alert.alert('Success', 'Friend added!');
            setSearchResults([]);
            setSearchQuery('');
        } catch (error: any) {
            Alert.alert('Error', 'Could not add friend: ' + error.message);
        }
    };

    const removeFriend = async (friendUid: string) => {
        if (!user) return;
        Alert.alert(
            "Remove Friend",
            "Are you sure you want to remove this friend?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Remove",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await remove(ref(db, `friends/${user.uid}/${friendUid}`));
                        } catch (error: any) {
                            Alert.alert('Error', 'Could not remove friend: ' + error.message);
                        }
                    }
                }
            ]
        );
    };

    const isFriend = (uid: string) => {
        return friends.some(f => f.uid === uid);
    };

    const renderFriendItem = ({ item }: { item: UserProfile }) => (
        <View style={styles.friendItem}>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.displayName ? item.displayName[0].toUpperCase() : '?'}</Text>
            </View>
            <View style={styles.friendInfo}>
                <Text style={styles.friendName}>{item.displayName}</Text>
                <Text style={styles.friendUsername}>@{item.username}</Text>
            </View>
            <TouchableOpacity onPress={() => removeFriend(item.uid)}>
                <Ionicons name="close-circle-outline" size={24} color={colors.mutedInk} />
            </TouchableOpacity>
        </View>
    );

    const renderSearchItem = ({ item }: { item: UserProfile }) => {
        const alreadyFriend = isFriend(item.uid);
        return (
            <View style={styles.friendItem}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.displayName ? item.displayName[0].toUpperCase() : '?'}</Text>
                </View>
                <View style={styles.friendInfo}>
                    <Text style={styles.friendName}>{item.displayName}</Text>
                    <Text style={styles.friendUsername}>@{item.username}</Text>
                </View>
                {!alreadyFriend ? (
                    <TouchableOpacity onPress={() => addFriend(item.uid)} style={styles.addButton}>
                        <Text style={styles.addButtonText}>Add</Text>
                    </TouchableOpacity>
                ) : (
                    <Text style={styles.alreadyFriendText}>Added</Text>
                )}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={handleBack} style={styles.iconButton}>
                    <Ionicons name="arrow-back" size={24} color={colors.ink} />
                </TouchableOpacity>
                <Text style={styles.title}>Friends</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.content}>
                <View style={styles.searchContainer}>
                    <Ionicons name="search" size={20} color={colors.mutedInk} style={styles.searchIcon} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search username..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholderTextColor={colors.mutedInk}
                        returnKeyType="search"
                        onSubmitEditing={handleSearch}
                        autoCapitalize="none"
                    />
                    {searching && <ActivityIndicator size="small" color={colors.ink} />}
                </View>

                {searchResults.length > 0 && (
                    <View style={styles.searchResults}>
                        <Text style={styles.sectionTitle}>Search Results</Text>
                        <FlatList
                            data={searchResults}
                            renderItem={renderSearchItem}
                            keyExtractor={item => item.uid}
                            scrollEnabled={false}
                        />
                        <View style={styles.divider} />
                    </View>
                )}

                <Text style={styles.sectionTitle}>My Friends</Text>
                <FlatList
                    data={friends}
                    renderItem={renderFriendItem}
                    keyExtractor={item => item.uid}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={loading ? <ActivityIndicator /> : <Text style={styles.emptyText}>No friends yet.</Text>}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: 60,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.md,
    },
    title: {
        ...typography.h2,
        color: colors.ink,
    },
    iconButton: {
        padding: spacing.sm,
        marginLeft: -spacing.sm,
    },
    content: {
        flex: 1,
        paddingHorizontal: spacing.lg,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        marginBottom: spacing.xl,
        borderWidth: 1,
        borderColor: colors.stroke,
    },
    searchIcon: {
        marginRight: spacing.sm,
    },
    searchInput: {
        flex: 1,
        ...typography.body,
        color: colors.ink,
        height: 40,
    },
    sectionTitle: {
        ...typography.h3,
        color: colors.ink,
        marginBottom: spacing.md,
    },
    listContent: {
        paddingBottom: spacing.xl,
    },
    friendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        padding: spacing.md,
        borderRadius: radius.md,
        marginBottom: spacing.sm,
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
    friendInfo: {
        flex: 1,
    },
    friendName: {
        ...typography.body,
        fontWeight: 'bold',
        color: colors.ink,
    },
    friendUsername: {
        ...typography.caption,
        color: colors.mutedInk,
    },
    emptyText: {
        ...typography.body,
        color: colors.mutedInk,
        textAlign: 'center',
        marginTop: spacing.xl,
    },
    searchResults: {
        marginBottom: spacing.lg,
    },
    divider: {
        height: 1,
        backgroundColor: colors.stroke,
        marginVertical: spacing.md,
    },
    addButton: {
        backgroundColor: colors.accent,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: radius.sm,
    },
    addButtonText: {
        ...typography.caption,
        color: colors.surface,
        fontWeight: 'bold',
    },
    alreadyFriendText: {
        ...typography.caption,
        color: colors.mutedInk,
    },
});
