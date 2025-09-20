
"use client";

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, type User as FirebaseUser } from 'firebase/auth';
import { doc, setDoc, getDoc, getFirestore, collection, getDocs, onSnapshot } from 'firebase/firestore';
import { app } from '@/lib/firebase';
import type { NewUserCreationData, User } from '@/hooks/use-users-manager';
import { useChampionships } from '@/context/championships-context';

interface AuthContextType {
    authenticatedUser: User | null;
    allUsers: User[]; 
    login: (email: string, password: string) => Promise<boolean>;
    logout: () => Promise<void>;
    addUser: (data: NewUserCreationData) => Promise<User | null>;
    error: string | null;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
    authenticatedUser: null,
    allUsers: [],
    login: async () => false,
    logout: async () => {},
    addUser: async () => null,
    error: null,
    isLoading: true,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [authenticatedUser, setAuthenticatedUser] = useState<User | null>(null);
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();
    
    const auth = getAuth(app);
    const db = getFirestore(app);
    
    useEffect(() => {
        const authUnsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                try {
                    const userDocRef = doc(db, 'users', firebaseUser.uid);
                    const userDoc = await getDoc(userDocRef);
                    if (userDoc.exists()) {
                        const userData = { id: userDoc.id, ...userDoc.data() } as User;
                        setAuthenticatedUser(userData);
                    } else {
                        // User exists in Auth, but not in Firestore. This can happen.
                        // Treat as logged out until their Firestore doc is created.
                        setAuthenticatedUser(null);
                        signOut(auth); // Log out from Firebase Auth as well
                    }
                } catch(e) {
                    console.error("Error fetching user document:", e);
                    setAuthenticatedUser(null);
                } finally {
                    setIsLoading(false);
                }
            } else {
                setAuthenticatedUser(null);
                setIsLoading(false);
            }
        });

        const usersUnsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
            const usersList = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as User));
            setAllUsers(usersList);
        });

        return () => {
            authUnsubscribe();
            usersUnsubscribe();
        };
    }, [auth, db]);

    const addUser = useCallback(async (data: NewUserCreationData): Promise<User | null> => {
        setError(null);
        
        try {
            const existingUsersSnapshot = await getDocs(collection(db, "users"));
            const emailExists = existingUsersSnapshot.docs.some(doc => doc.data().email.toLowerCase() === data.email.toLowerCase());
            
            if (emailExists) {
                throw new Error("auth/email-already-in-use");
            }

            const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password!);
            const isFirstUser = existingUsersSnapshot.empty;
            
            const isAdmin = isFirstUser || data.email.toLowerCase() === "imperiopesclub@gmail.com";

            const newUser: User = {
                id: userCredential.user.uid,
                username: data.username,
                email: data.email,
                role: isAdmin ? 'ADM' : 'USER',
                status: isAdmin ? 'active' : 'pending',
            };
            
            await setDoc(doc(db, 'users', newUser.id), {
                username: newUser.username,
                email: newUser.email,
                role: newUser.role,
                status: newUser.status,
            });

            return newUser;
        } catch (e: any) {
            console.error("Error creating user:", e);
            throw e; 
        }
    }, [auth, db]);

    const login = useCallback(async (email: string, password: string): Promise<boolean> => {
        setError(null);
    
        try {
            await signInWithEmailAndPassword(auth, email, password);
            // The onAuthStateChanged listener will handle the rest.
            return true;
        } catch (e: any) {
             if (e.code === 'auth/invalid-credential' || e.code === 'auth/user-not-found' || e.code === 'auth/wrong-password' || e.code === 'auth/invalid-password') {
                setError("E-mail ou senha inválidos.");
            } else {
                console.error("Login error:", e);
                setError("Ocorreu um erro inesperado durante o login.");
            }
            return false;
        } 
    }, [auth]);

    const logout = useCallback(async () => {
        setIsLoading(true);
        try {
            await signOut(auth);
            // Clear local state immediately and redirect
            setAuthenticatedUser(null);
            router.push('/login');
        } catch(e) {
            console.error("Logout error", e);
        } finally {
            setIsLoading(false);
        }
    }, [auth, router]);

    const value = useMemo(() => ({
        authenticatedUser,
        allUsers,
        login,
        logout,
        addUser,
        error,
        isLoading,
    }), [authenticatedUser, allUsers, login, logout, addUser, error, isLoading]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
