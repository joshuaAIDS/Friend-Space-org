import admin from 'firebase-admin';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In a real production environment, you'd use a service account JSON.
// Here we assume the environment has the necessary credentials or we mock if needed.
// For AI Studio, we'll initialize with defaults if available.

if (!admin.apps.length) {
  try {
    admin.initializeApp();
    console.log('Firebase Admin initialized');
  } catch (err) {
    console.warn('Firebase Admin failed to initialize with default credentials. Some backend features may be disabled.');
  }
}

export const adminDb = admin.firestore();
export const adminAuth = admin.auth();
export const adminStorage = admin.storage();
