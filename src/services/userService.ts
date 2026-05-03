import { doc, updateDoc, setDoc, serverTimestamp, collection, addDoc, query, where, getDocs, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, JoinRequest } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export const userService = {
  getUserProfile: async (userId: string) => {
    try {
      const docRef = doc(db, 'users', userId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { uid: docSnap.id, ...docSnap.data() } as UserProfile & { uid: string };
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${userId}`);
      return null;
    }
  },
  submitJoinRequest: async (userId: string, data: Partial<JoinRequest>, profileImageFile?: File) => {
    let profileImageUrl = '';
    
    if (profileImageFile) {
      // Resize image and use Base64 as a fallback since Firebase Storage might have retry/config issues
      profileImageUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 400;
            const MAX_HEIGHT = 400;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) {
                height *= MAX_WIDTH / width;
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width *= MAX_HEIGHT / height;
                height = MAX_HEIGHT;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.7));
          };
          img.src = e.target?.result as string;
        };
        reader.readAsDataURL(profileImageFile);
      });
    }

    const requestId = userId;
    
    const request: JoinRequest = {
      requestId,
      uid: userId,
      fullName: data.fullName || '',
      email: data.email || '',
      department: data.department || '',
      year: data.year || '',
      reason: data.reason || '',
      messageToAdmin: data.messageToAdmin || '',
      profileImage: profileImageUrl || data.profileImage || '',
      status: 'pending',
      requestedAt: serverTimestamp(),
    };

    // Save request
    console.log('Submitting Join Request:', requestId, request);
    await setDoc(doc(db, 'joinRequests', requestId), request);
    console.log('Join Request Saved successfully');
    
    // Update user profile status
    console.log('Updating user profile:', userId);
    await updateDoc(doc(db, 'users', userId), {
      department: data.department || '',
      year: data.year || '',
      profileImage: profileImageUrl || data.profileImage || '',
      approvalStatus: 'pending',
      updatedAt: serverTimestamp(),
    });

    return requestId;
  },

  getCurrentUserRequest: async (userId: string) => {
    const q = query(
      collection(db, 'joinRequests'),
      where('uid', '==', userId),
      where('status', '==', 'pending')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.empty ? null : querySnapshot.docs[0].data() as JoinRequest;
  },

  updateNotificationPreferences: async (userId: string, preferences: UserProfile['notificationPreferences']) => {
    await updateDoc(doc(db, 'users', userId), {
      notificationPreferences: preferences,
      updatedAt: serverTimestamp()
    });
  }
};
