import { User, onAuthStateChanged } from 'firebase/auth';
import { get, onValue, ref } from 'firebase/database';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase/firebase';

interface AuthContextType {
    user: User | null;
    loading: boolean;
    hasProfile: boolean | null; // null while checking
    checkProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    loading: true,
    hasProfile: null,
    checkProfile: async () => { },
});

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [hasProfile, setHasProfile] = useState<boolean | null>(null);

    const checkProfile = useCallback(async () => {
        if (!user) return;
        try {
            const userRef = ref(db, `users/${user.uid}`);
            const snapshot = await get(userRef);
            setHasProfile(snapshot.exists());
        } catch (error) {
            console.error("Error checking profile:", error);
            setHasProfile(false);
        }
    }, [user]);

    useEffect(() => {
        let unsubscribeProfile: (() => void) | undefined;

        const unsubscribeAuth = onAuthStateChanged(auth, async (authUser) => {
            setUser(authUser);

            if (authUser) {
                // Set up real-time listener for profile
                const userRef = ref(db, `users/${authUser.uid}`);
                unsubscribeProfile = onValue(userRef, (snapshot) => {
                    setHasProfile(snapshot.exists());
                    setLoading(false);
                }, (error) => {
                    console.error("Error listening to profile:", error);
                    setHasProfile(false);
                    setLoading(false);
                });
            } else {
                if (unsubscribeProfile) unsubscribeProfile();
                setHasProfile(null);
                setLoading(false);
            }
        });

        return () => {
            unsubscribeAuth();
            if (unsubscribeProfile) unsubscribeProfile();
        };
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, hasProfile, checkProfile }}>
            {children}
        </AuthContext.Provider>
    );
}
