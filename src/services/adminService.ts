import { doc, updateDoc, serverTimestamp, collection, query, orderBy, onSnapshot, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { JoinRequest, UserProfile } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export const adminService = {
  getRequests: (callback: (reqs: JoinRequest[]) => void) => {
    const q = query(collection(db, 'joinRequests')); 
    const path = 'joinRequests';

    return onSnapshot(q, (snapshot) => {
      console.log('Admin: joinRequests snapshot size:', snapshot.size);
      const reqs = snapshot.docs
        .map(doc => ({ requestId: doc.id, ...doc.data() } as JoinRequest))
        .sort((a, b) => {
          // Handle both Timestamp objects and potential Date objects
          const ta = a.requestedAt?.seconds || (a.requestedAt instanceof Date ? a.requestedAt.getTime() / 1000 : 0);
          const tb = b.requestedAt?.seconds || (b.requestedAt instanceof Date ? b.requestedAt.getTime() / 1000 : 0);
          return tb - ta;
        });
      
      console.log('Admin: total reqs found:', reqs.length);
      callback(reqs);
    }, (error) => {
      console.error('Admin: joinRequests snapshot error:', error);
      // Don't throw inside onSnapshot error callback as it might not be caught nicely
      // Instead, we could pass an empty list or error to callback if needed
      callback([]); 
    });
  },

  reviewRequest: async (requestId: string, status: 'approved' | 'rejected', adminUid: string, adminNote: string = '') => {
    const requestRef = doc(db, 'joinRequests', requestId);
    const path = `joinRequests/${requestId}`;
    
    try {
      const requestSnap = await getDoc(requestRef);
      
      if (!requestSnap.exists()) throw new Error('Request not found');
      
      const requestData = requestSnap.data() as JoinRequest;

      // Update request status
      await updateDoc(requestRef, {
        status,
        reviewedAt: serverTimestamp(),
        reviewedBy: adminUid,
        reviewNote: adminNote
      });

      // Update user profile status and role
      const userRef = doc(db, 'users', requestData.uid);
      await updateDoc(userRef, {
        approvalStatus: status,
        role: status === 'approved' ? 'member' : 'rejected',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  getUsers: (callback: (users: (UserProfile & { uid: string })[]) => void) => {
    const q = query(collection(db, 'users'));
    return onSnapshot(q, (snapshot) => {
      const users = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile & { uid: string }));
      callback(users);
    }, (error) => {
      console.error('Admin: getUsers snapshot error:', error);
      callback([]);
    });
  }
};
