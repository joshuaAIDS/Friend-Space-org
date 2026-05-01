import { 
  collection, 
  addDoc, 
  serverTimestamp, 
  query, 
  where,
  onSnapshot, 
  doc,
  updateDoc,
  getDoc,
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Chat, UserProfile } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export const groupService = {
  getGroups: (callback: (groups: Chat[]) => void, isAdmin: boolean = false) => {
    const user = auth.currentUser;
    if (!user && !isAdmin) return () => {};

    let q;
    if (isAdmin) {
       // Admins can see everything
       q = query(
         collection(db, 'chats'),
         where('type', '==', 'group'),
         where('isActive', '==', true)
       );
    } else {
       // Only list groups the user is a member of
       q = query(
         collection(db, 'chats'),
         where('type', '==', 'group'),
         where('isActive', '==', true),
         where('members', 'array-contains', user?.uid)
       );
    }

    const path = 'chats';

    return onSnapshot(q, (snapshot) => {
      const groups = snapshot.docs.map(doc => ({
        chatId: doc.id,
        ...doc.data()
      }) as Chat);
      callback(groups);
    }, (error) => {
      console.error('groupService.getGroups error:', error);
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  getGroup: (chatId: string, callback: (group: Chat) => void) => {
    const docRef = doc(db, 'chats', chatId);
    return onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        callback({ chatId: docSnap.id, ...docSnap.data() } as Chat);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `chats/${chatId}`);
    });
  },

  createGroup: async (groupData: Partial<Chat>) => {
    const path = 'chats';
    try {
      const cleanGroupData = Object.fromEntries(
        Object.entries(groupData).filter(([_, v]) => v !== undefined)
      );

      return await addDoc(collection(db, 'chats'), {
        ...cleanGroupData,
        type: 'group',
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        members: groupData.members || [],
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  addMembers: async (chatId: string, memberIds: string[]) => {
    const path = `chats/${chatId}`;
    try {
      const chatRef = doc(db, 'chats', chatId);
      const chatSnap = await getDoc(chatRef);
      if (!chatSnap.exists()) throw new Error('Chat not found');
      
      const currentMembers = chatSnap.data().members || [];
      const newMembers = [...new Set([...currentMembers, ...memberIds])];
      
      await updateDoc(chatRef, {
        members: newMembers,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  removeMember: async (chatId: string, memberId: string) => {
    const path = `chats/${chatId}`;
    try {
      const chatRef = doc(db, 'chats', chatId);
      const chatSnap = await getDoc(chatRef);
      if (!chatSnap.exists()) throw new Error('Chat not found');
      
      const currentMembers = chatSnap.data().members || [];
      const newMembers = currentMembers.filter((id: string) => id !== memberId);
      
      await updateDoc(chatRef, {
        members: newMembers,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  getGroupMembers: async (memberIds: string[]) => {
    if (memberIds.length === 0) return [];
    try {
      // Firestore 'in' query supports up to 10-30 items depending on version/config
      // For simplicity, let's fetch in chunks if needed, or just fetch all users if list is small.
      // Better: Fetch individually or use 'in' if valid.
      const members: UserProfile[] = [];
      for (const id of memberIds) {
        const userSnap = await getDoc(doc(db, 'users', id));
        if (userSnap.exists()) {
          members.push({ uid: userSnap.id, ...userSnap.data() } as UserProfile);
        }
      }
      return members;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
      return [];
    }
  },

  deleteGroup: async (chatId: string) => {
    const path = `chats/${chatId}`;
    try {
      await updateDoc(doc(db, 'chats', chatId), {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  updateGroup: async (chatId: string, groupData: Partial<Chat>) => {
    const path = `chats/${chatId}`;
    try {
      const cleanGroupData = Object.fromEntries(
        Object.entries(groupData).filter(([_, v]) => v !== undefined)
      );

      await updateDoc(doc(db, 'chats', chatId), {
        ...cleanGroupData,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
};
