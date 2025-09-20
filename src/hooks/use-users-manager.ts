

"use client";

import { useLocalStorage } from "./use-local-storage";
import { useEffect, useState, useCallback } from "react";
import { collection, getDocs, getFirestore, onSnapshot, doc, setDoc } from "firebase/firestore";
import { app } from "@/lib/firebase";
import { useAuth } from "./use-auth";

// This is a subset of NewParticipantFormData to avoid circular dependencies
export interface NewUserCreationData {
  username: string;
  email: string;
  password?: string; // Optional as we may not always handle passwords
  isFirstUser?: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'ADM' | 'USER';
  status: 'pending' | 'active' | 'inactive';
  // Future permissions can be added here
  // permissions: Record<string, boolean>;
}

export const useUsersManager = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const db = getFirestore(app);

  useEffect(() => {
    const usersColRef = collection(db, "users");
    const unsubscribe = onSnapshot(usersColRef, (querySnapshot) => {
        const usersFromDb: User[] = [];
        querySnapshot.forEach((doc) => {
            usersFromDb.push({ id: doc.id, ...doc.data() } as User);
        });
        setUsers(usersFromDb);
        setIsInitialized(true);
    }, (error) => {
        console.error("Failed to fetch all users in real-time:", error);
        setIsInitialized(true);
    });

    return () => unsubscribe();
  }, [db]);


  const addUser = (data: NewUserCreationData): User | null => {
    // This function is now mostly for local state updates if needed,
    // as the primary user creation logic is in useAuth.
    // It can be kept for consistency or removed if not used elsewhere.
    return null; // Logic moved to useAuth
  };
  
  const updateUser = async (updatedUser: User) => {
    const userRef = doc(db, 'users', updatedUser.id);
    await setDoc(userRef, { 
        username: updatedUser.username,
        email: updatedUser.email,
        role: updatedUser.role,
        status: updatedUser.status,
    }, { merge: true });
    // The onSnapshot listener will handle updating the local state
  }
  
  const deleteUser = (userId: string) => {
      const userToDelete = users.find(u => u.id === userId);
      if(userToDelete && userToDelete.role === 'ADM') {
          console.error("Cannot delete the administrator.");
          return;
      }
      setUsers(prev => prev.filter(user => user.id !== userId));
  }
  
  const clearAllUsers = () => {
    setUsers([]);
  };

  return {
    users: isInitialized ? users : [],
    isInitialized,
    addUser,
    updateUser,
    deleteUser,
    clearAllUsers,
  };
};
