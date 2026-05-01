import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth } from '../lib/firebase';
import { 
  LayoutDashboard, 
  MessageSquare, 
  Users, 
  Trophy, 
  Bell, 
  User,
  ShieldCheck,
  Megaphone,
  Search,
  Menu,
  X,
  Bug
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { BugReportModal } from './BugReportModal';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, isAdmin, isApproved } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isBugModalOpen, setIsBugModalOpen] = useState(false);

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', show: isApproved || isAdmin },
    { icon: MessageSquare, label: 'Community', path: '/chat/community', show: isApproved || isAdmin },
    { icon: Users, label: 'Private Chat', path: '/chat/private', show: isApproved || isAdmin },
    { icon: Trophy, label: 'Groups', path: '/groups', show: isApproved || isAdmin },
    { icon: Megaphone, label: 'Announcements', path: '/announcements', show: isApproved || isAdmin },
    { icon: User, label: 'Profile', path: '/profile', show: true },
    { icon: ShieldCheck, label: 'Admin', path: '/admin', show: isAdmin },
  ];

  const sidebarVisible = profile || isAdmin;

  return (
    <div className="h-dvh bg-[#05060A] text-slate-200 flex flex-col md:flex-row font-sans selection:bg-indigo-500/30 relative overflow-hidden">
      {/* Sidebar Toggle Button (Floating) */}
      <button 
        onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        className={cn(
          "fixed bottom-8 left-8 z-50 w-12 h-12 rounded-2xl bg-indigo-600 text-white shadow-2xl shadow-indigo-500/40 flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-90 border border-white/10 md:hidden",
          isSidebarCollapsed && "md:flex"
        )}
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Ambient Glow Effects */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-violet-600/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Sidebar - Desktop */}
      {sidebarVisible && (
        <aside className={cn(
          "hidden md:flex bg-black/40 backdrop-blur-3xl border-r border-white-[0.03] flex-col z-20 shadow-[20px_0_40px_rgba(0,0,0,0.4)] transition-all duration-500 ease-in-out overflow-hidden",
          isSidebarCollapsed ? "w-0 opacity-0 -translate-x-full" : "w-72 opacity-100 translate-x-0"
        )}>
          <div className="p-10 flex-1 overflow-y-auto">
            <div className="flex items-center justify-between mb-12">
              <img src="/logo.svg" alt="FriendSpace" className="h-10 w-auto object-contain" />
              <button 
                onClick={() => setIsSidebarCollapsed(true)}
                className="p-2 text-slate-500 hover:text-white transition-colors"
                title="Hide Access Bar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-6 px-4">Directives</p>

            <nav className="space-y-1 md:space-y-1.5">
              {navItems.filter(item => item.show).map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => cn(
                    "flex items-center gap-3 md:gap-4 px-4 md:px-5 py-3 md:py-4 rounded-[1.25rem] transition-all duration-300 group text-[10px] md:text-xs font-bold uppercase tracking-widest min-h-[44px]",
                    isActive 
                      ? "bg-white/5 text-white border border-white/10 shadow-[inset_0_0_20px_rgba(255,255,255,0.02)]" 
                      : "text-slate-500 hover:text-slate-200 hover:bg-white/[0.02]"
                  )}
                >
                  <item.icon className={cn(
                    "w-5 h-5 transition-transform duration-300 group-hover:scale-110",
                    location.pathname === item.path ? "text-indigo-500" : "text-slate-600"
                  )} />
                  <span>{item.label}</span>
                  {location.pathname === item.path && (
                    <motion.div 
                      layoutId="active-indicator"
                      className="ml-auto w-1.5 h-1.5 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(79,70,229,0.8)]"
                    />
                  )}
                </NavLink>
              ))}
            </nav>
            
            <div className="mt-8 pt-8 border-t border-white/[0.03]">
              <button 
                onClick={() => setIsBugModalOpen(true)}
                className="w-full flex items-center gap-4 px-5 py-4 rounded-[1.25rem] text-[10px] md:text-xs font-bold uppercase tracking-widest text-slate-500 hover:text-white hover:bg-white/[0.02] transition-all group"
              >
                <Bug className="w-5 h-5 text-slate-600 group-hover:text-amber-500 transition-colors" />
                <span>Report Bug</span>
              </button>
            </div>
          </div>


        </aside>
      )}

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 left-0 w-72 bg-slate-900 z-50 md:hidden flex flex-col border-r border-slate-800"
          >
            <div className="p-8">
              <div className="flex items-center justify-between mb-10">
                <img src="/logo.svg" alt="FriendSpace" className="h-10 w-auto object-contain" />
                <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-slate-400">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <nav className="space-y-2">
                {navItems.filter(item => item.show).map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive }) => cn(
                      "flex items-center gap-4 px-5 py-4 rounded-[1.25rem] transition-all min-h-[44px] text-xs font-bold uppercase tracking-widest",
                      isActive 
                        ? "bg-white/10 text-white border border-white/5" 
                        : "text-slate-500 hover:text-slate-200"
                    )}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="mt-8 pt-8 border-t border-white/[0.05]">
                <button 
                  onClick={() => {
                    setIsBugModalOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-4 px-5 py-4 rounded-[1.25rem] text-xs font-bold uppercase tracking-widest text-slate-500 hover:text-white transition-all"
                >
                  <Bug className="w-5 h-5 text-amber-500" />
                  <span>Report Anomaly</span>
                </button>
              </div>
            </div>
            
            <div className="mt-auto p-6 border-t border-white/[0.05]">
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col z-10 overflow-hidden relative min-w-0 min-h-0">
        {/* Top Header - Hidden for chats to avoid double headers */}
        {!location.pathname.startsWith('/chat') && (
          <header className="h-20 border-b border-white/[0.03] px-6 md:px-8 flex items-center justify-between bg-black/20 backdrop-blur-md relative">
            <div className="flex items-center gap-4 text-slate-200">
              <button 
                onClick={() => setIsMobileMenuOpen(true)}
                className="p-2 text-slate-500 hover:text-white md:hidden"
              >
                <Menu className="w-6 h-6" />
              </button>
              
              {isSidebarCollapsed && (
                <button 
                  onClick={() => setIsSidebarCollapsed(false)}
                  className="p-2.5 text-slate-500 hover:text-white transition-colors bg-white/5 rounded-xl border border-white/5 hidden md:flex items-center gap-2 group"
                >
                  <Menu className="w-5 h-5 group-hover:rotate-90 transition-transform" />
                  <span className="text-[10px] font-black uppercase tracking-widest px-1">Access Bar</span>
                </button>
              )}

              <div className={cn(isSidebarCollapsed && "md:ml-2")}>
                <h2 className="text-sm md:text-base font-black text-white uppercase tracking-[0.2em] leading-tight">
                  {location.pathname === '/dashboard' ? 'Operations' : navItems.find(n => n.path === location.pathname)?.label || 'Status'}
                </h2>
                <p className="text-[8px] text-slate-500 uppercase font-black tracking-widest hidden sm:block mt-0.5">Secure Environment Active • Sector Alpha</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 md:gap-4">
              <button 
                onClick={() => alert('Search is currently offline for your sector.')}
                className="p-2.5 text-slate-500 hover:text-white transition-colors hover:bg-white/5 rounded-xl border border-transparent hover:border-white/5"
              >
                <Search className="w-5 h-5" />
              </button>
              <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className={cn(
                    "p-2.5 text-slate-500 hover:text-white transition-colors relative hover:bg-white/5 rounded-xl border border-transparent hover:border-white/5",
                    showNotifications && "text-white bg-white/5 border-white/10"
                  )}
                >
                  <Bell className="w-5 h-5" />
                  <div className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-indigo-500 rounded-full border-2 border-black"></div>
                </button>
  
                <AnimatePresence>
                  {showNotifications && (
                    <>
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute top-full right-0 mt-4 w-80 bg-black/90 backdrop-blur-3xl border border-white/5 rounded-[2rem] shadow-2xl z-50 p-6"
                      >
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-6 px-2">Encrypted Signals</h3>
                        <div className="space-y-3">
                          <div className="p-4 bg-indigo-500/[0.03] border border-indigo-500/10 rounded-2xl">
                            <p className="text-[10px] text-indigo-400 font-black uppercase tracking-widest mb-1">Incoming Broadcast</p>
                            <p className="text-xs text-slate-400 font-medium leading-relaxed">New directive uploaded to announcements sector.</p>
                          </div>
                          <div className="p-4 hover:bg-white/[0.02] rounded-2xl transition-colors cursor-pointer border border-transparent hover:border-white/5">
                            <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Identity Alert</p>
                            <p className="text-xs text-slate-500 leading-relaxed">System scan complete. User profile verified.</p>
                          </div>
                        </div>
                      </motion.div>
                      <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                    </>
                  )}
                </AnimatePresence>
              </div>
  
              <div className="w-px h-6 bg-white/5 hidden sm:block"></div>
              
              {(isApproved || isAdmin) && (
                <button 
                  onClick={() => navigate(isAdmin ? '/announcements' : '/chat/private')}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 md:py-3 rounded-[1rem] text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-500/20 active:scale-95 flex items-center justify-center gap-2"
                >
                  <Megaphone className={cn("w-4 h-4", isAdmin && "animate-pulse")} />
                  <span>{isAdmin ? 'Broadcast' : 'Private Intel'}</span>
                </button>
              )}
            </div>
          </header>
        )}

        <div className={cn(
          "flex-1 md:overflow-auto min-h-0",
          location.pathname.startsWith('/chat') ? "p-0 overflow-hidden" : "p-4 md:p-8 overflow-auto"
        )}>
           {children}
        </div>
      </main>

      <BugReportModal 
        isOpen={isBugModalOpen} 
        onClose={() => setIsBugModalOpen(false)} 
      />
    </div>
  );
};
