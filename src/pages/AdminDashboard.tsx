import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import { JoinRequest, UserProfile } from '../types';
import { 
  Users, 
  CheckCircle2, 
  XCircle, 
  Search, 
  Filter, 
  MoreHorizontal,
  Mail,
  Building2,
  Calendar,
  ShieldCheck,
  Bug,
  AlertTriangle,
  History,
  ExternalLink
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { bugReportService, BugReport, BugSeverity, BugStatus } from '../services/bugReportService';

export default function AdminDashboard() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [users, setUsers] = useState<(UserProfile & { uid: string })[]>([]);
  const [bugs, setBugs] = useState<BugReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRequest, setActiveRequest] = useState<JoinRequest | null>(null);
  const [activeUser, setActiveUser] = useState<(UserProfile & { uid: string }) | null>(null);
  const [activeBug, setActiveBug] = useState<BugReport | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [filter, setFilter] = useState<'pending' | 'all' | 'members' | 'bugs'>('pending');

  useEffect(() => {
    if (!isAdmin && !authLoading) return;
    
    if (filter === 'bugs') {
      setLoading(true);
      bugReportService.getAllReports().then(b => {
        setBugs(b);
        setLoading(false);
      });
      return;
    }

    const unsubRequests = adminService.getRequests((reqs) => {
      setRequests(reqs);
      if (filter !== 'members') setLoading(false);
    });
    const unsubUsers = adminService.getUsers((u) => {
      setUsers(u);
      if (filter === 'members') setLoading(false);
    });
    return () => {
      unsubRequests();
      unsubUsers();
    };
  }, [filter, isAdmin, authLoading]);

  const handleUpdateBugStatus = async (reportId: string, status: BugStatus) => {
    try {
      await bugReportService.updateReportStatus(reportId, status, reviewNote);
      setReviewNote('');
      const updatedBugs = await bugReportService.getAllReports();
      setBugs(updatedBugs);
      if (activeBug?.reportId === reportId) {
        setActiveBug(updatedBugs.find(b => b.reportId === reportId) || null);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update bug status');
    }
  };

  const handleReview = async (requestId: string, status: 'approved' | 'rejected') => {
    if (!user) return;
    try {
      await adminService.reviewRequest(requestId, status, user.uid, reviewNote);
      setReviewNote('');
      setActiveRequest(null);
    } catch (err) {
      console.error(err);
      alert('Failed to review request');
    }
  };

  const filteredRequests = filter === 'pending' 
    ? requests.filter(r => r.status === 'pending')
    : requests;

  if (authLoading) return null;
  if (!isAdmin) return <div className="p-20 text-center text-slate-500 font-bold uppercase tracking-widest">Access Denied • Admin Clearance Required</div>;

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
         <div>
            <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">Command Center</h1>
            <p className="text-slate-400 font-medium opacity-80 uppercase tracking-[0.2em] text-[10px]">Registry & Access Control</p>
         </div>
         <div className="flex items-center gap-3 bg-slate-900/40 p-2 rounded-2xl border border-white/5 backdrop-blur-xl">
            <button 
              onClick={() => { setFilter('pending'); setActiveUser(null); setActiveBug(null); }}
              className={cn(
                "px-6 py-2.5 rounded-xl text-xs font-bold transition-all",
                filter === 'pending' ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.3)]" : "text-slate-500 hover:text-slate-300"
              )}
            >
              Pending
            </button>
            <button 
              onClick={() => { setFilter('all'); setActiveUser(null); setActiveBug(null); }}
              className={cn(
                "px-6 py-2.5 rounded-xl text-xs font-bold transition-all",
                filter === 'all' ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.3)]" : "text-slate-500 hover:text-slate-300"
              )}
            >
              All Signals
            </button>
            <button 
              onClick={() => { setFilter('members'); setActiveRequest(null); setActiveBug(null); }}
              className={cn(
                "px-6 py-2.5 rounded-xl text-xs font-bold transition-all",
                filter === 'members' ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.3)]" : "text-slate-500 hover:text-slate-300"
              )}
            >
              Members
            </button>
            <button 
              onClick={() => { setFilter('bugs'); setActiveRequest(null); setActiveUser(null); }}
              className={cn(
                "px-6 py-2.5 rounded-xl text-xs font-bold transition-all",
                filter === 'bugs' ? "bg-amber-600 text-white shadow-[0_0_15px_rgba(245,158,11,0.3)]" : "text-amber-500 hover:text-amber-400"
              )}
            >
              Bug Reports
            </button>
         </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-8">
         {/* List View */}
         <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between mb-4 px-2">
               <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-3">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
                  {filter === 'members' ? `Active Personnel (${users.length})` : 
                   filter === 'bugs' ? `System Anomalies (${bugs.length})` :
                   `Inbound Signals (${filteredRequests.length})`}
               </h2>
               <div className="flex items-center gap-3">
                  <button className="p-3 bg-slate-900/40 border border-white/5 rounded-xl text-slate-500 hover:text-slate-300 transition-colors"><Search className="w-4 h-4" /></button>
                  <button className="p-3 bg-slate-900/40 border border-white/5 rounded-xl text-slate-500 hover:text-slate-300 transition-colors"><Filter className="w-4 h-4" /></button>
               </div>
            </div>

            <div className="space-y-4">
               {loading ? (
                  <div className="animate-pulse space-y-4">
                     {[1, 2, 3].map(i => <div key={i} className="h-28 bg-slate-900/20 rounded-[2rem] border border-white/5" />)}
                  </div>
                ) : (filter === 'members' ? users.length === 0 : filter === 'bugs' ? bugs.length === 0 : filteredRequests.length === 0) ? (
                  <div className="py-24 text-center bg-slate-900/10 border border-dashed border-white/5 rounded-[3rem]">
                     <div className="w-20 h-20 bg-slate-900/50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 className="w-10 h-10 text-slate-800" />
                     </div>
                     <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Sector Clear • No {filter === 'pending' ? 'Pending' : ''} Data</p>
                  </div>
                ) : filter === 'members' ? (
                  users.map((u) => (
                     <motion.div
                       key={u.uid}
                       layoutId={u.uid}
                       onClick={() => setActiveUser(u)}
                       className={cn(
                         "p-6 rounded-[2rem] bg-slate-900/20 border transition-all hover:bg-slate-900 active:scale-[0.98] cursor-pointer group",
                         activeUser?.uid === u.uid 
                           ? "border-emerald-500/50 bg-emerald-500/[0.03] shadow-[0_0_25px_rgba(16,185,129,0.1)]" 
                           : "border-white/5"
                       )}
                     >
                       <div className="flex items-center gap-6">
                          <div className="w-16 h-16 rounded-[1.25rem] bg-slate-800/50 border border-white/5 flex items-center justify-center text-indigo-400 overflow-hidden shadow-xl ring-4 ring-slate-950">
                             {u.profileImage ? <img src={u.profileImage} className="w-full h-full object-cover" /> : <Users className="w-7 h-7" />}
                          </div>
                          <div className="flex-1 min-w-0">
                             <div className="flex items-center gap-3 mb-1">
                                <h3 className="font-bold text-lg text-white tracking-tight group-hover:text-indigo-400 transition-colors">{u.fullName}</h3>
                                {u.role === 'admin' && (
                                  <span className="bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full text-[8px] font-black uppercase flex items-center gap-1">
                                    <ShieldCheck className="w-2.5 h-2.5" /> Admin
                                  </span>
                                )}
                                <span className={cn(
                                  "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter",
                                  u.approvalStatus === 'approved' ? "bg-emerald-500/10 text-emerald-500" :
                                  u.approvalStatus === 'pending' ? "bg-amber-500/10 text-amber-500" :
                                  "bg-rose-500/10 text-rose-500"
                                )}>
                                  {u.approvalStatus}
                                </span>
                             </div>
                             <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest"><Mail className="w-3.5 h-3.5 text-indigo-500/50" /> {u.email}</span>
                             </div>
                          </div>
                          <div className="text-right hidden sm:block">
                             <div className="w-8 h-8 rounded-full bg-slate-800/50 border border-white/5 flex items-center justify-center text-slate-600 ml-auto group-hover:text-indigo-400 transition-colors">
                                <MoreHorizontal className="w-4 h-4" />
                             </div>
                          </div>
                       </div>
                     </motion.div>
                  ))
                ) : filter === 'bugs' ? (
                  bugs.map((bug) => (
                    <motion.div
                       key={bug.reportId}
                       layoutId={bug.reportId}
                       onClick={() => setActiveBug(bug)}
                       className={cn(
                         "p-6 rounded-[2rem] bg-slate-900/20 border transition-all hover:bg-slate-900 active:scale-[0.98] cursor-pointer group",
                         activeBug?.reportId === bug.reportId 
                           ? "border-amber-500/50 bg-amber-500/[0.03] shadow-[0_0_25px_rgba(245,158,11,0.1)]" 
                           : "border-white/5"
                       )}
                     >
                       <div className="flex items-center gap-6">
                          <div className={cn(
                            "w-16 h-16 rounded-[1.25rem] bg-slate-800/50 border flex items-center justify-center shadow-xl ring-4 ring-slate-950",
                            bug.severity === BugSeverity.CRITICAL ? "border-red-500/30 text-red-500" :
                            bug.severity === BugSeverity.HIGH ? "border-orange-500/30 text-orange-500" :
                            bug.severity === BugSeverity.MEDIUM ? "border-amber-500/30 text-amber-500" :
                            "border-emerald-500/30 text-emerald-500"
                          )}>
                             <Bug className="w-7 h-7" />
                          </div>
                          <div className="flex-1 min-w-0">
                             <div className="flex items-center gap-3 mb-1">
                                <h3 className="font-bold text-lg text-white tracking-tight group-hover:text-amber-400 transition-colors truncate">{bug.title}</h3>
                                <span className={cn(
                                   "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter",
                                   bug.status === BugStatus.OPEN ? "bg-red-500/10 text-red-500" :
                                   bug.status === BugStatus.IN_PROGRESS ? "bg-amber-500/10 text-amber-500" :
                                   "bg-emerald-500/10 text-emerald-500"
                                )}>
                                  {bug.status}
                                </span>
                             </div>
                             <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">
                                   FROM: {bug.fullName}
                                </span>
                             </div>
                          </div>
                          <div className="text-right hidden sm:block">
                             <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em] mb-2 leading-none">
                                LOGGED: {bug.reportedAt?.seconds ? format(new Date(bug.reportedAt.seconds * 1000), 'HH:mm') : 'NOW'}
                             </p>
                             <div className="w-8 h-8 rounded-full bg-slate-800/50 border border-white/5 flex items-center justify-center text-slate-600 ml-auto group-hover:text-amber-400 transition-colors">
                                <MoreHorizontal className="w-4 h-4" />
                             </div>
                          </div>
                       </div>
                    </motion.div>
                  ))
                ) : (
                  filteredRequests.map((req) => (
                    <motion.div
                      key={req.requestId}
                      layoutId={req.requestId}
                      onClick={() => setActiveRequest(req)}
                      className={cn(
                        "p-6 rounded-[2rem] bg-slate-900/20 border transition-all hover:bg-slate-900 active:scale-[0.98] cursor-pointer group",
                        activeRequest?.requestId === req.requestId 
                          ? "border-indigo-500/50 bg-indigo-500/[0.03] shadow-[0_0_25px_rgba(99,102,241,0.1)]" 
                          : "border-white/5",
                        req.status === 'approved' && "border-emerald-500/20",
                        req.status === 'rejected' && "border-rose-500/20"
                      )}
                    >
                      <div className="flex items-center gap-6">
                         <div className="w-16 h-16 rounded-[1.25rem] bg-slate-800/50 border border-white/5 flex items-center justify-center text-indigo-400 overflow-hidden shadow-xl ring-4 ring-slate-950">
                            {req.profileImage ? <img src={req.profileImage} className="w-full h-full object-cover" /> : <Users className="w-7 h-7" />}
                         </div>
                         <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-1">
                               <h3 className="font-bold text-lg text-white tracking-tight group-hover:text-indigo-400 transition-colors">{req.fullName}</h3>
                               <span className={cn(
                                 "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter",
                                 req.status === 'pending' ? "bg-amber-500/10 text-amber-500" :
                                 req.status === 'approved' ? "bg-emerald-500/10 text-emerald-500" :
                                 "bg-rose-500/10 text-rose-500"
                               )}>
                                 {req.status}
                               </span>
                            </div>
                            <div className="flex items-center gap-4">
                               <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest"><Building2 className="w-3.5 h-3.5 text-indigo-500/50" /> {req.department}</span>
                               <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest"><Calendar className="w-3.5 h-3.5 text-indigo-500/50" /> {req.year}</span>
                            </div>
                         </div>
                         <div className="text-right hidden sm:block">
                            <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em] mb-2 leading-none">
                               STAMP: {(() => {
                                 if (req.requestedAt?.seconds) return format(new Date(req.requestedAt.seconds * 1000), 'MMM d');
                                 if (req.requestedAt instanceof Date) return format(req.requestedAt, 'MMM d');
                                 return 'PENDING';
                               })()}
                            </p>
                            <div className="w-8 h-8 rounded-full bg-slate-800/50 border border-white/5 flex items-center justify-center text-slate-600 ml-auto group-hover:text-indigo-400 transition-colors">
                               <MoreHorizontal className="w-4 h-4" />
                            </div>
                         </div>
                      </div>
                    </motion.div>
                  ))
                )}
            </div>
         </div>

         {/* Detail Panel */}
         <div className="lg:col-span-1">
            <AnimatePresence mode="wait">
               {activeBug ? (
                  <motion.div
                    key={activeBug.reportId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-slate-900/10 backdrop-blur-3xl border border-white/5 rounded-[2.5rem] p-10 sticky top-8 shadow-2xl relative overflow-hidden"
                  >
                     <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                     
                     <div className="flex items-center gap-4 mb-8">
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center border shadow-lg ring-4 ring-slate-950",
                          activeBug.severity === BugSeverity.CRITICAL ? "bg-red-500/10 border-red-500/20 text-red-500" :
                          activeBug.severity === BugSeverity.HIGH ? "bg-orange-500/10 border-orange-500/20 text-orange-500" :
                          "bg-amber-500/10 border-amber-500/20 text-amber-500"
                        )}>
                           <Bug className="w-6 h-6" />
                        </div>
                        <div>
                           <h2 className="text-xl font-bold text-white tracking-tight leading-tight">{activeBug.title}</h2>
                           <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Logged by {activeBug.fullName}</p>
                        </div>
                     </div>

                     <div className="space-y-6 mb-10">
                        <div>
                           <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600 mb-3 ml-1 flex items-center gap-2">
                             <AlertTriangle className="w-3 h-3" /> ANOMALY INTEL
                           </p>
                           <div className="p-5 bg-slate-950/50 rounded-2xl text-slate-300 leading-relaxed text-sm border border-white/5">
                              {activeBug.description}
                           </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                           <div className="p-4 bg-slate-950/30 rounded-xl border border-white/5">
                              <p className="text-[8px] font-bold text-slate-600 uppercase tracking-widest mb-1">Environment</p>
                              <p className="text-[10px] text-slate-400 font-medium truncate">{activeBug.platform || 'General'}</p>
                           </div>
                           <div className="p-4 bg-slate-950/30 rounded-xl border border-white/5">
                              <p className="text-[8px] font-bold text-slate-600 uppercase tracking-widest mb-1">Severity</p>
                              <p className={cn(
                                "text-[10px] font-black uppercase tracking-tighter",
                                activeBug.severity === BugSeverity.CRITICAL ? "text-red-500" : "text-amber-500"
                              )}>{activeBug.severity}</p>
                           </div>
                        </div>

                        {activeBug.resolutionNote && (
                          <div className="p-5 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
                             <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-500/70 mb-2 flex items-center gap-2">
                               <CheckCircle2 className="w-3 h-3" /> RESOLUTION LOG
                             </p>
                             <p className="text-sm text-slate-400 italic">"{activeBug.resolutionNote}"</p>
                          </div>
                        )}
                     </div>

                     <div className="space-y-4">
                        <textarea 
                           placeholder="Enter resolution notes..."
                           value={reviewNote}
                           onChange={(e) => setReviewNote(e.target.value)}
                           className="w-full bg-slate-950/80 border border-white/5 rounded-2xl p-5 text-xs text-white outline-none focus:border-amber-500/50 transition-all resize-none min-h-[100px] placeholder:text-slate-800 shadow-inner"
                        />
                        <div className="flex flex-wrap gap-3">
                           {activeBug.status !== BugStatus.RESOLVED && (
                             <button 
                               onClick={() => handleUpdateBugStatus(activeBug.reportId, BugStatus.RESOLVED)}
                               className="flex-1 min-w-[120px] flex items-center justify-center gap-2 bg-emerald-600 text-white py-4 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-emerald-500 transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] active:scale-95"
                             >
                                <CheckCircle2 className="w-4 h-4" /> RESOLVE
                             </button>
                           )}
                           {activeBug.status === BugStatus.OPEN && (
                             <button 
                               onClick={() => handleUpdateBugStatus(activeBug.reportId, BugStatus.IN_PROGRESS)}
                               className="flex-1 min-w-[120px] flex items-center justify-center gap-2 bg-amber-600 text-white py-4 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-amber-500 transition-all shadow-[0_0_20px_rgba(245,158,11,0.2)] active:scale-95"
                             >
                                <History className="w-4 h-4" /> TRACE
                             </button>
                           )}
                        </div>
                     </div>
                  </motion.div>
               ) : activeRequest ? (
                  <motion.div
                    key={activeRequest.requestId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-slate-900/10 backdrop-blur-3xl border border-white/5 rounded-[2.5rem] p-10 sticky top-8 shadow-2xl relative overflow-hidden"
                  >
                     <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                     
                     <div className="flex flex-col items-center text-center mb-10">
                        <div className="w-28 h-28 rounded-[2rem] bg-slate-900 overflow-hidden mb-6 ring-4 ring-slate-950 shadow-2xl border border-white/5">
                           {activeRequest.profileImage ? (
                             <img src={activeRequest.profileImage} className="w-full h-full object-cover" />
                           ) : (
                             <Users className="w-12 h-12 text-slate-700 m-8" />
                           )}
                        </div>
                        <h2 className="text-3xl font-bold mb-2 text-white tracking-tight">{activeRequest.fullName}</h2>
                        <a href={`mailto:${activeRequest.email}`} className="text-xs text-indigo-400 font-bold uppercase tracking-widest flex items-center gap-2 hover:opacity-80 transition-opacity">
                           <Mail className="w-4 h-4" /> {activeRequest.email}
                        </a>
                     </div>

                     <div className="space-y-8 mb-10">
                        <div>
                           <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600 mb-3 ml-1">MISSION CLEARANCE</p>
                           <div className="p-5 bg-slate-950/50 rounded-2xl text-slate-400 leading-relaxed text-sm border border-white/5 italic">
                              "{activeRequest.reason}"
                           </div>
                        </div>
                        {activeRequest.messageToAdmin && (
                          <div>
                             <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600 mb-3 ml-1">ENCRYPTED NOTE</p>
                             <div className="p-5 bg-slate-950/50 rounded-2xl text-indigo-400/80 leading-relaxed text-sm border border-indigo-500/10">
                                "{activeRequest.messageToAdmin}"
                             </div>
                          </div>
                        )}
                     </div>

                     {activeRequest.status === 'pending' && (
                       <div className="space-y-4">
                          <textarea 
                            placeholder="Log moderation notes..."
                            value={reviewNote}
                            onChange={(e) => setReviewNote(e.target.value)}
                            className="w-full bg-slate-950/80 border border-white/5 rounded-2xl p-5 text-xs text-white outline-none focus:border-indigo-500/50 transition-all resize-none min-h-[100px] placeholder:text-slate-800"
                          />
                          <div className="grid grid-cols-2 gap-4">
                             <button 
                               onClick={() => handleReview(activeRequest.requestId, 'rejected')}
                               className="flex items-center justify-center gap-2 bg-slate-950 border border-rose-500/20 text-rose-500/80 py-4.5 rounded-2xl font-bold text-[10px] uppercase tracking-widest hover:bg-rose-500/10 transition-all active:scale-95"
                             >
                                <XCircle className="w-4 h-4" /> DENY
                             </button>
                             <button 
                               onClick={() => handleReview(activeRequest.requestId, 'approved')}
                               className="flex items-center justify-center gap-2 bg-indigo-600 text-white py-4.5 rounded-2xl font-bold text-[10px] uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-[0_0_20px_rgba(99,102,241,0.2)] active:scale-95"
                             >
                                <CheckCircle2 className="w-4 h-4" /> AUTHORIZE
                             </button>
                          </div>
                       </div>
                     )}
                  </motion.div>
               ) : activeUser ? (
                  <motion.div
                    key={activeUser.uid}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-slate-900/10 backdrop-blur-3xl border border-white/5 rounded-[2.5rem] p-10 sticky top-8 shadow-2xl relative overflow-hidden"
                  >
                     <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                     
                     <div className="flex flex-col items-center text-center mb-10">
                        <div className="w-28 h-28 rounded-[2rem] bg-slate-900 overflow-hidden mb-6 ring-4 ring-slate-950 shadow-2xl border border-white/5">
                           {activeUser.profileImage ? (
                             <img src={activeUser.profileImage} className="w-full h-full object-cover" />
                           ) : (
                             <Users className="w-12 h-12 text-slate-700 m-8" />
                           )}
                        </div>
                        <h2 className="text-3xl font-bold mb-2 text-white tracking-tight">{activeUser.fullName}</h2>
                        <a href={`mailto:${activeUser.email}`} className="text-xs text-indigo-400 font-bold uppercase tracking-widest flex items-center gap-2 hover:opacity-80 transition-opacity">
                           <Mail className="w-4 h-4" /> {activeUser.email}
                        </a>
                        <div className="mt-4 flex items-center gap-2">
                           {activeUser.role === 'admin' && (
                             <span className="bg-indigo-500/10 text-indigo-400 px-3 py-1 rounded-xl text-[10px] font-black uppercase flex items-center gap-1.5 border border-indigo-500/20">
                               <ShieldCheck className="w-3.5 h-3.5" /> High Authority
                             </span>
                           )}
                        </div>
                     </div>

                     <div className="space-y-6 pt-6 border-t border-white/5">
                        <div className="flex justify-between items-center bg-slate-950/30 p-4 rounded-xl border border-white/5">
                           <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Department</span>
                           <span className="text-sm font-bold text-white">{activeUser.department || 'Not Specified'}</span>
                        </div>
                        <div className="flex justify-between items-center bg-slate-950/30 p-4 rounded-xl border border-white/5">
                           <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Academic Year</span>
                           <span className="text-sm font-bold text-white">{activeUser.year || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between items-center bg-slate-950/30 p-4 rounded-xl border border-white/5">
                           <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Login Method</span>
                           <span className="text-[10px] font-black text-indigo-400 uppercase tracking-tighter bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/10">{activeUser.provider}</span>
                        </div>
                     </div>
                  </motion.div>
               ) : (
                  <div className="h-full flex flex-col items-center justify-center py-32 bg-slate-900/10 border border-dashed border-white/5 rounded-[3rem] text-center px-10">
                     <div className="w-20 h-20 bg-slate-900/50 rounded-full flex items-center justify-center mb-6">
                        <Users className="w-10 h-10 text-slate-800" />
                     </div>
                     <p className="text-slate-600 font-bold uppercase tracking-widest text-[10px]">Awaiting Command • Select Entry</p>
                  </div>
               )}
            </AnimatePresence>
         </div>
      </div>
    </div>
  );
}
