import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing, typography } from '../src/theme';

interface UserProfile {
    uid: string;
    username: string;
    displayName: string;
    photoURL?: string;
}

export default function FriendsScreen() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');

    const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
    const [friends, setFriends] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(false);
    const [searching, setSearching] = useState(false);

    const handleBack = () => {
        router.back();
    };

    const addFriend = async (friendUid: string) => {
    };

    const removeFriend = async (friendUid: string) => {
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
                        onSubmitEditing={() => { }}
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
