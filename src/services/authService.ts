import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider,
  signOut 
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserProfile } from '../types';

const googleProvider = new GoogleAuthProvider();

export const authService = {
  signup: async (email: string, pass: string, fullName: string) => {
    const { user } = await createUserWithEmailAndPassword(auth, email, pass);
    const isAdminEmail = email.toLowerCase() === 'ideathonigirs@gmail.com' || 
                         email.toLowerCase() === 'igirs777@gmail.com';
    
    // Create base user record
    const userProfile: UserProfile = {
      uid: user.uid,
      fullName,
      email,
      role: isAdminEmail ? 'admin' : 'pending',
      approvalStatus: isAdminEmail ? 'approved' : 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      provider: 'password',
    };

    await setDoc(doc(db, 'users', user.uid), userProfile);
    return user;
  },

  login: async (email: string, pass: string) => {
    const result = await signInWithEmailAndPassword(auth, email, pass);
    const isAdminEmail = email.toLowerCase() === 'ideathonigirs@gmail.com' || 
                         email.toLowerCase() === 'igirs777@gmail.com';
    
    if (isAdminEmail) {
      await setDoc(doc(db, 'users', result.user.uid), {
        role: 'admin',
        approvalStatus: 'approved',
        updatedAt: serverTimestamp()
      }, { merge: true });
    }
    
    return result;
  },

  loginWithGoogleInProgress: false,

  loginWithGoogle: async () => {
    if (authService.loginWithGoogleInProgress) {
      console.warn('Firebase Auth: Google login already in progress');
      return null;
    }
    authService.loginWithGoogleInProgress = true;
    try {
      const { user } = await signInWithPopup(auth, googleProvider);
      const isAdminEmail = user.email?.toLowerCase() === 'ideathonigirs@gmail.com' || 
                           user.email?.toLowerCase() === 'igirs777@gmail.com';
      
      // Check if profile exists
      const docSnap = await getDoc(doc(db, 'users', user.uid));
      
      if (!docSnap.exists()) {
        // Create profile for first time
        const userProfile: UserProfile = {
          uid: user.uid,
          fullName: user.displayName || 'Anonymous User',
          email: user.email || '',
          profileImage: user.photoURL || undefined,
          role: isAdminEmail ? 'admin' : 'pending',
          approvalStatus: isAdminEmail ? 'approved' : 'new',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          provider: 'google',
        };
        await setDoc(doc(db, 'users', user.uid), userProfile);
      } else if (isAdminEmail) {
        // Force update existing admin profile
        await setDoc(doc(db, 'users', user.uid), {
          role: 'admin',
          approvalStatus: 'approved',
          updatedAt: serverTimestamp()
        }, { merge: true });
      }
      
      return user;
    } finally {
      authService.loginWithGoogleInProgress = false;
    }
  },

  logout: async () => {
    return signOut(auth);
  }
};
