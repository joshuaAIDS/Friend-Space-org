import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { authService } from '../services/authService';
import { Trophy, Mail, Lock, UserPlus, AlertCircle, User } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }

    setLoading(true);

    try {
      await authService.signup(email, password, fullName);
      navigate('/join-request');
    } catch (err: any) {
      setError(err.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      await authService.loginWithGoogle();
      navigate('/join-request');
    } catch (err: any) {
      setError(err.message || 'Failed to sign up with Google');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0B10] flex items-center justify-center p-6 relative overflow-hidden font-sans mt-[27px]">
      {/* Ambient Glows */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute top-1/2 right-0 -translate-y-1/2 w-96 h-96 bg-violet-600/10 rounded-full blur-[120px] pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg relative z-10"
      >
        <div className="text-center mb-10">
           <Link to="/" className="inline-flex items-center gap-3 mb-8 group">
              <img src="/logo.svg" alt="FriendSpace" className="h-20 w-auto object-contain group-hover:scale-105 transition-transform" />
           </Link>
           <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">Access Request</h1>
           <p className="text-slate-400 font-medium tracking-wide text-sm opacity-80 uppercase tracking-[0.2em]">Recruiting Campus Elite</p>
        </div>

        <div className="bg-slate-900/10 backdrop-blur-2xl border border-white/5 p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
           
           {error && (
             <div className="mb-8 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center gap-3 text-rose-400 text-xs font-bold leading-relaxed">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p>{error}</p>
             </div>
           )}

           <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2.5">
                 <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Full Identity</label>
                 <div className="relative">
                    <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                    <input 
                      type="text" 
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-slate-950/50 border border-slate-800/50 rounded-2xl py-4 pr-4 pl-14 text-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/50 transition-all outline-none placeholder:text-slate-700 text-sm"
                      placeholder="Your Full Name"
                    />
                 </div>
              </div>

              <div className="space-y-2.5">
                 <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Quantum Address</label>
                 <div className="relative">
                    <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                    <input 
                      type="email" 
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-950/50 border border-slate-800/50 rounded-2xl py-4 pr-4 pl-14 text-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/50 transition-all outline-none placeholder:text-slate-700 text-sm"
                      placeholder="student@university.edu"
                    />
                 </div>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                  <div className="space-y-2.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Access Key</label>
                    <div className="relative">
                        <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                        <input 
                          type="password" 
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full bg-slate-950/50 border border-slate-800/50 rounded-2xl py-4 pr-4 pl-14 text-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/50 transition-all outline-none placeholder:text-slate-700 text-sm"
                          placeholder="••••••••"
                        />
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Confirm</label>
                    <div className="relative">
                        <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                        <input 
                          type="password" 
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full bg-slate-950/50 border border-slate-800/50 rounded-2xl py-4 pr-4 pl-14 text-white focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/50 transition-all outline-none placeholder:text-slate-700 text-sm"
                          placeholder="••••••••"
                        />
                    </div>
                  </div>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4.5 rounded-2xl font-bold transition-all shadow-[0_0_20px_rgba(99,102,241,0.3)] flex items-center justify-center gap-3 active:scale-95 mt-4"
              >
                {loading ? <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-white"></div> : <><UserPlus className="w-5 h-5" /> Request Access</>}
              </button>
           </form>

           <div className="my-10 flex items-center gap-4 text-slate-800">
              <div className="h-px bg-white/5 flex-1" />
              <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-slate-600">Secure Alternate</span>
              <div className="h-px bg-white/5 flex-1" />
           </div>

           <button 
             onClick={handleGoogleSignup}
             disabled={loading}
             className={cn(
               "w-full bg-white text-black py-4.5 rounded-2xl font-bold transition-all hover:bg-slate-100 flex items-center justify-center gap-3 shadow-xl active:scale-95",
               loading && "opacity-50 cursor-not-allowed"
             )}
           >
              <img src="/google.svg" alt="Google" className="w-5 h-5" />
              Sign up with Identity
           </button>
        </div>

        <p className="mt-10 text-center text-slate-500 text-sm">
          Already cleared? <Link to="/login" className="text-indigo-400 font-bold hover:text-indigo-300">Proceed to Entrance</Link>
        </p>
      </motion.div>
    </div>
  );
}
