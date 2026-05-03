import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  serverTimestamp, 
  orderBy, 
  onSnapshot,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  limit,
  increment
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Chat, Message, UserProfile } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export const chatService = {
  // Reset unread count
  resetUnreadCount: async (chatId: string) => {
    try {
      await setDoc(doc(db, 'chats', chatId), {
        unreadCount: 0
      }, { merge: true });
    } catch (error) {
      console.error('Reset unread error:', error);
    }
  },

  // Get all members for starting a new chat
  getMembers: async () => {
    try {
      const q = query(
        collection(db, 'users'), 
        where('approvalStatus', 'in', ['approved', 'pending', 'new'])
      );
      const snapshotDocs = await getDocs(q);
      return snapshotDocs.docs
        .map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile & { uid: string }))
        .filter(u => u.uid !== auth.currentUser?.uid)
        .sort((a, b) => a.fullName.localeCompare(b.fullName));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
      return [];
    }
  },

  // Get or create a private chat with another user
  getOrCreatePrivateChat: async (targetUser: UserProfile & { uid: string }) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Not authenticated');

    try {
      // Check if private chat already exists
      const q = query(
        collection(db, 'chats'),
        where('type', '==', 'private'),
        where('members', 'array-contains', currentUser.uid)
      );
      
      const snapshot = await getDocs(q);
      const existingChat = snapshot.docs.find(doc => {
        const members = doc.data().members as string[];
        return members.includes(targetUser.uid);
      });

      if (existingChat) {
        return { chatId: existingChat.id, ...existingChat.data() } as Chat;
      }

      // Create new private chat
      const chatData: Omit<Chat, 'chatId'> = {
        type: 'private',
        members: [currentUser.uid, targetUser.uid],
        createdBy: currentUser.uid,
        createdAt: serverTimestamp() as any,
        updatedAt: serverTimestamp() as any,
        name: `Chat with ${targetUser.fullName}`,
        isActive: true
      };

      const docRef = await addDoc(collection(db, 'chats'), chatData);
      return { chatId: docRef.id, ...chatData } as Chat;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'chats');
      throw error;
    }
  },

  // Get list of private chats for current user
  getUserPrivateChats: (callback: (chats: Chat[]) => void) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return () => {};

    const q = query(
      collection(db, 'chats'),
      where('members', 'array-contains', currentUser.uid),
      orderBy('updatedAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const chats = snapshot.docs.map(doc => ({ chatId: doc.id, ...doc.data() } as Chat));
      callback(chats);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'chats');
    });
  },

  // Send a message
  sendMessage: async (chatId: string, textOrOptions: string | Partial<Message>) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Not authenticated');

    try {
      let messageData: Omit<Message, 'messageId'>;

      if (typeof textOrOptions === 'string') {
        const userProfile = await getDoc(doc(db, 'users', currentUser.uid));
        const role = userProfile.data()?.role || 'member';

        messageData = {
          chatId,
          senderId: currentUser.uid,
          senderName: currentUser.displayName || 'User',
          senderType: role,
          text: textOrOptions,
          messageType: 'text',
          createdAt: serverTimestamp() as any,
          seenBy: [currentUser.uid]
        };
      } else {
        messageData = {
          chatId,
          senderId: textOrOptions.senderId || currentUser.uid,
          senderName: textOrOptions.senderName || currentUser.displayName || 'User',
          senderType: textOrOptions.senderType || 'member',
          text: textOrOptions.text || '',
          messageType: textOrOptions.messageType || 'text',
          isBot: textOrOptions.isBot || false,
          createdAt: serverTimestamp() as any,
          seenBy: [currentUser.uid]
        };

        if (textOrOptions.fileUrl) {
          (messageData as any).fileUrl = textOrOptions.fileUrl;
        }
        if (textOrOptions.fileName) {
          (messageData as any).fileName = textOrOptions.fileName;
        }
      }

      await addDoc(collection(db, `chats/${chatId}/messages`), messageData);
      
      // Update chat last message and increment unread count
      // Using setDoc with merge: true to ensure the chat document exists
      await setDoc(doc(db, 'chats', chatId), {
        lastMessage: messageData.text,
        lastMessageTime: serverTimestamp(),
        updatedAt: serverTimestamp(),
        unreadCount: increment(1),
        isActive: true,
        type: chatId === 'community-main' ? 'community' : 'private'
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `chats/${chatId}/messages`);
    }
  },

  // Delete a message
  deleteMessage: async (chatId: string, messageId: string) => {
    try {
      await updateDoc(doc(db, `chats/${chatId}/messages`, messageId), {
        deletedAt: serverTimestamp(),
        text: '[Signal Terminated]'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `chats/${chatId}/messages/${messageId}`);
    }
  },

  // Listen to messages
  getMessages: (chatId: string, callback: (messages: Message[]) => void) => {
    const q = query(
      collection(db, `chats/${chatId}/messages`),
      orderBy('createdAt', 'asc'),
      limit(100)
    );

    return onSnapshot(q, (snapshot) => {
      const messages = snapshot.docs.map(doc => ({ messageId: doc.id, ...doc.data() } as Message));
      callback(messages);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `chats/${chatId}/messages`);
    });
  },

  // Set typing status
  setTypingStatus: async (chatId: string, isTyping: boolean) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    try {
      await setDoc(doc(db, `chats/${chatId}/typing`, currentUser.uid), {
        isTyping,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      // Silently fail for typing status to not disrupt UX
      console.error('Typing status error:', error);
    }
  },

  // Listen to typing status
  listenTypingStatus: (chatId: string, callback: (typingUsers: string[]) => void) => {
    const q = query(
      collection(db, `chats/${chatId}/typing`),
      where('isTyping', '==', true)
    );

    return onSnapshot(q, (snapshot) => {
      const currentUser = auth.currentUser;
      const typingUsers = snapshot.docs
        .map(doc => doc.id)
        .filter(uid => uid !== currentUser?.uid);
      callback(typingUsers);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `chats/${chatId}/typing`);
    });
  }
};
