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
  const [showNotifications, setShowNotifications] = useState(false);
  const [isBugModalOpen, setIsBugModalOpen] = useState(false);

  const navItems = [
    { icon: MessageSquare, label: 'Chats', path: '/chat/private', show: true },
    { icon: Users, label: 'Community', path: '/chat/community', show: true },
    { icon: Trophy, label: 'Groups', path: '/groups', show: true },
    { icon: LayoutDashboard, label: 'Status', path: '/dashboard', show: true },
    { icon: ShieldCheck, label: 'Admin', path: '/admin', show: isAdmin },
    { icon: Megaphone, label: 'Announcements', path: '/announcements', show: true },
  ];

  return (
    <div className="h-dvh bg-[#111b21] text-[#e9edef] flex font-sans selection:bg-[#00a884]/30 relative overflow-hidden">
      {/* Navigation Rail (Desktop) */}
      <aside className="hidden md:flex w-[60px] bg-[#202c33] flex-col items-center py-4 z-50 border-r border-[#ffffff10] shrink-0">
        <div className="flex flex-col items-center gap-4 flex-1 w-full">
          {navItems.filter(item => item.show).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => cn(
                "p-2.5 rounded-full transition-all relative group",
                isActive 
                  ? "bg-[#374248] text-[#e9edef]" 
                  : "text-[#8696a0] hover:bg-[#374248] hover:text-[#e9edef]"
              )}
              title={item.label}
            >
              <item.icon className="w-6 h-6" />
              {location.pathname === item.path && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-[#00a884] rounded-r-full" />
              )}
              
              {/* Tooltip */}
              <div className="absolute left-full ml-2 px-2 py-1 bg-[#374248] text-xs font-medium rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">
                {item.label}
              </div>
            </NavLink>
          ))}
        </div>

        <div className="mt-auto flex flex-col items-center gap-4 w-full">
          <button 
             onClick={() => setIsBugModalOpen(true)}
             className="p-2.5 text-[#8696a0] hover:text-[#e9edef] hover:bg-[#374248] rounded-full transition-all"
             title="Report Bug"
          >
            <Bug className="w-6 h-6" />
          </button>
          
          <NavLink 
            to="/profile"
            className={({ isActive }) => cn(
              "w-10 h-10 rounded-full border border-[#ffffff10] overflow-hidden transition-all",
              isActive ? "ring-2 ring-[#00a884]" : "p-0.5"
            )}
          >
            {profile?.profileImage ? (
              <img src={profile.profileImage} className="w-full h-full object-cover rounded-full" />
            ) : (
              <div className="w-full h-full bg-[#374248] flex items-center justify-center">
                <User className="w-5 h-5 text-[#8696a0]" />
              </div>
            )}
          </NavLink>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#202c33] border-t border-[#ffffff10] flex items-center justify-around px-2 z-50">
        {navItems.filter(item => item.show).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => cn(
              "flex flex-col items-center justify-center gap-1 transition-all",
              isActive ? "text-[#00a884]" : "text-[#8696a0]"
            )}
          >
            <div className={cn(
               "px-4 py-1 rounded-full transition-all",
               location.pathname === item.path && "bg-[#374248]/50"
            )}>
              <item.icon className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col z-10 overflow-hidden relative min-w-0 min-h-0 bg-[#0b141a]">
        <div className="flex-1 overflow-y-auto pb-16 md:pb-0">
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
