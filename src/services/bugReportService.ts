import { 
  collection, 
  addDoc, 
  getDocs, 
  updateDoc, 
  doc, 
  query, 
  orderBy, 
  serverTimestamp, 
  Timestamp 
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

export enum BugSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum BugStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in-progress',
  RESOLVED = 'resolved',
  CLOSED = 'closed'
}

export interface BugReport {
  reportId: string;
  uid: string;
  fullName: string;
  title: string;
  description: string;
  severity: BugSeverity;
  status: BugStatus;
  reportedAt: Timestamp;
  updatedAt?: Timestamp;
  browser?: string;
  platform?: string;
  resolutionNote?: string;
}

const COLLECTION_NAME = 'bugReports';

export const bugReportService = {
  async submitReport(data: {
    title: string;
    description: string;
    severity: BugSeverity;
  }) {
    if (!auth.currentUser) throw new Error('Authentication required');

    const browser = navigator.userAgent;
    const platform = navigator.platform;

    const reportData = {
      uid: auth.currentUser.uid,
      fullName: auth.currentUser.displayName || 'Operative',
      title: data.title,
      description: data.description,
      severity: data.severity,
      status: BugStatus.OPEN,
      reportedAt: serverTimestamp(),
      browser,
      platform
    };

    const docRef = await addDoc(collection(db, COLLECTION_NAME), reportData);
    await updateDoc(docRef, { reportId: docRef.id });
    return docRef.id;
  },

  async getAllReports() {
    const q = query(collection(db, COLLECTION_NAME), orderBy('reportedAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ ...doc.data() } as BugReport));
  },

  async updateReportStatus(reportId: string, status: BugStatus, resolutionNote?: string) {
    const docRef = doc(db, COLLECTION_NAME, reportId);
    const updateData: any = { 
      status,
      updatedAt: serverTimestamp()
    };
    if (resolutionNote) updateData.resolutionNote = resolutionNote;
    
    await updateDoc(docRef, updateData);
  }
};
