import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { get, ref, set } from 'firebase/database';
import { getDownloadURL, ref as sRef, uploadBytes } from 'firebase/storage';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../src/context/auth';
import { db, storage } from '../src/firebase/firebase';
import { colors, radius, spacing, typography } from '../src/theme';

export default function CreateProfileScreen() {
    const [username, setUsername] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [image, setImage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const { user } = useAuth();
    const router = useRouter();

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1, // Start with high quality then manipulate
        });

        if (!result.canceled) {
            // Optimize image: resize to 400x400 and compress
            const manipResult = await ImageManipulator.manipulateAsync(
                result.assets[0].uri,
                [{ resize: { width: 400, height: 400 } }],
                { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
            );
            setImage(manipResult.uri);
        }
    };

    const handleCreateProfile = async () => {
        if (!username.trim() || !displayName.trim()) {
            Alert.alert('Error', 'Please fill in all fields');
            return;
        }

        // Validate username symbols: letters, numbers, -, _, .
        const usernameRegex = /^[a-zA-Z0-9._-]+$/;
        if (!usernameRegex.test(username)) {
            Alert.alert('Error', 'Username can only contain letters, numbers, hyphens, underscores, and dots.');
            return;
        }

        setLoading(true);
        try {
            // Check username uniqueness
            const usersRef = ref(db, 'users');
            const snapshot = await get(usersRef);
            let isUnique = true;

            snapshot.forEach((childSnapshot) => {
                const val = childSnapshot.val();
                if (val.username === username) {
                    isUnique = false;
                }
            });

            if (!isUnique) {
                Alert.alert('Error', 'Username already taken');
                setLoading(false);
                return;
            }

            // Upload image to Firebase Storage
            let photoURL = '';
            if (image) {
                try {
                    const response = await fetch(image);
                    const blob = await response.blob();
                    const storageRef = sRef(storage, `profiles/${user?.uid}`);
                    await uploadBytes(storageRef, blob);
                    photoURL = await getDownloadURL(storageRef);
                } catch (uploadError) {
                    console.error("Error uploading image:", uploadError);
                    Alert.alert('Upload Error', 'Failed to upload profile picture. Joining without a photo.');
                }
            }

            // Save profile
            await set(ref(db, 'users/' + user?.uid), {
                username: username,
                displayName: displayName,
                photoURL: photoURL,
                email: user?.email,
                createdAt: new Date().toISOString(),
            });

            // Continue with login flow - navigate to the main tabs
            router.replace('/(tabs)');

        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Create Profile</Text>

            <TouchableOpacity onPress={pickImage} style={styles.imageContainer}>
                {image ? (
                    <Image source={{ uri: image }} style={styles.image} />
                ) : (
                    <View style={styles.placeholderImage}>
                        <Text style={styles.placeholderText}>Add Photo</Text>
                    </View>
                )}
            </TouchableOpacity>

            <TextInput
                style={styles.input}
                placeholder="Username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                placeholderTextColor={colors.mutedInk}
            />

            <TextInput
                style={styles.input}
                placeholder="Display Name"
                value={displayName}
                onChangeText={setDisplayName}
                placeholderTextColor={colors.mutedInk}
            />

            <TouchableOpacity style={styles.button} onPress={handleCreateProfile} disabled={loading}>
                {loading ? (
                    <ActivityIndicator color={colors.ink} />
                ) : (
                    <Text style={styles.buttonText}>Create Profile</Text>
                )}
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: spacing.lg,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        ...typography.h2,
        marginBottom: spacing.xl,
        color: colors.ink,
    },
    imageContainer: {
        marginBottom: spacing.xl,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    image: {
        width: 120,
        height: 120,
        borderRadius: 60,
    },
    placeholderImage: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.stroke,
    },
    placeholderText: {
        color: colors.mutedInk,
    },
    input: {
        width: '100%',
        backgroundColor: colors.surface,
        padding: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.stroke,
        marginBottom: spacing.md,
        ...typography.body,
        color: colors.ink,
    },
    button: {
        width: '100%',
        backgroundColor: colors.accent,
        padding: spacing.md,
        borderRadius: radius.md,
        alignItems: 'center',
        marginTop: spacing.md,
    },
    buttonText: {
        ...typography.body,
        fontWeight: 'bold',
        color: colors.surface,
    },
});
