import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { chatService } from '../services/chatService';
import { Chat, Message, UserProfile } from '../types';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  Send, 
  User as UserIcon, 
  MessageSquare, 
  Search, 
  MoreHorizontal,
  ChevronLeft,
  Circle,
  Check,
  CheckCheck,
  Smile,
  Paperclip,
  Image as ImageIcon,
  File as FileIcon,
  X,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

export default function PrivateChats() {
  const { user, profile } = useAuth();
  const [members, setMembers] = useState<(UserProfile & { uid: string })[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadData = async () => {
      const allMembers = await chatService.getMembers();
      setMembers(allMembers);
      setLoading(false);
    };

    loadData();

    const unsubscribe = chatService.getUserPrivateChats(setChats);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (selectedChat) {
      const unsubscribeMessages = chatService.getMessages(selectedChat.chatId, setMessages);
      const unsubscribeTyping = chatService.listenTypingStatus(selectedChat.chatId, setTypingUsers);
      
      return () => {
        unsubscribeMessages();
        unsubscribeTyping();
        // Clear typing status on cleanup
        chatService.setTypingStatus(selectedChat.chatId, false);
      };
    }
  }, [selectedChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const handleStartChat = async (targetUser: UserProfile & { uid: string }) => {
    try {
      const chat = await chatService.getOrCreatePrivateChat(targetUser);
      setSelectedChat(chat);
      setSearchQuery('');
    } catch (error) {
      console.error('Failed to start chat:', error);
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    
    if (selectedChat) {
      chatService.setTypingStatus(selectedChat.chatId, true);
      
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      
      typingTimeoutRef.current = setTimeout(() => {
        chatService.setTypingStatus(selectedChat.chatId, false);
      }, 3000);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      chatService.setTypingStatus(selectedChat.chatId, false);
    }

    const text = newMessage;
    setNewMessage('');
    await chatService.sendMessage(selectedChat.chatId, text);
  };

  const onEmojiClick = (emojiData: any) => {
    setNewMessage(prev => prev + emojiData.emoji);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChat) return;

    // For larger files, we should inform the user or filter
    if (file.size > 1024 * 500) { // 500KB limit for base64 demo to avoid Firestore issues
      alert("File is too large for secure transmission. Limit 500KB.");
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Content = event.target?.result as string;
      const messageType = file.type.startsWith('image/') ? 'image' : 'file';
      
      await chatService.sendMessage(selectedChat.chatId, {
        text: `Shared a ${messageType}: ${file.name}`,
        messageType: messageType,
        fileUrl: base64Content,
        fileName: file.name
      });
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
    
    // Clear input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const filteredMembers = members.filter(m => 
    m.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getChatPartnerName = (chat: Chat) => {
    if (chat.type === 'community') return 'Community';
    // For private chats, find the other member's name
    // In a real app, you'd fetch this or store it in the chat object
    // For now, let's look in the members list if possible
    const partnerId = chat.members.find(id => id !== user?.uid);
    const partner = members.find(m => m.uid === partnerId);
    return partner?.fullName || 'Chat Partner';
  };

  const getChatPartnerImage = (chat: Chat) => {
    const partnerId = chat.members.find(id => id !== user?.uid);
    const partner = members.find(m => m.uid === partnerId);
    return partner?.profileImage;
  };

  return (
    <div className="h-full flex bg-[#08090C] overflow-hidden relative">
      {/* Sidebar - Chat List & User Search */}
      <div className={cn(
        "border-r border-white/5 flex flex-col transition-all duration-500 ease-in-out h-full bg-black/20 backdrop-blur-3xl relative overflow-hidden",
        isSidebarCollapsed 
          ? "w-0 md:w-20 opacity-0 md:opacity-100" 
          : "w-full md:w-80 lg:w-96 opacity-100",
        selectedChat && isSidebarCollapsed ? "hidden md:flex" : "flex"
      )}>
        <div className={cn(
          "p-6 md:p-8 border-b border-white/5 transition-all duration-500",
          isSidebarCollapsed ? "md:items-center" : "space-y-6"
        )}>
           <div className={cn(
             "flex items-center justify-between",
             isSidebarCollapsed && "md:flex-col md:gap-4"
           )}>
              {!isSidebarCollapsed && <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase">Private Intel</h1>}
              <button 
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className={cn(
                  "w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20 shadow-[0_0_15px_rgba(79,70,229,0.1)] transition-all hover:bg-indigo-500/20 active:scale-95",
                  isSidebarCollapsed && "md:w-12 md:h-12"
                )}
                title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              >
                 {isSidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
              </button>
           </div>
           
           {!isSidebarCollapsed && (
             <div className="relative group animate-in fade-in slide-in-from-top-2 duration-300">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-indigo-400 transition-colors" />
                <input 
                  type="text" 
                  placeholder="Search Personnel..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900/40 border border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-white placeholder:text-slate-700 focus:outline-none focus:border-indigo-500/30 transition-all font-medium"
                />
             </div>
           )}
        </div>

        <div className={cn(
          "flex-1 overflow-y-auto px-4 py-6 space-y-3 custom-scrollbar transition-all duration-500",
          isSidebarCollapsed && "md:px-2"
        )}>
          {searchQuery && !isSidebarCollapsed ? (
            <div className="space-y-4">
              <p className="text-[10px] font-black text-slate-700 uppercase tracking-widest px-4">Personnel Directory</p>
              {filteredMembers.map(m => (
                <button
                  key={m.uid}
                  onClick={() => handleStartChat(m)}
                  className="w-full flex items-center gap-4 p-4 rounded-3xl hover:bg-white/[0.03] border border-transparent hover:border-white/5 transition-all active:scale-98 group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center overflow-hidden border border-white/10 shadow-lg group-hover:border-indigo-500/30 transition-colors">
                    {m.profileImage ? <img src={m.profileImage} className="w-full h-full object-cover" /> : <UserIcon className="w-5 h-5 text-slate-600" />}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-bold text-sm text-slate-300 truncate group-hover:text-white transition-colors">{m.fullName}</p>
                    <p className="text-[10px] text-slate-600 truncate uppercase tracking-widest font-black mt-0.5">{m.department || 'Sector Alpha'}</p>
                  </div>
                </button>
              ))}
              {filteredMembers.length === 0 && (
                <p className="text-center py-10 text-xs text-slate-700 font-black uppercase tracking-widest">No Matches Found</p>
              )}
            </div>
          ) : (
            <>
              {chats.length > 0 ? (
                chats.map(chat => (
                  <button
                    key={chat.chatId}
                    onClick={() => {
                      setSelectedChat(chat);
                      if (window.innerWidth < 768) setIsSidebarCollapsed(true);
                    }}
                    className={cn(
                      "w-full flex items-center transition-all active:scale-98 group relative overflow-hidden",
                      isSidebarCollapsed 
                        ? "p-2 rounded-2xl justify-center" 
                        : "p-5 rounded-[2rem] gap-4",
                      selectedChat?.chatId === chat.chatId 
                        ? "bg-indigo-600/10 border border-indigo-500/20 shadow-[0_0_30px_rgba(79,70,229,0.05)]" 
                        : "hover:bg-white/[0.02] border border-transparent hover:border-white/5"
                    )}
                  >
                    <div className={cn(
                      "rounded-2xl bg-slate-800 flex items-center justify-center overflow-hidden border border-white/10 shadow-xl relative z-10 transition-transform group-hover:scale-105",
                      isSidebarCollapsed ? "w-10 h-10 md:w-12 md:h-12" : "w-14 h-14"
                    )}>
                      {getChatPartnerImage(chat) ? (
                        <img src={getChatPartnerImage(chat)} className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon className={cn(isSidebarCollapsed ? "w-5 h-5" : "w-6 h-6", "text-slate-600")} />
                      )}
                    </div>
                    {!isSidebarCollapsed && (
                      <div className="flex-1 text-left min-w-0 relative z-10 animate-in fade-in duration-300">
                        <div className="flex justify-between items-start mb-1">
                          <p className="font-bold text-sm md:text-base text-slate-200 truncate group-hover:text-white transition-colors tracking-tight">
                            {getChatPartnerName(chat)}
                          </p>
                          {chat.lastMessageTime && (
                             <span className="text-[9px] font-black text-slate-700 uppercase tracking-tighter">
                               {format(chat.lastMessageTime.toDate ? chat.lastMessageTime.toDate() : new Date(chat.lastMessageTime), 'HH:mm')}
                             </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate font-medium group-hover:text-slate-400 transition-colors">
                          {chat.lastMessage || 'Initiate communication...'}
                        </p>
                      </div>
                    )}
                    {selectedChat?.chatId === chat.chatId && !isSidebarCollapsed && (
                      <div className="absolute right-0 top-6 bottom-6 w-1 bg-indigo-500 rounded-l-full shadow-[0_0_10px_rgba(79,70,229,0.8)]"></div>
                    )}
                  </button>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center py-20 text-center px-6">
                  <div className={cn(
                    "rounded-[2rem] bg-slate-900/50 flex items-center justify-center mb-8 border border-white/[0.03] shadow-inner transition-all",
                    isSidebarCollapsed ? "w-12 h-12" : "w-20 h-20"
                  )}>
                    <Search className={cn(isSidebarCollapsed ? "w-5 h-5" : "w-8 h-8", "text-slate-800")} />
                  </div>
                  {!isSidebarCollapsed && <p className="text-[10px] font-black text-slate-700 uppercase tracking-[0.2em] leading-loose">Secure Channels Inactive<br/>Search Personnel to Begin</p>}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={cn(
        "flex-1 flex flex-col bg-black/40 relative min-w-0",
        (selectedChat && isSidebarCollapsed) ? "flex" : "hidden md:flex"
      )}>
        {selectedChat ? (
          <>
            {/* Header */}
            <div className="h-24 border-b border-white/5 px-6 md:px-10 flex items-center justify-between backdrop-blur-3xl bg-black/20 relative z-20">
               <div className="flex items-center gap-5">
                  <button 
                    onClick={() => {
                      if (isSidebarCollapsed) {
                        setIsSidebarCollapsed(false);
                      } else {
                        setSelectedChat(null);
                      }
                    }}
                    className="p-2 -ml-2 text-slate-500 hover:text-white transition-colors"
                  >
                    <ChevronLeft className="w-7 h-7" />
                  </button>
                  {isSidebarCollapsed && (
                    <button 
                      onClick={() => setIsSidebarCollapsed(false)}
                      className="hidden md:flex p-2 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/20 hover:bg-indigo-500/20 shadow-[0_0_10px_rgba(79,70,229,0.1)] transition-all animate-in slide-in-from-left-2"
                      title="Expand Chat List"
                    >
                      <PanelLeftOpen className="w-5 h-5" />
                    </button>
                  )}
                  <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-white/10 overflow-hidden shadow-2xl relative">
                     {getChatPartnerImage(selectedChat) ? (
                       <img src={getChatPartnerImage(selectedChat)} className="w-full h-full object-cover" />
                     ) : (
                       <UserIcon className="w-7 h-7 m-3.5 text-slate-700" />
                     )}
                     <div className="absolute bottom-1 right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-800 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                  </div>
                  <div>
                    <h2 className="text-base md:text-lg font-black text-white tracking-tight uppercase">{getChatPartnerName(selectedChat)}</h2>
                    <div className="flex items-center gap-2 mt-1">
                       <span className="text-[9px] font-black text-emerald-500 uppercase tracking-[0.1em] px-2 py-0.5 bg-emerald-500/10 rounded-full border border-emerald-500/20">Active Link</span>
                    </div>
                  </div>
               </div>
               <div className="hidden lg:flex items-center gap-3 px-5 py-2 bg-white/[0.02] border border-white/5 rounded-full">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em]">Signal Encrypted • End-to-End Tunnel Active</span>
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(79,70,229,0.6)]"></div>
               </div>
               <div className="flex items-center gap-2">
                  <button className="p-3 text-slate-500 hover:text-white transition-all bg-white/[0.03] hover:bg-white/[0.08] rounded-2xl border border-white/5 shadow-lg active:scale-95">
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
               </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 md:p-12 space-y-6 scrollbar-hide bg-[#050609]">
              <AnimatePresence initial={false}>
                {messages.map((msg, idx) => {
                  const isOwn = msg.senderId === user?.uid;
                  const showAvatar = idx === 0 || messages[idx-1].senderId !== msg.senderId;
                  
                  return (
                    <motion.div
                      key={msg.messageId}
                      layout
                      initial={{ opacity: 0, scale: 0.95, y: 10, x: isOwn ? 10 : -10 }}
                      animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
                      className={cn(
                        "flex w-full mb-1",
                        isOwn ? "justify-end" : "justify-start"
                      )}
                    >
                      <div className={cn(
                        "flex max-w-[85%] md:max-w-[70%]",
                        isOwn ? "flex-row-reverse" : "flex-row"
                      )}>
                        <div className={cn(
                          "w-8 h-8 rounded-lg flex-shrink-0 mt-auto mb-1",
                          isOwn ? "ml-3" : "mr-3",
                          !showAvatar && "opacity-0 invisible"
                        )}>
                           {isOwn ? (
                             <div className="w-full h-full bg-indigo-600/20 rounded-lg flex items-center justify-center text-indigo-400 text-[10px] font-bold border border-indigo-500/20 shadow-[0_0_15px_rgba(79,70,229,0.1)]">
                               {profile?.fullName?.charAt(0) || 'U'}
                             </div>
                           ) : (
                             <div className="w-full h-full bg-slate-800 rounded-lg flex items-center justify-center text-slate-500 text-[10px] font-bold border border-white/5">
                               {getChatPartnerName(selectedChat).charAt(0)}
                             </div>
                           )}
                        </div>
                        
                        <div className="flex flex-col gap-1">
                          <div className={cn(
                            "px-5 py-3 rounded-2xl text-sm relative group transition-all",
                            isOwn 
                              ? "bg-indigo-600 text-white rounded-tr-sm shadow-xl shadow-indigo-500/20" 
                              : "bg-slate-900/80 backdrop-blur-md text-slate-200 border border-white/5 rounded-tl-sm"
                          )}>
                            {msg.messageType === 'image' && msg.fileUrl ? (
                              <div className="space-y-2">
                                <img src={msg.fileUrl} alt={msg.fileName} className="max-w-full rounded-xl max-h-60 object-cover" referrerPolicy="no-referrer" />
                                <p className="leading-relaxed opacity-90">{msg.text.split(': ')[1] || msg.text}</p>
                              </div>
                            ) : msg.messageType === 'file' && msg.fileUrl ? (
                              <div className="flex items-center gap-3 bg-white/5 rounded-xl p-3 border border-white/5 group-hover:bg-white/10 transition-colors">
                                <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center text-indigo-400">
                                   <FileIcon className="w-5 h-5" />
                                </div>
                                <div className="flex-1 overflow-hidden">
                                  <p className="font-bold text-xs truncate">{msg.fileName}</p>
                                  <a href={msg.fileUrl} download={msg.fileName} className="text-[10px] text-indigo-400 hover:underline">Download Secure Data</a>
                                </div>
                              </div>
                            ) : (
                              <p className="leading-relaxed">{msg.text}</p>
                            )}
                          </div>
                          <div className={cn(
                            "flex items-center gap-1.5 px-2",
                            isOwn ? "justify-end" : "justify-start"
                          )}>
                             <span className="text-[9px] font-medium text-slate-600 tracking-tight">
                               {msg.createdAt && format(msg.createdAt.toDate ? msg.createdAt.toDate() : new Date(msg.createdAt), 'HH:mm')}
                             </span>
                             {isOwn && (
                               <motion.div
                                 initial={{ scale: 0 }}
                                 animate={{ scale: 1 }}
                                 className="text-indigo-400"
                               >
                                 <CheckCheck className="w-3 h-3" />
                                </motion.div>
                             )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}

                {typingUsers.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className="flex justify-start w-full mb-4"
                  >
                    <div className="flex items-center gap-3 ml-11 px-4 py-2 rounded-2xl bg-white/5 border border-white/5 backdrop-blur-sm">
                       <span className="flex gap-1">
                          <motion.span 
                            animate={{ scale: [1, 1.2, 1] }} 
                            transition={{ repeat: Infinity, duration: 1, delay: 0 }}
                            className="w-1.5 h-1.5 bg-indigo-500 rounded-full"
                          ></motion.span>
                          <motion.span 
                            animate={{ scale: [1, 1.2, 1] }} 
                            transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                            className="w-1.5 h-1.5 bg-indigo-500 rounded-full"
                          ></motion.span>
                          <motion.span 
                            animate={{ scale: [1, 1.2, 1] }} 
                            transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                            className="w-1.5 h-1.5 bg-indigo-500 rounded-full"
                          ></motion.span>
                       </span>
                       <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Incoming Data...</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-6 md:p-10 bg-slate-900/5 backdrop-blur-xl border-t border-white/5 relative">
              <AnimatePresence>
                {showEmojiPicker && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.95 }}
                    className="absolute bottom-full left-4 md:left-10 mb-4 z-50 overflow-hidden rounded-2xl border border-white/10 shadow-2xl"
                  >
                    <EmojiPicker 
                      onEmojiClick={onEmojiClick}
                      theme={EmojiTheme.DARK}
                      autoFocusSearch={false}
                      width={320}
                      height={400}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSendMessage} className="relative flex items-center gap-3 md:gap-4 max-w-5xl mx-auto w-full">
                <div className="relative flex-1 group">
                  <input 
                    type="text" 
                    placeholder={isUploading ? "Transmitting data..." : "Encrypting message..."}
                    value={newMessage}
                    onChange={handleTyping}
                    onFocus={() => setShowEmojiPicker(false)}
                    disabled={isUploading}
                    className="w-full bg-slate-950/80 border border-white/5 rounded-2xl py-4 md:py-5 pl-12 md:pl-14 pr-14 md:pr-16 text-sm text-white placeholder:text-slate-700 focus:outline-none focus:border-indigo-500/40 transition-all shadow-inner"
                  />
                  <div className="absolute left-2 md:left-3 top-1/2 -translate-y-1/2 flex items-center gap-1 md:gap-2">
                    <button 
                      type="button"
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className={cn(
                        "p-1.5 md:p-2 rounded-xl transition-all",
                        showEmojiPicker ? "text-indigo-500 bg-indigo-500/10" : "text-slate-600 hover:text-slate-300"
                      )}
                    >
                      <Smile className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                    <button 
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="p-1.5 md:p-2 text-slate-600 hover:text-slate-300 rounded-xl transition-all"
                    >
                      <Paperclip className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                  </div>

                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    className="hidden"
                    accept="image/*,application/pdf,text/plain"
                  />
                </div>

                <button 
                  type="submit"
                  disabled={!newMessage.trim() || isUploading}
                  className="w-12 h-12 md:w-14 md:h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white transition-all hover:bg-indigo-500 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 shadow-xl shadow-indigo-500/20"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
             <div className="relative mb-12">
                <div className="absolute inset-0 bg-indigo-500/10 blur-[60px] rounded-full scale-150 animate-pulse"></div>
                <div className="w-48 h-48 rounded-[3rem] bg-slate-900 border border-white/5 flex items-center justify-center relative z-10 shadow-2xl">
                   <Users className="w-16 h-16 text-indigo-500/40" />
                </div>
             </div>
             <h2 className="text-2xl font-bold text-white mb-4 tracking-tight">The Secure Layer</h2>
             <p className="text-slate-500 text-sm max-w-xs leading-relaxed mb-10">Establish point-to-point connections with personnel from the directory.</p>
             <div className="flex gap-4">
                <div className="px-5 py-2 bg-white/[0.02] border border-white/5 rounded-xl text-[10px] font-black text-slate-600 uppercase tracking-widest">Quantum Encryption</div>
                <div className="px-5 py-2 bg-white/[0.02] border border-white/5 rounded-xl text-[10px] font-black text-slate-600 uppercase tracking-widest">Zero Latency</div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
