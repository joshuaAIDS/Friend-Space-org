import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  MapPin, 
  Book, 
  Calendar, 
  Mail, 
  ExternalLink, 
  Edit3, 
  Camera,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Instagram,
  Linkedin,
  Twitter,
  Github,
  Save,
  X,
  Target,
  Hash,
  Bell,
  BellOff,
  MessageSquare,
  Globe,
  Users
} from 'lucide-react';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function Profile() {
  const { profile, user, isPending, isRejected } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    department: '',
    major: '',
    bio: '',
    interests: '',
    socialLinks: {
      instagram: '',
      linkedin: '',
      twitter: '',
      github: ''
    },
    notificationPreferences: {
      privateMessages: true,
      communityUpdates: true,
      groupActivity: true,
      announcements: true
    }
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        fullName: profile.fullName || '',
        department: profile.department || '',
        major: profile.major || '',
        bio: profile.bio || '',
        interests: profile.interests?.join(', ') || '',
        socialLinks: {
          instagram: profile.socialLinks?.instagram || '',
          linkedin: profile.socialLinks?.linkedin || '',
          twitter: profile.socialLinks?.twitter || '',
          github: profile.socialLinks?.github || ''
        },
        notificationPreferences: {
          privateMessages: profile.notificationPreferences?.privateMessages ?? true,
          communityUpdates: profile.notificationPreferences?.communityUpdates ?? true,
          groupActivity: profile.notificationPreferences?.groupActivity ?? true,
          announcements: profile.notificationPreferences?.announcements ?? true
        }
      });
    }
  }, [profile]);

  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        fullName: formData.fullName,
        department: formData.department,
        major: formData.major,
        bio: formData.bio,
        interests: formData.interests.split(',').map(i => i.trim()).filter(i => i !== ''),
        socialLinks: formData.socialLinks,
        notificationPreferences: formData.notificationPreferences,
        updatedAt: serverTimestamp()
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
      alert('Failed to update profile. Security protocols active.');
    } finally {
      setLoading(false);
    }
  };

  if (!profile) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
       {/* Profile Header Card */}
       <div className="bg-black/40 backdrop-blur-3xl border border-white/5 rounded-[3.5rem] p-8 md:p-14 relative overflow-hidden shadow-2xl">
          <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-10">
             <div className="relative group shrink-0">
                <div className="w-48 h-48 rounded-[3rem] bg-indigo-600/10 overflow-hidden border-2 border-white/5 shadow-2xl relative transition-transform duration-500 group-hover:scale-105">
                   {profile.profileImage ? (
                      <img src={profile.profileImage} className="w-full h-full object-cover" />
                   ) : (
                      <div className="w-full h-full flex items-center justify-center text-6xl font-black text-indigo-500/30 font-sans">
                         {profile.fullName.charAt(0)}
                      </div>
                   )}
                </div>
                <button 
                  onClick={() => alert('Dermal imaging scan locked. Approved personnel only.')}
                  className="absolute -bottom-2 -right-2 p-4 bg-indigo-600 text-white rounded-[1.5rem] shadow-[0_10px_20px_rgba(79,70,229,0.3)] hover:scale-110 transition-all active:scale-95 z-20"
                >
                   <Camera className="w-6 h-6" />
                </button>
             </div>

             <div className="text-center md:text-left flex-1 min-w-0">
                <div className="flex flex-col md:flex-row md:items-center gap-4 mb-6">
                   <h1 className="text-5xl font-black text-white tracking-tighter leading-none">{profile.fullName}</h1>
                   <div className={cn(
                     "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] self-center md:self-auto backdrop-blur-md border",
                     profile.role === 'admin' ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                   )}>
                      {profile.role === 'admin' ? 'Security Administrator' : 'Verified Member'}
                   </div>
                </div>
                
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-slate-500 text-xs font-bold uppercase tracking-widest mb-8">
                   <span className="flex items-center gap-2 text-indigo-400/80"><Book className="w-4 h-4" /> {profile.department || 'Sector Alpha'}</span>
                   <span className="flex items-center gap-2"><Target className="w-4 h-4" /> {profile.major || 'Specialization Unknown'}</span>
                   <span className="flex items-center gap-2"><Calendar className="w-4 h-4" /> Joined Oct 2024</span>
                   <span className="flex items-center gap-2 lowercase tracking-normal font-medium text-slate-400"><Mail className="w-4 h-4" /> {profile.email}</span>
                </div>

                <div className="flex flex-wrap justify-center md:justify-start gap-4">
                   <button 
                     onClick={() => setIsEditing(!isEditing)}
                     className={cn(
                       "px-6 md:px-8 py-3 md:py-3.5 rounded-[1.25rem] text-[10px] md:text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 active:scale-95 shadow-xl",
                       isEditing ? "bg-rose-500 text-white shadow-rose-500/20" : "bg-indigo-600 text-white shadow-indigo-500/20 hover:bg-indigo-500"
                     )}
                   >
                     {isEditing ? <><X className="w-4 h-4" /> Cancel</> : <><Edit3 className="w-4 h-4" /> Sync Profile</>}
                   </button>
                   
                   <div className="flex items-center gap-2">
                     {profile.socialLinks?.instagram && (
                       <a href={profile.socialLinks.instagram} target="_blank" rel="noreferrer" className="w-11 h-11 bg-white/5 border border-white/5 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all">
                         <Instagram className="w-5 h-5" />
                       </a>
                     )}
                     {profile.socialLinks?.linkedin && (
                       <a href={profile.socialLinks.linkedin} target="_blank" rel="noreferrer" className="w-11 h-11 bg-white/5 border border-white/5 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all">
                         <Linkedin className="w-5 h-5" />
                       </a>
                     )}
                     {profile.socialLinks?.github && (
                       <a href={profile.socialLinks.github} target="_blank" rel="noreferrer" className="w-11 h-11 bg-white/5 border border-white/5 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all">
                         <Github className="w-5 h-5" />
                       </a>
                     )}
                   </div>
                </div>
             </div>
          </div>

          {/* Status Badge */}
          {(isPending || isRejected) && (
            <div className="mt-12 p-5 rounded-[2rem] bg-rose-500/5 border border-rose-500/10 flex items-center gap-4 text-rose-500">
               <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                  <ShieldAlert className="w-6 h-6" />
               </div>
               <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1">Clearance Alert</p>
                  <p className="text-sm font-bold opacity-80">Encryption status: {profile.approvalStatus.toUpperCase()} • Awaiting admin handshake.</p>
               </div>
            </div>
          )}

          {/* BG Decoration */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500/10 blur-[120px] rounded-full pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-violet-600/5 blur-[120px] rounded-full pointer-events-none" />
       </div>

       <AnimatePresence mode="wait">
         {isEditing ? (
            <motion.form 
              key="edit-form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              onSubmit={handleSave}
              className="bg-black/40 backdrop-blur-3xl border border-white/5 rounded-[3rem] p-8 md:p-12 shadow-2xl"
            >
               <div className="flex items-center justify-between mb-10 pb-6 border-b border-white/5">
                  <h2 className="text-xl font-black text-white uppercase tracking-[0.2em]">Synchronization Console</h2>
                  <button 
                    type="submit" 
                    disabled={loading}
                    className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-3 shadow-xl shadow-emerald-500/20 active:scale-95"
                  >
                    <Save className="w-4 h-4" /> Save Changes
                  </button>
               </div>

               <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                     <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]">Core Identity</p>
                     <div className="space-y-4">
                        <div>
                           <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2 px-1">Full Name</label>
                           <input 
                             type="text" 
                             value={formData.fullName}
                             onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                             className="w-full bg-slate-900/50 border border-white/5 rounded-2xl p-4 text-white placeholder:text-slate-700 focus:outline-none focus:border-indigo-500/30"
                           />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div>
                              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2 px-1">Sector (Dept)</label>
                              <input 
                                type="text" 
                                value={formData.department}
                                onChange={(e) => setFormData({...formData, department: e.target.value})}
                                className="w-full bg-slate-900/50 border border-white/5 rounded-2xl p-4 text-white focus:outline-none focus:border-indigo-500/30"
                              />
                           </div>
                           <div>
                              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2 px-1">Academic Major</label>
                              <input 
                                type="text" 
                                value={formData.major}
                                onChange={(e) => setFormData({...formData, major: e.target.value})}
                                className="w-full bg-slate-900/50 border border-white/5 rounded-2xl p-4 text-white focus:outline-none focus:border-indigo-500/30"
                              />
                           </div>
                        </div>
                        <div>
                           <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2 px-1">Interests (Comma Separated)</label>
                           <input 
                             type="text" 
                             placeholder="Quantum Physics, AI, Cybernetics..."
                             value={formData.interests}
                             onChange={(e) => setFormData({...formData, interests: e.target.value})}
                             className="w-full bg-slate-900/50 border border-white/5 rounded-2xl p-4 text-white focus:outline-none focus:border-indigo-500/30"
                           />
                        </div>
                        <div>
                           <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2 px-1">Public Bio</label>
                           <textarea 
                             rows={4}
                             value={formData.bio}
                             onChange={(e) => setFormData({...formData, bio: e.target.value})}
                             className="w-full bg-slate-900/50 border border-white/5 rounded-3xl p-6 text-white focus:outline-none focus:border-indigo-500/30 resize-none"
                           />
                        </div>
                     </div>
                  </div>

                  <div className="space-y-6">
                     <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]">Signal Links (Social)</p>
                     <div className="space-y-4">
                        <div className="relative">
                           <Instagram className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                           <input 
                             type="url" 
                             placeholder="Instagram Link"
                             value={formData.socialLinks.instagram}
                             onChange={(e) => setFormData({...formData, socialLinks: {...formData.socialLinks, instagram: e.target.value}})}
                             className="w-full bg-slate-900/50 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-indigo-500/30"
                           />
                        </div>
                        <div className="relative">
                           <Linkedin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                           <input 
                             type="url" 
                             placeholder="LinkedIn Link"
                             value={formData.socialLinks.linkedin}
                             onChange={(e) => setFormData({...formData, socialLinks: {...formData.socialLinks, linkedin: e.target.value}})}
                             className="w-full bg-slate-900/50 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-indigo-500/30"
                           />
                        </div>
                        <div className="relative">
                           <Twitter className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                           <input 
                             type="url" 
                             placeholder="X (Twitter) Link"
                             value={formData.socialLinks.twitter}
                             onChange={(e) => setFormData({...formData, socialLinks: {...formData.socialLinks, twitter: e.target.value}})}
                             className="w-full bg-slate-900/50 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-indigo-500/30"
                           />
                        </div>
                        <div className="relative">
                           <Github className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                           <input 
                             type="url" 
                             placeholder="GitHub Link"
                             value={formData.socialLinks.github}
                             onChange={(e) => setFormData({...formData, socialLinks: {...formData.socialLinks, github: e.target.value}})}
                             className="w-full bg-slate-900/50 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-indigo-500/30"
                           />
                        </div>
                     </div>
                  </div>
               </div>

               {/* Notification Settings */}
               <div className="mt-12 pt-8 border-t border-white/5">
                  <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-8 px-2 tracking-widest">Signal Optimization (Notifications)</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="flex items-center justify-between p-6 bg-slate-900/40 border border-white/5 rounded-3xl group transition-all hover:bg-slate-900/60 shadow-inner">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                              <MessageSquare className="w-5 h-5" />
                           </div>
                           <div>
                              <p className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Private Pulses</p>
                              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">DM synchronization alerts</p>
                           </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData({
                            ...formData, 
                            notificationPreferences: {
                              ...formData.notificationPreferences, 
                              privateMessages: !formData.notificationPreferences.privateMessages
                            }
                          })}
                          className={cn(
                            "w-14 h-8 rounded-full p-1 transition-all flex items-center shadow-inner",
                            formData.notificationPreferences.privateMessages ? "bg-indigo-600" : "bg-slate-800"
                          )}
                        >
                           <motion.div 
                             animate={{ x: formData.notificationPreferences.privateMessages ? 24 : 0 }}
                             className="w-6 h-6 bg-white rounded-full shadow-lg"
                           />
                        </button>
                     </div>

                     <div className="flex items-center justify-between p-6 bg-slate-900/40 border border-white/5 rounded-3xl group transition-all hover:bg-slate-900/60 shadow-inner">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                              <Globe className="w-5 h-5" />
                           </div>
                           <div>
                              <p className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Grid Handshakes</p>
                              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Community broadside updates</p>
                           </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData({
                            ...formData, 
                            notificationPreferences: {
                              ...formData.notificationPreferences, 
                              communityUpdates: !formData.notificationPreferences.communityUpdates
                            }
                          })}
                          className={cn(
                            "w-14 h-8 rounded-full p-1 transition-all flex items-center shadow-inner",
                            formData.notificationPreferences.communityUpdates ? "bg-emerald-600" : "bg-slate-800"
                          )}
                        >
                           <motion.div 
                             animate={{ x: formData.notificationPreferences.communityUpdates ? 24 : 0 }}
                             className="w-6 h-6 bg-white rounded-full shadow-lg"
                           />
                        </button>
                     </div>

                     <div className="flex items-center justify-between p-6 bg-slate-900/40 border border-white/5 rounded-3xl group transition-all hover:bg-slate-900/60 shadow-inner">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-400">
                              <Users className="w-5 h-5" />
                           </div>
                           <div>
                              <p className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Squad Resonance</p>
                              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Group activity & invites</p>
                           </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData({
                            ...formData, 
                            notificationPreferences: {
                              ...formData.notificationPreferences, 
                              groupActivity: !formData.notificationPreferences.groupActivity
                            }
                          })}
                          className={cn(
                            "w-14 h-8 rounded-full p-1 transition-all flex items-center shadow-inner",
                            formData.notificationPreferences.groupActivity ? "bg-violet-600" : "bg-slate-800"
                          )}
                        >
                           <motion.div 
                             animate={{ x: formData.notificationPreferences.groupActivity ? 24 : 0 }}
                             className="w-6 h-6 bg-white rounded-full shadow-lg"
                           />
                        </button>
                     </div>

                     <div className="flex items-center justify-between p-6 bg-slate-900/40 border border-white/5 rounded-3xl group transition-all hover:bg-slate-900/60 shadow-inner">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400">
                              <Bell className="w-5 h-5" />
                           </div>
                           <div>
                              <p className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Priority Overrides</p>
                              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Critical system announcements</p>
                           </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData({
                            ...formData, 
                            notificationPreferences: {
                              ...formData.notificationPreferences, 
                              announcements: !formData.notificationPreferences.announcements
                            }
                          })}
                          className={cn(
                            "w-14 h-8 rounded-full p-1 transition-all flex items-center shadow-inner",
                            formData.notificationPreferences.announcements ? "bg-amber-600" : "bg-slate-800"
                          )}
                        >
                           <motion.div 
                             animate={{ x: formData.notificationPreferences.announcements ? 24 : 0 }}
                             className="w-6 h-6 bg-white rounded-full shadow-lg"
                           />
                        </button>
                     </div>
                  </div>
               </div>
            </motion.form>
         ) : (
           <motion.div 
             key="profile-content"
             initial={{ opacity: 0, scale: 0.98 }}
             animate={{ opacity: 1, scale: 1 }}
             exit={{ opacity: 0, scale: 0.98 }}
             className="grid md:grid-cols-3 gap-8"
           >
              <div className="md:col-span-2 space-y-8">
                 <section className="bg-black/40 backdrop-blur-3xl border border-white/5 rounded-[3rem] p-10 md:p-14 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:opacity-20 transition-opacity">
                       <Book className="w-24 h-24" />
                    </div>
                    <h2 className="text-xl font-black text-white mb-8 flex items-center gap-4 uppercase tracking-[0.2em]">
                       <div className="w-10 h-10 rounded-xl bg-indigo-600/20 flex items-center justify-center text-indigo-400">
                          <User className="w-5 h-5" />
                       </div>
                       Personal Brief
                    </h2>
                    <p className="text-slate-400 leading-[2] text-lg font-medium">
                       {profile.bio || "Secure transmission received: No personal data provided. Update coordinates to establish local identity."}
                    </p>
                    
                    {profile.interests && profile.interests.length > 0 && (
                      <div className="mt-12">
                         <div className="flex items-center gap-3 mb-6">
                            <Hash className="w-4 h-4 text-indigo-500" />
                            <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]">Interest Matrix</p>
                         </div>
                         <div className="flex flex-wrap gap-2">
                            {profile.interests.map((interest, i) => (
                              <span key={i} className="px-5 py-2.5 bg-white/[0.03] border border-white-5 rounded-[1.25rem] text-[10px] font-black text-slate-300 uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all cursor-default">
                                {interest}
                              </span>
                            ))}
                         </div>
                      </div>
                    )}
                 </section>

                 <section className="bg-black/40 backdrop-blur-3xl border border-white/5 rounded-[3rem] p-10 md:p-14 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-10 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
                       <Bell className="w-24 h-24" />
                    </div>
                    <h2 className="text-xl font-black text-white mb-8 flex items-center gap-4 uppercase tracking-[0.2em]">
                       <div className="w-10 h-10 rounded-xl bg-violet-600/20 flex items-center justify-center text-violet-400">
                          <Bell className="w-5 h-5" />
                       </div>
                       Signal Protocols
                    </h2>
                    
                    <div className="grid md:grid-cols-2 gap-6">
                       <div className="flex items-center gap-4 p-5 rounded-2xl bg-white/[0.02] border border-white-[0.03]">
                          {profile.notificationPreferences?.privateMessages !== false ? <Bell className="text-emerald-400 w-5 h-5" /> : <BellOff className="text-slate-600 w-5 h-5" />}
                          <div className="min-w-0">
                             <p className="text-[10px] font-black text-white uppercase tracking-widest truncate">DM Synchronization</p>
                             <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{profile.notificationPreferences?.privateMessages !== false ? 'Active' : 'Muted'}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-4 p-5 rounded-2xl bg-white/[0.02] border border-white-[0.03]">
                          {profile.notificationPreferences?.communityUpdates !== false ? <Globe className="text-indigo-400 w-5 h-5" /> : <BellOff className="text-slate-600 w-5 h-5" />}
                          <div className="min-w-0">
                             <p className="text-[10px] font-black text-white uppercase tracking-widest truncate">Grid handshakes</p>
                             <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{profile.notificationPreferences?.communityUpdates !== false ? 'Active' : 'Muted'}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-4 p-5 rounded-2xl bg-white/[0.02] border border-white-[0.03]">
                          {profile.notificationPreferences?.groupActivity !== false ? <Users className="text-violet-400 w-5 h-5" /> : <BellOff className="text-slate-600 w-5 h-5" />}
                          <div className="min-w-0">
                             <p className="text-[10px] font-black text-white uppercase tracking-widest truncate">Squad Resonance</p>
                             <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{profile.notificationPreferences?.groupActivity !== false ? 'Active' : 'Muted'}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-4 p-5 rounded-2xl bg-white/[0.02] border border-white-[0.03]">
                          {profile.notificationPreferences?.announcements !== false ? <ShieldCheck className="text-amber-400 w-5 h-5" /> : <BellOff className="text-slate-600 w-5 h-5" />}
                          <div className="min-w-0">
                             <p className="text-[10px] font-black text-white uppercase tracking-widest truncate">Priority Overrides</p>
                             <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{profile.notificationPreferences?.announcements !== false ? 'Active' : 'Muted'}</p>
                          </div>
                       </div>
                    </div>
                 </section>
              </div>

              <div className="space-y-8">
                 <section className="bg-black/40 backdrop-blur-3xl border border-white/5 rounded-[3rem] p-10 shadow-2xl overflow-hidden relative">
                    <h2 className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-8 px-2">Account Management</h2>
                    <div className="space-y-4 relative z-10">
                       <button 
                         onClick={() => alert('Credential reset requires admin signal via secure link.')}
                         className="w-full py-5 rounded-[1.5rem] bg-white/[0.02] hover:bg-white/[0.05] border border-white-[0.03] text-slate-400 hover:text-white text-[10px] font-black uppercase tracking-[0.2em] transition-all text-left px-6 flex items-center justify-between group"
                       >
                          Update Encryption
                          <Target className="w-4 h-4 opacity-40 group-hover:rotate-45 transition-transform" />
                       </button>
                       <button 
                         onClick={handleLogout}
                         className="w-full py-5 rounded-[1.5rem] bg-rose-500/[0.03] hover:bg-rose-500/[0.08] border border-rose-500/10 text-rose-500/80 hover:text-rose-500 text-[10px] font-black uppercase tracking-[0.2em] transition-all text-left px-6 flex items-center justify-between group"
                       >
                          Terminate Uplink
                          <LogOut className="w-4 h-4 opacity-60 group-hover:translate-x-1 transition-transform" />
                       </button>
                    </div>
                    <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-indigo-500/5 blur-[40px] rounded-full"></div>
                 </section>
              </div>
           </motion.div>
         )}
       </AnimatePresence>
    </div>
  );
}
