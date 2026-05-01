import React from 'react';
import { motion } from 'motion/react';
import { Clock, ShieldCheck, Mail, LogOut } from 'lucide-react';
import { authService } from '../services/authService';
import { useNavigate } from 'react-router-dom';

export default function Pending() {
  const navigate = useNavigate();
  
  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-950 to-slate-950 mt-[27px]">
      <div className="max-w-md w-full text-center">
         <motion.div
           initial={{ scale: 0.8, opacity: 0 }}
           animate={{ scale: 1, opacity: 1 }}
           className="w-24 h-24 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-8 relative"
         >
            <Clock className="text-indigo-400 w-12 h-12 animate-pulse" />
            <div className="absolute inset-0 bg-indigo-500/20 blur-2xl rounded-full -z-10" />
         </motion.div>

         <h1 className="text-3xl font-bold text-white mb-4">Application Pending</h1>
         <p className="text-slate-400 mb-8 leading-relaxed">
            Your request to join FriendSpace is currently being reviewed by our moderation team. We'll send an email to your university address once a decision is made.
         </p>

         <div className="bg-slate-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 space-y-4 mb-8">
            <div className="flex items-center gap-4 text-left">
               <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="text-indigo-400 w-5 h-5" />
               </div>
               <div>
                  <p className="text-sm font-bold">Manual Verification</p>
                  <p className="text-xs text-slate-500">Ensuring a safe environment for all students.</p>
               </div>
            </div>
            <div className="flex items-center gap-4 text-left">
               <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Mail className="text-indigo-400 w-5 h-5" />
               </div>
               <div>
                  <p className="text-sm font-bold">Email Notification</p>
                  <p className="text-xs text-slate-500">Check your inbox for updates in the next 24-48h.</p>
               </div>
            </div>
         </div>

         <button 
           onClick={handleLogout}
           className="text-slate-500 hover:text-slate-300 flex items-center justify-center gap-2 mx-auto text-sm font-medium transition-colors"
         >
           <LogOut className="w-4 h-4" />
           Logout for now
         </button>
      </div>
    </div>
  );
}
