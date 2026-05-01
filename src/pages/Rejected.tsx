import React from 'react';
import { motion } from 'motion/react';
import { XCircle, Undo2, LogOut, MessageCircle } from 'lucide-react';
import { authService } from '../services/authService';
import { useNavigate } from 'react-router-dom';

export default function Rejected() {
  const navigate = useNavigate();
  
  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-900/10 via-slate-950 to-slate-950 mt-[27px]">
      <div className="max-w-md w-full text-center">
         <motion.div
           initial={{ scale: 0.8, opacity: 0 }}
           animate={{ scale: 1, opacity: 1 }}
           className="w-24 h-24 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto mb-8 relative"
         >
            <XCircle className="text-rose-400 w-12 h-12" />
            <div className="absolute inset-0 bg-rose-500/20 blur-2xl rounded-full -z-10" />
         </motion.div>

         <h1 className="text-3xl font-bold text-white mb-4">Account Rejected</h1>
         <p className="text-slate-400 mb-8 leading-relaxed">
            We're sorry, but your application to join FriendSpace was not approved at this time. This may be due to missing information or failing to meet our verification criteria.
         </p>

         <div className="space-y-4 mb-12">
            <button 
              onClick={() => navigate('/join-request')}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white border border-rose-500/30 py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-3"
            >
               <Undo2 className="w-5 h-5" />
               Re-submit Application
            </button>
            <a 
              href="mailto:support@friendspace.edu"
              className="w-full bg-slate-800/50 text-slate-400 py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-3"
            >
               <MessageCircle className="w-5 h-5" />
               Contact Support
            </a>
         </div>

         <button 
           onClick={handleLogout}
           className="text-slate-500 hover:text-slate-300 flex items-center justify-center gap-2 mx-auto text-sm font-medium transition-colors"
         >
           <LogOut className="w-4 h-4" />
           Logout
         </button>
      </div>
    </div>
  );
}
