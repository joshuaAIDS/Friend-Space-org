import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Trophy, Shield, MessageSquare, Users, Sparkles, ChevronRight } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#0A0B10] text-slate-200 selection:bg-indigo-500/30 overflow-hidden relative font-sans mt-[27px]">
      {/* Ambient Glows */}
      <div className="absolute -top-48 -left-48 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 right-0 -translate-y-1/2 w-[500px] h-[500px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0A0B10]/10 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <img src="/logo.svg" alt="FriendSpace" className="h-8 md:h-10 w-auto object-contain" />
          </div>
          <div className="flex items-center gap-4 md:gap-6">
            <Link to="/login" className="text-xs md:text-sm font-black uppercase tracking-widest text-slate-400 hover:text-white transition-colors">Login</Link>
            <Link to="/signup" className="bg-white text-black px-4 md:px-6 py-2 md:py-2.5 rounded-full text-[10px] md:text-sm font-black uppercase tracking-widest hover:bg-slate-100 transition-all shadow-xl shadow-white/5 whitespace-nowrap">
              Join Now
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 md:pt-48 pb-16 md:pb-24 px-6 relative">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/50 border border-white/5 text-[10px] font-bold uppercase tracking-widest text-indigo-400 mb-8">
              <Sparkles className="w-3 h-3" />
              <span>Verified Campus Circle</span>
            </div>
            <h1 className="text-6xl lg:text-8xl font-bold leading-[1.1] mb-8 text-white tracking-tighter">
              Your Private <br /> Campus <span className="text-indigo-500">Universe.</span>
            </h1>
            <p className="text-lg lg:text-xl text-slate-400 mb-12 max-w-xl leading-relaxed">
              FriendSpace is a high-performance messaging platform designed for the academic inner circle. Secure, focused, and built for builders.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 md:gap-5">
              <Link to="/signup" className="group flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-500 text-white px-8 md:px-10 py-4 md:py-5 rounded-2xl md:rounded-[1.5rem] font-black uppercase tracking-widest text-sm md:text-lg transition-all shadow-2xl shadow-indigo-500/20 active:scale-95">
                Apply to Join
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/login" className="flex items-center justify-center gap-3 bg-slate-900/50 border border-white/5 text-white px-8 md:px-10 py-4 md:py-5 rounded-2xl md:rounded-[1.5rem] font-black uppercase tracking-widest text-sm md:text-lg transition-all hover:bg-slate-900 active:scale-95">
                Member Entrance
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="lg:col-span-5 relative"
          >
             <div className="aspect-square rounded-[3.5rem] bg-slate-900/40 border border-white/10 backdrop-blur-3xl overflow-hidden relative group shadow-2xl">
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=1000')] bg-cover bg-center opacity-30 mix-blend-overlay group-hover:scale-105 transition-transform duration-1000" />
                <div className="absolute inset-8 p-10 bg-slate-950/40 backdrop-blur-xl border border-white/5 rounded-[2.5rem] flex flex-col justify-end">
                   <div className="flex items-center gap-3 mb-4">
                      <div className="w-3 h-3 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                      <span className="text-xs font-bold text-white uppercase tracking-widest">Active Pulse</span>
                   </div>
                   <p className="text-xl font-bold text-slate-200">"Exclusive student sprint starting in Engineering channel at 8 PM."</p>
                </div>
             </div>
             
             {/* Floating elements */}
             <div className="absolute -top-10 -right-10 w-48 h-48 bg-indigo-500/20 blur-[80px] pointer-events-none" />
             <div className="absolute -bottom-12 -left-12 pt-[9px] pr-0 pl-[14px] pb-[11px] ml-[120px] mt-0 mr-0 mb-[-48px] bg-slate-900 border border-white/5 rounded-3xl shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
                      <Users className="w-6 h-6 text-indigo-400" />
                   </div>
                   <div>
                      <p className="text-sm font-bold text-white tracking-tight leading-none mb-1">1,240+</p>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none">Joined Circles</p>
                   </div>
                </div>
             </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 md:py-32 px-6 bg-gradient-to-b from-transparent to-slate-950/50 relative z-10">
         <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-6 md:gap-8">
            {[
              { 
                title: "Vetted Intelligence", 
                icon: Shield, 
                desc: "Every resident must verify their identity. We maintain a strict zero-noise, high-signal community." 
              },
              { 
                title: "Dark Mode Native", 
                icon: MessageSquare, 
                desc: "Built for long nights and deep work sessions. Our interface stays out of your way." 
              },
              { 
                title: "AI Guard System", 
                icon: Sparkles, 
                desc: "Our automated systems monitor sentiment and provide helpful community summaries." 
              }
            ].map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-8 md:p-12 rounded-[2.5rem] md:rounded-[3.5rem] bg-slate-900/20 border border-white/5 backdrop-blur-xl group hover:border-indigo-500/30 transition-all hover:bg-slate-900/30"
              >
                 <div className="w-14 h-14 md:w-16 md:h-16 bg-slate-800 rounded-[1.25rem] flex items-center justify-center mb-8 md:mb-10 group-hover:bg-indigo-600/20 border border-white/5 transition-all">
                    <feature.icon className="text-indigo-400 w-6 h-6 md:w-8 md:h-8" />
                 </div>
                 <h3 className="text-xl md:text-2xl font-bold mb-4 md:mb-5 text-white tracking-tight">{feature.title}</h3>
                 <p className="text-sm md:text-base text-slate-400 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
         </div>
      </section>

      <footer className="py-20 border-t border-white/5 text-center relative z-10">
         <p className="text-slate-600 font-bold uppercase tracking-widest text-[10px]">© 2024 FriendSpace • The Inner Circle</p>
      </footer>
    </div>
  );
}
