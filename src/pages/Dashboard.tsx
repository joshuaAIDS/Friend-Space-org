import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/ui/Avatar';
import { cn, formatSafeDate } from '../lib/utils';
import { 
  MessageSquare, 
  Users, 
  Megaphone, 
  ArrowRight, 
  TrendingUp,
  Circle,
  Hash,
  Star,
  Sparkles
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, query, limit, orderBy, onSnapshot, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Announcement, UserProfile } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

export default function Dashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [activeMembers, setActiveMembers] = useState<(UserProfile & { uid: string })[]>([]);

  useEffect(() => {
    console.log('Dashboard: Setting up announcements listener', { userId: user?.uid, email: user?.email });
    const q = query(
      collection(db, 'announcements'),
      orderBy('createdAt', 'desc'),
      limit(3)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      console.log('Dashboard: Announcements received', snapshot.docs.length);
      setAnnouncements(snapshot.docs.map(doc => ({ 
        announcementId: doc.id, 
        ...doc.data() 
      }) as Announcement));
    }, (error) => {
      console.error('Dashboard: Announcements error', error);
      handleFirestoreError(error, OperationType.LIST, 'announcements');
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    const q = query(
      collection(db, 'users'),
      where('approvalStatus', '==', 'approved'),
      limit(11)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setActiveMembers(snapshot.docs
        .map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile & { uid: string }))
        .filter(u => u.uid !== user?.uid)
      );
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    return () => unsubscribe();
  }, [user?.uid]);


  const stats = [
    { label: 'Active Members', value: '1,248', icon: Users, color: 'text-indigo-400' },
    { label: 'Community Messages', value: '14.2k', icon: MessageSquare, color: 'text-emerald-400' },
    { label: 'Global Rank', value: '#1', icon: TrendingUp, color: 'text-amber-400' },
  ];

  const displayName = profile?.fullName || user?.displayName || 'Member';
  const firstName = displayName.split(' ')[0];

  return (
    <div className="grid grid-cols-12 gap-6 pb-12">
      {/* Hero Announcement Card */}
      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="col-span-12 lg:col-span-8 bg-gradient-to-br from-indigo-600/40 to-violet-700/40 border border-indigo-500/30 rounded-[2.5rem] p-8 md:p-10 relative overflow-hidden group shadow-2xl shadow-indigo-500/10"
      >
        <div className="relative z-10">
          <span className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-[10px] font-bold uppercase tracking-widest text-white mb-4 inline-block">Welcome Back</span>
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 leading-tight">
            Hi, {firstName}! <br/>
            FriendSpace is Active.
          </h1>
          <p className="text-indigo-100/70 max-w-md text-lg leading-relaxed mb-8">
            The community is hosting a special discussion tonight in the Engineering group.
          </p>
          <Link to="/chat/community" className="inline-flex items-center gap-2 bg-white text-indigo-600 px-8 py-4 rounded-2xl font-bold hover:bg-slate-50 transition-all shadow-xl shadow-white/10 group">
             Go to Community <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
        
        {/* Abstract Background Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-indigo-400/20 rounded-full blur-[80px]" />
      </motion.section>

      {/* Community Snapshot / Quick Feed */}
      <div className="col-span-12 lg:col-span-4 bg-slate-800/20 border border-slate-700/40 backdrop-blur-md rounded-[2.5rem] p-8 flex flex-col">
        <h4 className="text-xs font-bold text-indigo-400 mb-8 uppercase tracking-widest flex items-center gap-2">
           <MessageSquare className="w-4 h-4" /> Community Chat
        </h4>
        <div className="flex-1 space-y-6 overflow-hidden">
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex-shrink-0 border border-indigo-500/40 flex items-center justify-center text-[10px] font-bold">SJ</div>
            <div className="bg-slate-800/50 p-3 rounded-2xl rounded-tl-none border border-white/5 flex-1">
              <p className="text-[10px] font-bold text-indigo-300 mb-1">Sarah J.</p>
              <p className="text-xs text-slate-300 leading-normal">Anyone heading to the physics lab? I have the keycard.</p>
            </div>
          </div>
          <div className="flex gap-3 flex-row-reverse">
            <div className="w-8 h-8 rounded-full bg-violet-500/20 flex-shrink-0 border border-violet-500/40 flex items-center justify-center text-[10px] font-bold">ME</div>
            <div className="bg-indigo-600/30 p-3 rounded-2xl rounded-tr-none border border-indigo-400/10 flex-1">
              <p className="text-xs text-slate-100">Be there in 15 mins!</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex-shrink-0 border border-emerald-500/40 flex items-center justify-center text-emerald-400"><Sparkles className="w-4 h-4" /></div>
            <div className="bg-slate-800/50 p-3 rounded-2xl rounded-tl-none border border-white/5 flex-1">
              <p className="text-[10px] font-bold text-emerald-300 mb-1">System Bot</p>
              <p className="text-xs text-slate-300 leading-normal">Reminder: Project phase 1 is due tomorrow at 11:59 PM.</p>
            </div>
          </div>
        </div>
        <div className="mt-6 pt-6 border-t border-slate-700/50">
          <Link to="/chat/community" className="bg-slate-900/50 rounded-full px-5 py-3 flex items-center justify-between border border-slate-700/50 hover:bg-slate-800/50 transition-all">
            <span className="text-xs text-slate-500">Say something...</span>
            <ArrowRight className="w-4 h-4 text-indigo-400" />
          </Link>
        </div>
      </div>

      {/* Announcements Section */}
      <section className="col-span-12 lg:col-span-8 space-y-6">
         <div className="flex items-center justify-between px-2">
            <h2 className="text-lg font-bold flex items-center gap-2">
               <Megaphone className="w-5 h-5 text-indigo-400" />
               Latest Updates
            </h2>
            <Link to="/announcements" className="text-xs font-bold text-indigo-400 hover:text-indigo-300">View History</Link>
         </div>
         <div className="grid md:grid-cols-2 gap-6">
            {announcements.map((ann, i) => (
              <motion.div 
                key={ann.announcementId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-slate-800/20 border border-slate-800/50 hover:border-indigo-500/20 rounded-3xl p-6 transition-all group"
              >
                 <div className="flex items-center justify-between mb-4">
                    <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 rounded-md text-[9px] font-bold uppercase tracking-wider">Official</span>
                    <Star className="w-4 h-4 text-slate-700" />
                 </div>
                 <h3 className="font-bold text-white mb-2 group-hover:text-indigo-300 transition-colors">{ann.title}</h3>
                 <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">{ann.content}</p>
                 <div className="mt-4 pt-4 border-t border-slate-800/50 flex items-center text-[10px] text-slate-600 font-bold uppercase">
                    {ann.authorName || 'Admin'} • {formatSafeDate(ann.createdAt, 'MMM d') || 'Just Now'}
                 </div>
              </motion.div>
            ))}
            {announcements.length === 0 && [1, 2].map(i => (
               <div key={i} className="h-40 bg-slate-800/10 border border-dashed border-slate-800 rounded-3xl flex items-center justify-center text-slate-700 text-xs italic">
                  No new updates
               </div>
            ))}
         </div>
      </section>

      {/* Active Members Sidebar */}
      <aside className="col-span-12 lg:col-span-4 space-y-6">
          <section className="bg-slate-900/30 border border-slate-800/50 rounded-[2.5rem] p-8">
            <div className="flex items-center justify-between mb-8">
              <h4 className="text-xs font-bold text-white uppercase tracking-widest">Active Members</h4>
              <span className="text-[10px] text-indigo-400 font-bold uppercase">12 Online</span>
            </div>
            <div className="grid grid-cols-4 gap-4">
               {activeMembers.map((m, i) => (
                 <Link 
                   key={m.uid} 
                   to={`/profile/${m.uid}`}
                   className="flex flex-col items-center gap-2 group cursor-pointer"
                 >
                    <Avatar 
                      src={m.profileImage}
                      name={m.fullName} 
                      size="lg" 
                      className="rounded-2xl transition-all group-hover:scale-105"
                      status={m.isOnline ? 'online' : 'none'}
                    />
                   <span className="text-[10px] font-medium text-slate-600 group-hover:text-slate-400 transition-colors truncate w-full text-center">
                     {m.fullName.split(' ')[0]}
                   </span>
                 </Link>
               ))}
              {activeMembers.length === 0 && (
                <div className="col-span-4 py-8 text-center text-slate-600 text-[10px] uppercase font-bold tracking-widest italic">
                  Connecting...
                </div>
              )}
            </div>
            <button 
              onClick={() => navigate('/groups')}
              className="w-full mt-8 py-3 rounded-2xl bg-slate-800/50 text-slate-500 text-[10px] font-bold uppercase tracking-widest hover:bg-slate-800 hover:text-slate-300 transition-all"
            >
              View All Members
            </button>
          </section>
      </aside>
    </div>
  );
}
