import {
    GoogleSignin,
    isErrorWithCode,
    isSuccessResponse,
    statusCodes
} from '@react-native-google-signin/google-signin';
import { useRouter } from 'expo-router';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth'; // Using anonymous for now as placeholder if needed, or standard flows
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ORPWord } from '../src/components/ORPWord';
import { useAuth } from '../src/context/auth';
import { auth } from '../src/firebase/firebase';
import { colors, spacing, typography } from '../src/theme';

const LOGIN_TEXT = "Welcome to OneWord, Login to continue".split(" ");
const WORD_DELAY = 1200; // Slower as requested

export default function LoginScreen() {
    const [wordIndex, setWordIndex] = useState(0);
    const router = useRouter();
    const { user } = useAuth();
    const insets = useSafeAreaInsets();

    useEffect(() => {
        GoogleSignin.configure({
            webClientId: '148680696230-8i665chhbddvuceoncbas3mshfi80kk2.apps.googleusercontent.com',
            iosClientId: '148680696230-jf6r2n45unb16o3mo1vqpohonb4vq8so.apps.googleusercontent.com',
            offlineAccess: true,
            forceCodeForRefreshToken: true,
        });
    }, []);

    const signInWithGoogle = async () => {
        try {
            await GoogleSignin.hasPlayServices();
            const response = await GoogleSignin.signIn();
            if (isSuccessResponse(response)) {
                const idToken = response.data?.idToken;
                if (!idToken) {
                    throw new Error('No ID token found');
                }

                // Create a Google credential with the token
                const googleCredential = GoogleAuthProvider.credential(response.data.idToken);

                // Sign-in the user with the credential
                await signInWithCredential(auth, googleCredential);
                // The auth state listener will handle the rest
            } else {
                // sign in was cancelled by user
                console.log('Google sign-in cancelled by user');
            }
        } catch (error) {
            if (isErrorWithCode(error)) {
                switch (error.code) {
                    case statusCodes.SIGN_IN_CANCELLED:
                        console.log('Google sign-in cancelled by user (status code).');
                        break;
                    case statusCodes.IN_PROGRESS:
                        console.log('Google sign-in operation already in progress.');
                        break;
                    case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
                        console.error('Google Play Services not available or outdated.');
                        break;
                    default:
                        console.error('Google Sign-In error:', error);
                }
            } else {
                console.error('An unexpected error occurred during Google Sign-In:', error);
            }
        }
    };

    useEffect(() => {
        const interval = setInterval(() => {
            setWordIndex((prev) => (prev + 1) % LOGIN_TEXT.length);
        }, WORD_DELAY);

        return () => clearInterval(interval);
    }, []);

    const handleAppleLogin = async () => {
        console.log("Apple login pressed");
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <View style={styles.textContainer}>
                <ORPWord
                    word={LOGIN_TEXT[wordIndex]}
                    fontSize={48}
                    showGuide={false}
                />
            </View>

            <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.button} onPress={signInWithGoogle}>
                    <Text style={styles.buttonText}>Continue with Google</Text>
                </TouchableOpacity>

                <View style={styles.spacer} />

                <TouchableOpacity style={[styles.button, styles.appleButton]} onPress={handleAppleLogin}>
                    <Text style={[styles.buttonText, styles.appleButtonText]}>Continue with Apple</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        padding: spacing.lg,
    },
    textContainer: {
        flex: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },
    buttonContainer: {
        flex: 1,
        justifyContent: 'center',
        paddingBottom: spacing.xl,
    },
    button: {
        backgroundColor: colors.surface,
        paddingVertical: spacing.md,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.stroke,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    buttonText: {
        ...typography.body,
        fontWeight: '600',
        color: colors.ink,
    },
    spacer: {
        height: spacing.md,
    },
    appleButton: {
        backgroundColor: '#000000',
        borderWidth: 0,
    },
    appleButtonText: {
        color: '#FFFFFF',
    }
});
