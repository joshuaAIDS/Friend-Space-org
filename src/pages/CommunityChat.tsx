import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { chatService } from '../services/chatService';
import { groupService } from '../services/groupService';
import { Message, Chat, UserProfile } from '../types';
import { 
  Send, 
  Smile, 
  Paperclip, 
  MessageSquare, 
  MoreVertical, 
  Hash, 
  Info, 
  Users, 
  Trash2, 
  CheckCheck, 
  Image as ImageIcon, 
  File as FileIcon,
  UserPlus,
  UserMinus,
  Settings,
  ChevronRight,
  Search,
  X
} from 'lucide-react';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { useParams, useNavigate } from 'react-router-dom';

export default function CommunityChat() {
  const { user, profile, isAdmin } = useAuth();
  const { chatId: paramChatId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showOptions, setShowOptions] = useState<string | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const chatId = paramChatId || 'community-main';
  const [chatInfo, setChatInfo] = useState<Chat | null>(null);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [groupMembers, setGroupMembers] = useState<UserProfile[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);

  useEffect(() => {
    setLoading(true);
    const unsubscribeMessages = chatService.getMessages(chatId, (msgs) => {
      setMessages(msgs);
      setLoading(false);
    });

    const unsubscribeTyping = chatService.listenTypingStatus(chatId, setTypingUsers);

    let unsubscribeChat = () => {};
    if (chatId !== 'community-main') {
      unsubscribeChat = groupService.getGroup(chatId, (chat) => {
        setChatInfo(chat);
        // Check if user is still a member
        if (profile && !isAdmin && !chat.members.includes(profile.uid) && chat.type === 'group') {
          navigate('/groups');
        }
      });
    }

    return () => {
      unsubscribeMessages();
      unsubscribeTyping();
      unsubscribeChat();
      chatService.setTypingStatus(chatId, false);
    };
  }, [chatId, profile, isAdmin, navigate]);

  useEffect(() => {
    if (chatInfo?.members) {
      groupService.getGroupMembers(chatInfo.members).then(setGroupMembers);
    }
  }, [chatInfo?.members]);

  useEffect(() => {
    if (showAddMemberModal) {
      chatService.getMembers().then(users => {
        // Filter out those already in the group
        const filtered = users.filter(u => !chatInfo?.members.includes(u.uid));
        setAllUsers(filtered as UserProfile[]);
      });
    }
  }, [showAddMemberModal, chatInfo?.members]);

  const isGroupAdmin = chatInfo?.createdBy === profile?.uid || isAdmin;

  const handleAddMember = async (userId: string) => {
    if (!chatId) return;
    await groupService.addMembers(chatId, [userId]);
  };

  const handleRemoveMember = async (userId: string) => {
    if (!chatId || !window.confirm('Remove this member?')) return;
    await groupService.removeMember(chatId, userId);
  };

  const handleLeaveGroup = async () => {
    if (!chatId || !profile || !window.confirm('Leave this group?')) return;
    await groupService.removeMember(chatId, profile.uid);
    navigate('/groups');
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typingUsers]);

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    chatService.setTypingStatus(chatId, true);
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      chatService.setTypingStatus(chatId, false);
    }, 3000);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !profile) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      chatService.setTypingStatus(chatId, false);
    }

    const text = newMessage;
    setNewMessage('');

    try {
      await chatService.sendMessage(chatId, {
        senderId: profile.uid,
        senderName: profile.fullName,
        senderType: profile.role,
        text,
        messageType: 'text',
        isBot: false,
      });
    } catch (err) {
      console.error(err);
      alert('Failed to send message');
    }
  };

  const onEmojiClick = (emojiData: any) => {
    setNewMessage(prev => prev + emojiData.emoji);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    if (file.size > 1024 * 500) {
      alert("File is too large for secure transmission. Limit 500KB.");
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Content = event.target?.result as string;
      const messageType = file.type.startsWith('image/') ? 'image' : 'file';
      
      await chatService.sendMessage(chatId, {
        senderId: profile.uid,
        senderName: profile.fullName,
        senderType: profile.role,
        text: `Shared a ${messageType}: ${file.name}`,
        messageType: messageType,
        fileUrl: base64Content,
        fileName: file.name
      });
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await chatService.deleteMessage(chatId, messageId);
      setShowOptions(null);
    } catch (err) {
      console.error(err);
      alert('Failed to delete message');
    }
  };

  return (
    <div className="h-full flex flex-row bg-slate-900/20 backdrop-blur-md overflow-hidden relative">
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat Header */}
        <div className="px-5 md:px-8 py-4 md:py-6 border-b border-white/5 flex items-center justify-between bg-slate-900/40 backdrop-blur-md">
           <div className="flex items-center gap-3 md:gap-4 overflow-hidden">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.1)] flex-shrink-0 transition-transform hover:scale-105">
                 {chatId === 'community-main' ? <Hash className="w-5 h-5 md:w-6 md:h-6" /> : (
                   chatInfo?.groupImage ? <img src={chatInfo.groupImage} className="w-full h-full object-cover rounded-xl" /> : <Users className="w-5 h-5 md:w-6 md:h-6" />
                 )}
              </div>
              <div className="truncate">
                 <h2 className="font-bold text-base md:text-xl text-white tracking-tight truncate">
                   {chatId === 'community-main' ? 'Community Chat' : (chatInfo?.name || 'Loading Circle...')}
                 </h2>
                 <p className="text-[8px] md:text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-1.5 truncate">
                    <span className="w-1 h-1 md:w-1.5 md:h-1.5 bg-emerald-500 rounded-full shadow-[0_0_5px_rgba(16,185,129,0.5)] flex-shrink-0" />
                    {chatId === 'community-main' ? 'Public Signal' : `${chatInfo?.members?.length || 0} Members active`}
                 </p>
              </div>
           </div>
           <div className="flex items-center gap-3 md:gap-6 flex-shrink-0">
              <span className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em] hidden xl:block">Quantum Encryption • Protocol Secured</span>
              <div className="flex items-center gap-2 md:gap-3">
                 {chatId !== 'community-main' && (
                   <button 
                     onClick={() => setShowGroupInfo(!showGroupInfo)}
                     className={cn(
                       "p-2.5 rounded-xl transition-all",
                       showGroupInfo ? "bg-indigo-500/20 text-indigo-400" : "hover:bg-slate-800/50 text-slate-400"
                     )}
                   >
                      <Info className="w-5 h-5" />
                   </button>
                 )}
              </div>
           </div>
        </div>

        {/* Messages Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scroll-smooth"
        >
           {loading ? (
              <div className="flex items-center justify-center h-full">
                 <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-500" />
              </div>
           ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center max-w-sm mx-auto">
                 <div className="w-20 h-20 rounded-[2rem] bg-slate-800/40 border border-white/5 flex items-center justify-center mb-6 text-slate-600">
                    <Hash className="w-10 h-10" />
                 </div>
                 <h3 className="text-xl font-bold mb-2">No signals received</h3>
                 <p className="text-sm text-slate-500 leading-relaxed">Break the silence and start the community conversation for today.</p>
              </div>
            ) : (
              <div className="space-y-6">
                <AnimatePresence initial={false}>
                  {messages.map((msg, index) => {
                    const isMe = msg.senderId === profile?.uid;
                    const showHeader = index === 0 || messages[index - 1].senderId !== msg.senderId;
                    
                    return (
                      <motion.div 
                        key={msg.messageId} 
                        layout
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className={cn("flex flex-col group/msg", isMe ? "items-end" : "items-start")}
                      >
                         {showHeader && !isMe && (
                           <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-11">
                             {msg.senderName} • {msg.senderType}
                           </span>
                         )}
                         
                         <div className={cn("flex gap-3 max-w-[85%] relative", isMe ? "flex-row-reverse" : "flex-row")}>
                             {!isMe && (
                                <div className="w-9 h-9 rounded-2xl bg-slate-800 border border-slate-700/50 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-indigo-400">
                                  {msg.senderName.charAt(0)}
                                </div>
                             )}
                             <div className="space-y-1 relative">
                                 <div className={cn(
                                   "px-5 py-3 rounded-2xl text-sm leading-relaxed border transition-all relative",
                                   isMe 
                                     ? "bg-indigo-600/30 text-slate-100 rounded-tr-none border-indigo-500/20 shadow-xl shadow-indigo-600/5" 
                                     : "bg-slate-800/40 text-slate-300 rounded-tl-none border-slate-700/30 backdrop-blur-sm"
                                 )}>
                                    {msg.messageType === 'image' && msg.fileUrl ? (
                                      <div className="space-y-2">
                                        <img src={msg.fileUrl} alt={msg.fileName} className="max-w-full rounded-xl max-h-60 object-cover" referrerPolicy="no-referrer" />
                                        <p className="leading-relaxed opacity-90">{msg.text.split(': ')[1] || msg.text}</p>
                                      </div>
                                    ) : msg.messageType === 'file' && msg.fileUrl ? (
                                      <div className="flex items-center gap-3 bg-white/5 rounded-xl p-3 border border-white/5 group-hover:bg-white/10 transition-colors max-w-sm">
                                        <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center text-indigo-400">
                                           <FileIcon className="w-5 h-5" />
                                        </div>
                                        <div className="flex-1 overflow-hidden">
                                          <p className="font-bold text-xs truncate">{msg.fileName}</p>
                                          <a href={msg.fileUrl} download={msg.fileName} className="text-[10px] text-indigo-400 hover:underline">Download Data</a>
                                        </div>
                                      </div>
                                    ) : (
                                      <span>{msg.text}</span>
                                    )}
                                 </div>
                                 <div className={cn(
                                   "flex items-center gap-1.5 px-1 mt-1",
                                   isMe ? "justify-end" : "justify-start"
                                 )}>
                                    <span className="text-[8px] font-bold uppercase tracking-widest text-slate-700">
                                       {msg.createdAt?.seconds ? format(new Date(msg.createdAt.seconds * 1000), 'HH:mm') : 'SIGNALING...'}
                                    </span>
                                    {isMe && (
                                       <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                                          <CheckCheck className="w-3 h-3 text-indigo-400" />
                                       </motion.div>
                                    )}
                                 </div>
                             </div>

                             {/* Message Options */}
                             {(isMe || isAdmin) && (
                               <div className={cn(
                                 "opacity-0 group-hover/msg:opacity-100 transition-opacity absolute top-1/2 -translate-y-1/2",
                                 isMe ? "-left-10" : "-right-10"
                               )}>
                                 <button 
                                   onClick={() => setShowOptions(showOptions === msg.messageId ? null : msg.messageId)}
                                   className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-500"
                                 >
                                    <MoreVertical className="w-4 h-4" />
                                 </button>

                                 <AnimatePresence>
                                   {showOptions === msg.messageId && (
                                     <>
                                       <div className="fixed inset-0 z-10" onClick={() => setShowOptions(null)}></div>
                                       <motion.div 
                                         initial={{ opacity: 0, scale: 0.9 }}
                                         animate={{ opacity: 1, scale: 1 }}
                                         exit={{ opacity: 0, scale: 0.9 }}
                                         className={cn(
                                           "absolute z-20 w-32 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1 overflow-hidden",
                                           isMe ? "right-full mr-2" : "left-full ml-2"
                                         )}
                                       >
                                          <button 
                                            onClick={() => handleDeleteMessage(msg.messageId)}
                                            className="w-full px-4 py-2 text-left text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-2"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" /> Delete
                                          </button>
                                       </motion.div>
                                     </>
                                   )}
                                 </AnimatePresence>
                               </div>
                             )}
                         </div>
                      </motion.div>
                    )
                  })}

                  {typingUsers.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="flex justify-start w-full mb-2"
                    >
                      <div className="flex items-center gap-3 ml-12 px-4 py-2 rounded-2xl bg-white/5 border border-white/5 backdrop-blur-sm">
                         <span className="flex gap-1.5">
                            <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0 }} className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></motion.span>
                            <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></motion.span>
                            <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></motion.span>
                         </span>
                         <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Intercepting Data...</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-8 bg-slate-950/40 border-t border-white/5 backdrop-blur-xl relative">
           <AnimatePresence>
              {showEmojiPicker && (
                 <motion.div 
                   initial={{ opacity: 0, y: 20, scale: 0.95 }}
                   animate={{ opacity: 1, y: 0, scale: 1 }}
                   exit={{ opacity: 0, y: 20, scale: 0.95 }}
                   className="absolute bottom-full left-4 md:left-8 mb-4 z-50 overflow-hidden rounded-2xl border border-white/10 shadow-2xl"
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

           <form onSubmit={handleSendMessage} className="relative group">
              <input 
                type="text" 
                value={newMessage}
                onChange={handleTyping}
                onFocus={() => setShowEmojiPicker(false)}
                disabled={isUploading}
                placeholder={isUploading ? "Transmitting data..." : "Signal your circle..."}
                className="w-full bg-slate-900/50 border border-slate-800/50 rounded-2xl py-3.5 md:py-4.5 pl-12 md:pl-24 pr-20 md:pr-24 text-sm text-white focus:border-indigo-500/40 focus:ring-4 focus:ring-indigo-500/5 transition-all outline-none placeholder:text-slate-700 shadow-inner"
              />
              <div className="absolute left-4 md:left-5 top-1/2 -translate-y-1/2 flex items-center gap-2">
                 <button 
                   type="button" 
                   onClick={() => fileInputRef.current?.click()}
                   disabled={isUploading}
                   className="text-slate-600 hover:text-slate-400 transition-colors"
                 >
                    <Paperclip className="w-4 h-4 md:w-5 md:h-5" />
                 </button>
                 <input 
                   type="file" 
                   ref={fileInputRef}
                   onChange={handleFileSelect}
                   className="hidden"
                   accept="image/*,application/pdf,text/plain"
                 />
              </div>
              <div className="absolute right-2 md:right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                 <button 
                   type="button" 
                   onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                   className={cn(
                     "p-2 rounded-lg transition-all",
                     showEmojiPicker ? "text-indigo-500 bg-indigo-500/10" : "text-slate-600 hover:text-slate-400"
                   )}
                 >
                    <Smile className="w-4 h-4 md:w-5 md:h-5" />
                 </button>
                 <button 
                   type="submit"
                   disabled={!newMessage.trim() || isUploading}
                   className="w-9 h-9 md:w-11 md:h-11 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl flex items-center justify-center transition-all shadow-xl shadow-indigo-600/20"
                 >
                    <Send className="w-4 h-4 md:w-5 md:h-5" />
                 </button>
              </div>
           </form>
        </div>
      </div>

      {/* Group Info Sidebar (WhatsApp style) */}
      <AnimatePresence>
        {showGroupInfo && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="w-full md:w-80 lg:w-96 bg-slate-900 border-l border-white/5 h-full flex flex-col z-30 absolute right-0 top-0 shadow-2xl"
          >
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Group Info</h3>
              <button onClick={() => setShowGroupInfo(false)} className="p-2 text-slate-500 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* Group Meta */}
              <div className="text-center space-y-4">
                <div className="relative group/icon-change w-24 h-24 mx-auto">
                  <div className="w-full h-full bg-indigo-500/10 rounded-[2.5rem] border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-xl shadow-indigo-600/5 overflow-hidden font-bold">
                    {chatInfo?.groupImage ? (
                      <img src={chatInfo.groupImage} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-3xl uppercase">{chatInfo?.name?.charAt(0) || <Users className="w-10 h-10" />}</span>
                    )}
                  </div>
                  {isGroupAdmin && (
                    <label className="absolute bottom-0 right-0 w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center text-white cursor-pointer shadow-lg hover:bg-indigo-500 transition-all opacity-0 group-hover/icon-change:opacity-100 scale-90 group-hover/icon-change:scale-100">
                      <ImageIcon className="w-4 h-4" />
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*" 
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !chatId) return;
                          if (file.size > 1024 * 300) return alert('Limit 300KB');
                          const reader = new FileReader();
                          reader.onload = async (ev) => {
                            const base64 = ev.target?.result as string;
                            await groupService.updateGroup(chatId, { groupImage: base64 });
                          };
                          reader.readAsDataURL(file);
                        }} 
                      />
                    </label>
                  )}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white leading-tight">{chatInfo?.name}</h2>
                  <p className="text-sm text-slate-500 mt-1 uppercase font-bold tracking-[0.2em]">{chatInfo?.tag || 'General Circle'}</p>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed max-w-xs mx-auto">
                  {chatInfo?.description || 'No description provided for this circle.'}
                </p>
              </div>

              {/* Members List */}
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">
                    Active Signals ({groupMembers.length})
                  </h4>
                  {isGroupAdmin && (
                    <button 
                      onClick={() => setShowAddMemberModal(true)}
                      className="p-1 px-2.5 rounded-lg bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500 transition-colors"
                    >
                      <UserPlus className="w-3 h-3 inline mr-1" /> Add
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {groupMembers.map(member => (
                    <div key={member.uid} className="flex items-center justify-between group/member">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700/50 flex items-center justify-center text-xs font-bold text-slate-300">
                          {member.profileImage ? <img src={member.profileImage} className="w-full h-full rounded-xl object-cover" /> : member.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">{member.fullName}</p>
                          <p className="text-[10px] text-slate-500 truncate max-w-[120px]">{member.email}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {chatInfo?.createdBy === member.uid && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[8px] font-black text-indigo-400 uppercase tracking-widest">
                            Moderator
                          </span>
                        )}
                        {isGroupAdmin && member.uid !== profile?.uid && (
                          <button 
                            onClick={() => handleRemoveMember(member.uid)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover/member:opacity-100 transition-all"
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-6 space-y-3 border-t border-white/5">
                <button 
                  onClick={handleLeaveGroup}
                  className="w-full flex items-center justify-between p-4 rounded-2xl bg-rose-500/5 hover:bg-rose-500/10 text-rose-500 border border-rose-500/10 transition-all group/leave"
                >
                  <span className="text-xs font-black uppercase tracking-widest">Terminate Participation</span>
                  <ChevronRight className="w-4 h-4 group-hover/leave:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Member Modal */}
      <AnimatePresence>
        {showAddMemberModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddMemberModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold text-white">Authorize Access</h2>
                <button onClick={() => setShowAddMemberModal(false)} className="p-2 text-slate-500 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="relative mb-6">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input 
                  type="text"
                  placeholder="Recruit user..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-800/50 border border-slate-700/30 rounded-xl py-3 pl-10 pr-4 text-sm text-white focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div className="max-h-80 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                {allUsers
                  .filter(u => u.fullName.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map(u => (
                  <div key={u.uid} className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white-[0.03] hover:bg-white/10 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700/50 flex items-center justify-center text-xs font-bold text-indigo-400">
                        {u.fullName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{u.fullName}</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest">{u.department || 'General'}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleAddMember(u.uid)}
                      className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-lg shadow-indigo-600/10 active:scale-95"
                    >
                      <UserPlus className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {allUsers.length === 0 && (
                  <div className="py-8 text-center text-slate-500 text-xs font-bold uppercase tracking-widest">
                    No candidates found
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
