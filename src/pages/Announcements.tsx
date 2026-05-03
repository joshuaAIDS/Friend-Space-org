import React, { useState, useEffect } from 'react';
import { Megaphone, Pin, Plus, Calendar, X, Loader2, Trash2, Edit3, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Announcement } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { formatSafeDate } from '../lib/utils';

export default function Announcements() {
  const { isAdmin, user, profile } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', content: '' });
  
  // Edit and Delete state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({
        announcementId: doc.id,
        ...doc.data()
      }) as Announcement));
      setLoading(false);
    }, (error) => {
      console.error('Announcements: Fetch error', error);
      handleFirestoreError(error, OperationType.LIST, 'announcements');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !newAnnouncement.title || !newAnnouncement.content) return;

    setIsSubmitting(true);
    try {
      if (editingId) {
        // Update existing announcement
        await updateDoc(doc(db, 'announcements', editingId), {
          title: newAnnouncement.title,
          content: newAnnouncement.content,
          updatedAt: serverTimestamp()
        });
      } else {
        // Create new announcement
        await addDoc(collection(db, 'announcements'), {
          title: newAnnouncement.title,
          content: newAnnouncement.content,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdBy: user?.uid || 'admin',
          authorName: user?.displayName || profile?.fullName || 'High Council',
          priority: 'medium',
          isPinned: false
        });
      }
      resetForm();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'announcements');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (ann: Announcement) => {
    setNewAnnouncement({ title: ann.title, content: ann.content });
    setEditingId(ann.announcementId);
    setIsModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    setIsSubmitting(true);
    try {
      await deleteDoc(doc(db, 'announcements', deletingId));
      setDeletingId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'announcements');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setNewAnnouncement({ title: '', content: '' });
    setEditingId(null);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-8 pb-20">
      <header className="flex items-center justify-between">
         <div>
            <h1 className="text-3xl font-bold mb-2">Announcements</h1>
            <p className="text-slate-400">Stay updated with the latest campus news and events.</p>
         </div>
         {isAdmin && (
           <button 
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white h-[55px] w-[108.5px] rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-95 transition-all"
           >
              <Plus className="w-5 h-5 flex-shrink-0" /> <span className="truncate">New</span>
           </button>
         )}
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-6">
          {announcements.length > 0 ? (
            announcements.map((ann, i) => (
              <motion.div 
                key={ann.announcementId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="p-8 rounded-[2rem] bg-slate-900 border border-slate-800/50 hover:border-indigo-500/30 transition-all relative overflow-hidden group"
              >
                {i === 0 && (
                  <div className="absolute top-4 right-4 focus-within:opacity-100 group-hover:opacity-100">
                    <Pin className="w-5 h-5 text-indigo-400 fill-indigo-400" />
                  </div>
                )}
                
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                      <Megaphone className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">{ann.title}</h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 uppercase font-bold tracking-widest">
                        <Calendar className="w-3 h-3" />
                        <span>{formatSafeDate(ann.createdAt, 'MMM d, yyyy') || 'Just now'}</span>
                        <span>•</span>
                        <span className="text-indigo-400">Official</span>
                      </div>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(ann)}
                        className="p-2.5 rounded-xl bg-slate-800 hover:bg-indigo-500/20 text-slate-400 hover:text-indigo-400 transition-all"
                        title="Edit Announcement"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setDeletingId(ann.announcementId)}
                        className="p-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-all"
                        title="Delete Announcement"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-slate-300 leading-relaxed mb-6 whitespace-pre-wrap">
                  {ann.content}
                </p>
                <div className="flex items-center gap-4">
                  <div className="px-4 py-2 rounded-xl bg-slate-950 text-[10px] font-black uppercase tracking-widest text-slate-600 border border-white/5">
                    #{ann.authorName?.toLowerCase().replace(/\s+/g, '') || 'admin'}
                  </div>
                  <div className="px-4 py-2 rounded-xl bg-slate-950 text-[10px] font-black uppercase tracking-widest text-slate-600 border border-white/5">
                    #official
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="py-20 text-center text-slate-500 italic bg-white/[0.02] rounded-[3rem] border border-dashed border-white/5">
              No announcements have been broadcasted yet.
            </div>
          )}
        </div>
      )}

      {/* Announcement Modal (New/Edit) */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetForm}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-slate-900 border border-white/10 rounded-[2.5rem] shadow-2xl p-8 overflow-hidden"
            >
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>
              
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center text-indigo-400">
                    {editingId ? <Edit3 className="w-5 h-5" /> : <Megaphone className="w-5 h-5" />}
                  </div>
                  <h2 className="text-xl font-bold text-white">{editingId ? 'Edit Broadcast' : 'New Broadcast'}</h2>
                </div>
                <button onClick={resetForm} className="p-2 text-slate-500 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6 text-left">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Title</label>
                  <input 
                    type="text" 
                    value={newAnnouncement.title}
                    onChange={(e) => setNewAnnouncement(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Announcement Title"
                    required
                    className="w-full bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Content</label>
                  <textarea 
                    value={newAnnouncement.content}
                    onChange={(e) => setNewAnnouncement(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="Broadcast your message to all members..."
                    required
                    rows={5}
                    className="w-full bg-slate-950 border border-white/5 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all resize-none"
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={resetForm}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-4 rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="flex-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : (editingId ? 'Update' : 'Broadcast')}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingId && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeletingId(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-slate-900 border border-rose-500/20 rounded-[2.5rem] p-8 shadow-[0_0_50px_rgba(244,63,94,0.1)]"
            >
              <div className="flex flex-col items-center text-center space-y-6">
                <div className="w-20 h-20 bg-rose-500/10 rounded-3xl flex items-center justify-center text-rose-500">
                  <AlertTriangle className="w-10 h-10" />
                </div>
                
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-white">Critical Confirmation</h2>
                  <p className="text-slate-400">
                    Are you sure you want to delete this announcement? This action is permanent and cannot be reversed.
                  </p>
                </div>

                <div className="flex gap-3 w-full">
                  <button 
                    onClick={() => setDeletingId(null)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-4 rounded-2xl transition-all"
                  >
                    Dismiss
                  </button>
                  <button 
                    onClick={handleDelete}
                    disabled={isSubmitting}
                    className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Confirm Delete'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
