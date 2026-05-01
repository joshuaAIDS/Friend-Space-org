import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isApproved: boolean;
  isPending: boolean;
  isRejected: boolean;
  isNew: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  isApproved: false,
  isPending: false,
  isRejected: false,
  isNew: false,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    console.log('AuthProvider: Initializing auth listener');
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      console.log('AuthProvider: Auth state changed', firebaseUser?.uid);
      
      // Clean up previous profile listener if it exists
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setUser(firebaseUser);
      
      if (firebaseUser) {
        const profilePath = `users/${firebaseUser.uid}`;
        console.log('AuthProvider: Subscribing to profile', profilePath);
        
        unsubscribeProfile = onSnapshot(doc(db, 'users', firebaseUser.uid), (docSnap) => {
          if (docSnap.exists()) {
            console.log('AuthProvider: Profile updated', docSnap.data().approvalStatus);
            setProfile(docSnap.data() as UserProfile);
          } else {
            console.warn('AuthProvider: Profile document missing');
            setProfile(null);
          }
          setLoading(false);
        }, (error) => {
          console.error("AuthProvider: Profile listener error:", error);
          try {
            handleFirestoreError(error, OperationType.GET, profilePath);
          } catch (e) {
            // Error reported
          }
          setLoading(false);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const value = {
    user,
    profile,
    loading,
    isAdmin: profile?.role === 'admin' || 
             user?.email?.toLowerCase() === 'ideathonigirs@gmail.com' || 
             user?.email?.toLowerCase() === 'igirs777@gmail.com',
    isApproved: profile?.approvalStatus === 'approved' || 
                user?.email?.toLowerCase() === 'ideathonigirs@gmail.com' || 
                user?.email?.toLowerCase() === 'igirs777@gmail.com',
    isPending: profile?.approvalStatus === 'pending' && 
               user?.email?.toLowerCase() !== 'ideathonigirs@gmail.com' && 
               user?.email?.toLowerCase() !== 'igirs777@gmail.com',
    isRejected: profile?.approvalStatus === 'rejected' && 
                user?.email?.toLowerCase() !== 'ideathonigirs@gmail.com' && 
                user?.email?.toLowerCase() !== 'igirs777@gmail.com',
    isNew: profile?.approvalStatus === 'new' && 
           user?.email?.toLowerCase() !== 'ideathonigirs@gmail.com' && 
           user?.email?.toLowerCase() !== 'igirs777@gmail.com',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
