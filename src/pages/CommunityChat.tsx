import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { chatService } from '../services/chatService';
import { groupService } from '../services/groupService';
import { Message, Chat, UserProfile } from '../types';
import { Avatar, LazyImage } from '../components/ui/Avatar';
import { geminiService } from '../services/geminiService';
import { 
  Send, 
  Smile, 
  Paperclip, 
  MessageSquare, 
  MoreVertical, 
  MoreHorizontal,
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
  X,
  Camera,
  Bot
} from 'lucide-react';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { cn, formatSafeDate } from '../lib/utils';
import { useParams, useNavigate, Link } from 'react-router-dom';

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
  const [replyTo, setReplyTo] = useState<Message | null>(null);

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
    const currentReplyTo = replyTo;
    setNewMessage('');
    setReplyTo(null);

    try {
      await chatService.sendMessage(chatId, {
        senderId: profile.uid,
        senderName: profile.fullName,
        senderType: profile.role,
        text,
        messageType: 'text',
        isBot: false,
        replyToMessageId: currentReplyTo?.messageId
      });

      // Check for AI trigger
      const lowerText = text.toLowerCase();
      const isChatPartnerTrigger = lowerText.includes('chatpartner') || 
                                   lowerText.includes('/chat') || 
                                   (currentReplyTo?.senderId === 'chatpartner-ai');
      
      const isRoasterTrigger = lowerText.includes('roaster') || 
                               lowerText.includes('/roast') || 
                               (currentReplyTo?.senderId === 'roaster-ai');

      if (isChatPartnerTrigger || isRoasterTrigger) {
        const botRole = isRoasterTrigger ? 'roaster' : 'chatpartner';
        const botId = isRoasterTrigger ? 'roaster-ai' : 'chatpartner-ai';
        const botName = isRoasterTrigger ? 'AI Roaster' : 'ChatPartner AI';

        // Show AI typing
        chatService.setTypingStatus(chatId, true);
        
        // Get response from AI
        const prompt = text.replace(/(@chatpartner|\/chatpartner|hey chatpartner|@roaster|\/roast|hey roaster)/gi, '').trim();
        // Context: last 30 messages
        const context = messages.slice(-30).map(m => `${m.senderName} (${m.senderId === botId ? 'AI' : 'User'}): ${m.text}`).join('\n');
        
        const aiResponse = await geminiService.generateResponse(prompt || (botRole === 'roaster' ? "Roast me!" : "Hello!"), context, botRole as any);
        
        // Post AI message
        await chatService.sendMessage(chatId, {
          senderId: botId,
          senderName: botName,
          senderType: 'bot',
          text: aiResponse,
          messageType: 'text',
          isBot: true,
          replyToMessageId: isChatPartnerTrigger || isRoasterTrigger ? (text.includes('@') || text.startsWith('/') || text.startsWith('hey') ? undefined : currentReplyTo?.messageId) : undefined
        });

        chatService.setTypingStatus(chatId, false);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to send message');
      chatService.setTypingStatus(chatId, false);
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
    <div className="h-full flex flex-row bg-[#111b21] overflow-hidden relative text-[#e9edef]">
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat Header */}
        <div className="h-[60px] bg-[#202c33] px-4 flex items-center justify-between shrink-0 border-l border-[#ffffff05] relative z-10">
           <div className="flex items-center gap-3">
               <div className="flex-shrink-0">
                  {chatId === 'community-main' ? (
                    <div className="w-10 h-10 rounded-full bg-[#00a884]/10 border border-[#00a884]/20 flex items-center justify-center text-[#00a884]">
                      <Hash className="w-6 h-6" />
                    </div>
                  ) : (
                    <Avatar 
                      src={chatInfo?.groupImage} 
                      name={chatInfo?.name} 
                      size="sm" 
                      className="w-10 h-10"
                    />
                  )}
               </div>
              <div className="cursor-pointer" onClick={() => chatId !== 'community-main' && setShowGroupInfo(true)}>
                 <h2 className="text-[#e9edef] font-medium leading-tight truncate">
                   {chatId === 'community-main' ? 'Community Chat' : (chatInfo?.name || 'Loading...')}
                 </h2>
                 <p className="text-[12px] text-[#8696a0]">
                    {chatId === 'community-main' ? 'Public Group' : `${chatInfo?.members?.length || 0} participants`}
                 </p>
              </div>
           </div>
           <div className="flex items-center gap-2">
              <button className="p-2 text-[#aebac1] hover:bg-[#374248] rounded-full transition-colors">
                <Search className="w-5 h-5" />
              </button>
              {chatId !== 'community-main' && (
                <button 
                  onClick={() => setShowGroupInfo(!showGroupInfo)}
                  className="p-2 text-[#aebac1] hover:bg-[#374248] rounded-full transition-colors"
                >
                   <Info className="w-5 h-5" />
                </button>
              )}
              <button className="p-2 text-[#aebac1] hover:bg-[#374248] rounded-full transition-colors">
                <MoreHorizontal className="w-5 h-5" />
              </button>
           </div>
        </div>

        {/* Messages Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-2 relative"
          style={{
            backgroundImage: `url("https://w7.pngwing.com/pngs/303/305/png-transparent-whatsapp-social-media-background-social-media-design-patterns-white-text-black.png")`,
            backgroundSize: '400px',
            backgroundBlendMode: 'soft-light',
            backgroundColor: '#0b141a'
          }}
        >
           {loading ? (
              <div className="flex items-center justify-center h-full">
                 <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-[#00a884]" />
              </div>
           ) : (
              <div className="space-y-4 relative z-10 max-w-5xl mx-auto w-full">
                <AnimatePresence initial={false}>
                  {messages.map((msg, index) => {
                    const isMe = msg.senderId === profile?.uid;
                    const prevMsg = messages[index - 1];
                    const showDateSeparator = !prevMsg || 
                      formatSafeDate(prevMsg.createdAt, 'yyyy-MM-dd') !== 
                      formatSafeDate(msg.createdAt, 'yyyy-MM-dd');
                    
                    const isTail = !messages[index + 1] || messages[index + 1].senderId !== msg.senderId;
                    
                    return (
                      <React.Fragment key={msg.messageId}>
                        {showDateSeparator && (
                          <div className="flex justify-center my-4">
                            <span className="px-3 py-1.5 rounded-lg bg-[#182229] border border-[#ffffff05] text-[11px] text-[#8696a0] uppercase tracking-wide">
                              {formatSafeDate(msg.createdAt, 'MMMM d, yyyy')}
                            </span>
                          </div>
                        )}
                        
                        <div 
                          id={`msg-${msg.messageId}`}
                          className={cn(
                            "flex w-full mb-1 scroll-mt-20",
                            isMe ? "justify-end" : "justify-start"
                          )}
                        >
                          <div className={cn(
                            "max-w-[85%] md:max-w-[65%] rounded-lg px-2 py-1 shadow relative group",
                            isMe ? "bg-[#005c4b] text-[#e9edef] rounded-tr-none" : 
                            msg.senderId === 'roaster-ai' ? "bg-[#1f2c33] border-l-4 border-rose-500 text-rose-50 rounded-tl-none" :
                            msg.senderId === 'chatpartner-ai' ? "bg-[#1f2c33] border-l-4 border-indigo-500 text-indigo-50 rounded-tl-none" :
                            "bg-[#202c33] text-[#e9edef] rounded-tl-none"
                          )}>
                             {!isMe && (
                               <div className="flex items-center gap-1.5 mb-0.5 px-1 truncate">
                                 <Link 
                                   to={msg.isBot ? "#" : `/profile/${msg.senderId}`}
                                   className={cn(
                                     "text-[12px] font-bold transition-colors block",
                                     msg.senderId === 'roaster-ai' ? "text-rose-400" : 
                                     msg.senderId === 'chatpartner-ai' ? "text-indigo-400" : 
                                     "text-[#b38bfa] hover:underline hover:text-[#c4a1ff]"
                                   )}
                                 >
                                   {msg.senderName}
                                 </Link>
                                 {msg.isBot && (
                                   <span className={cn(
                                     "flex items-center gap-0.5 px-1 rounded text-[9px] font-black uppercase tracking-tighter",
                                     msg.senderId === 'roaster-ai' ? "bg-rose-500/20 text-rose-400" : "bg-indigo-500/20 text-indigo-400"
                                   )}>
                                     <Bot className="w-2.5 h-2.5" /> AI
                                   </span>
                                 )}
                               </div>
                             )}

                             {msg.replyToMessageId && (
                               <div 
                                 onClick={() => {
                                   const el = document.getElementById(`msg-${msg.replyToMessageId}`);
                                   el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                   el?.classList.add('animate-pulse');
                                   setTimeout(() => el?.classList.remove('animate-pulse'), 2000);
                                 }}
                                 className="mb-1.5 bg-[#00000030] rounded border-l-4 border-indigo-500/50 p-2 cursor-pointer hover:bg-[#00000040] transition-colors"
                               >
                                  {(() => {
                                    const repliedMsg = messages.find(m => m.messageId === msg.replyToMessageId);
                                    return (
                                      <>
                                        <p className="text-[10px] font-bold text-indigo-400 truncate">
                                          {repliedMsg ? repliedMsg.senderName : "Original Message"}
                                        </p>
                                        <p className="text-[11px] text-[#8696a0] truncate italic">
                                          {repliedMsg ? repliedMsg.text : "Message unavailable"}
                                        </p>
                                      </>
                                    );
                                  })()}
                               </div>
                             )}
                             
                             {msg.messageType === 'image' && msg.fileUrl ? (
                               <div className="p-1">
                                 <LazyImage 
                                   src={msg.fileUrl} 
                                   alt={msg.fileName} 
                                   className="max-w-full rounded-md max-h-[300px] w-auto bg-[#111b21]" 
                                   objectFit="contain"
                                 />
                                 {msg.text && (
                                   <p className="mt-1.5 text-[14.2px] font-normal leading-relaxed">{msg.text.split(': ')[1] || msg.text}</p>
                                 )}
                               </div>
                             ) : msg.messageType === 'file' && msg.fileUrl ? (
                               <div className="flex items-center gap-3 bg-[#00000020] rounded p-2 mb-1 border border-[#ffffff05]">
                                 <div className="w-10 h-10 bg-[#00a88420] rounded flex items-center justify-center text-[#00a884]">
                                    <FileIcon className="w-5 h-5" />
                                 </div>
                                 <div className="flex-1 overflow-hidden">
                                   <p className="font-medium text-sm truncate">{msg.fileName}</p>
                                   <a href={msg.fileUrl} download={msg.fileName} className="text-[11px] text-[#53bdeb] hover:underline">Download</a>
                                 </div>
                               </div>
                             ) : (
                               <p className="text-[14.2px] font-normal leading-relaxed px-1 whitespace-pre-wrap break-words">{msg.text}</p>
                             )}

                             <div className={cn(
                               "flex items-center gap-1 justify-end ml-4 h-4",
                               "text-[#ffffff99] text-[11px]"
                             )}>
                               <span>
                                 {formatSafeDate(msg.createdAt, 'HH:mm')}
                               </span>
                               {isMe && <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />}
                             </div>

                             {/* Bubble Tails */}
                             <div className={cn(
                               "absolute top-0 w-3 h-4",
                               isMe 
                                 ? "-right-2 bg-[#005c4b] [clip-path:polygon(0%_0%,0%_100%,100%_0%)]" 
                                 : "-left-2 bg-[#202c33] [clip-path:polygon(100%_0%,100%_100%,0%_0%)]"
                             )} />

                             {/* Options */}
                             <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                               <button 
                                 onClick={() => setShowOptions(showOptions === msg.messageId ? null : msg.messageId)}
                                 className="p-1 rounded hover:bg-[#374248] text-[#8696a0]"
                               >
                                  <MoreVertical className="w-3 h-3" />
                               </button>
                               {showOptions === msg.messageId && (
                                  <div className="absolute right-0 top-full mt-1 bg-[#233138] rounded shadow-xl py-1 z-50 border border-[#ffffff10] min-w-[120px]">
                                     <button onClick={() => { setReplyTo(msg); setShowOptions(null); }} className="w-full px-3 py-2 text-left text-xs hover:bg-[#111b21] flex items-center gap-2 text-[#e9edef]">
                                       <MessageSquare className="w-3 h-3" /> Reply
                                     </button>
                                     {(isMe || isAdmin) && (
                                       <button onClick={() => handleDeleteMessage(msg.messageId)} className="w-full px-3 py-2 text-left text-xs hover:bg-[#111b21] flex items-center gap-2 text-rose-500 border-t border-[#ffffff05] mt-1">
                                         <Trash2 className="w-3 h-3" /> Delete
                                       </button>
                                     )}
                                  </div>
                               )}
                             </div>
                          </div>
                        </div>
                      </React.Fragment>
                    )
                  })}

                   {typingUsers.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 5 }}
                      className="flex justify-start w-full mb-4"
                    >
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#202c33] border border-[#ffffff05]">
                         <span className="flex gap-1">
                            <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0 }} className="w-1.5 h-1.5 bg-[#00a884] rounded-full"></motion.span>
                            <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0.3 }} className="w-1.5 h-1.5 bg-[#00a884] rounded-full"></motion.span>
                            <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0.6 }} className="w-1.5 h-1.5 bg-[#00a884] rounded-full"></motion.span>
                         </span>
                         <span className="text-[11px] text-[#8696a0] font-medium italic">
                           {typingUsers.includes('chatpartner-ai') ? 'ChatPartner AI is thinking...' : 
                            typingUsers.includes('roaster-ai') ? 'AI Roaster is typing a roast...' : 
                            'Typing...'}
                         </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
        </div>

        {/* Input Area */}
        <div className="bg-[#202c33] px-4 py-2 shrink-0 relative z-10">
           {replyTo && (
             <div className="mb-2 bg-[#182229] rounded-lg p-2 border-l-4 border-indigo-500 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-indigo-400">Replying to {replyTo.senderName}</p>
                  <p className="text-xs text-[#8696a0] truncate">{replyTo.text}</p>
                </div>
                <button onClick={() => setReplyTo(null)} className="p-1 text-[#8696a0] hover:text-[#e9edef]">
                  <X className="w-4 h-4" />
                </button>
             </div>
           )}
           <div className="flex items-center gap-2">
             <div className="flex items-center">
              <button 
                type="button" 
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className={cn(
                  "p-2 text-[#aebac1] hover:text-[#e9edef] transition-colors rounded-full",
                  showEmojiPicker && "text-[#00a884] bg-[#374248]"
                )}
              >
                 <Smile className="w-6 h-6" />
              </button>
              <div className="relative">
                <button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 text-[#aebac1] hover:text-[#e9edef] transition-colors"
                >
                   <Paperclip className="w-6 h-6 rotate-45" />
                </button>
              </div>
           </div>

           <form onSubmit={handleSendMessage} className="flex-1 flex items-center gap-3">
              <div className="flex-1">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={handleTyping}
                  onFocus={() => setShowEmojiPicker(false)}
                  disabled={isUploading}
                  placeholder="Type a message (tag @chatpartner or @roaster)"
                  className={cn(
                    "w-full bg-[#2a3942] rounded-lg py-2.5 px-4 text-[15px] text-[#d1d7db] placeholder:text-[#8696a0] focus:outline-none transition-all",
                    (newMessage.toLowerCase().includes('@chatpartner') || newMessage.toLowerCase().includes('@roaster')) && "ring-2 ring-indigo-500/30"
                  )}
                />
              </div>
              <button 
                type={newMessage.trim() ? "submit" : "button"}
                className="p-2 text-[#aebac1] hover:text-[#e9edef] transition-all shrink-0"
              >
                 {newMessage.trim() ? <Send className="w-6 h-6" /> : <Camera className="w-6 h-6" />}
              </button>
           </form>

           <input 
             type="file" 
             ref={fileInputRef}
             onChange={handleFileSelect}
             className="hidden"
             accept="image/*,application/pdf,text/plain"
           />

           <AnimatePresence>
              {showEmojiPicker && (
                 <motion.div 
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   exit={{ opacity: 0, y: 10 }}
                   className="absolute bottom-full left-0 mb-2 z-50 rounded-lg overflow-hidden shadow-2xl border border-[#ffffff10]"
                 >
                   <EmojiPicker 
                     onEmojiClick={onEmojiClick}
                     theme={EmojiTheme.DARK}
                     autoFocusSearch={false}
                     width={350}
                     height={450}
                     skinTonesDisabled
                     searchDisabled
                   />
                 </motion.div>
              )}
           </AnimatePresence>
         </div>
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
            className="w-full md:w-80 lg:w-96 bg-[#111b21] border-l border-[#ffffff10] h-full flex flex-col z-30 absolute right-0 top-0 shadow-2xl"
          >
            <div className="h-[60px] bg-[#202c33] px-4 flex items-center gap-4 shrink-0 border-l border-[#ffffff05]">
              <button onClick={() => setShowGroupInfo(false)} className="p-2 text-[#aebac1] hover:text-[#e9edef] transition-colors">
                <X className="w-6 h-6" />
              </button>
              <h3 className="text-[#e9edef] font-medium">Group info</h3>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#0b141a] custom-scrollbar">
              {/* Group Meta */}
              <div className="bg-[#111b21] py-8 text-center space-y-4 shadow-sm">
                <div className="relative group/icon-change w-48 h-48 mx-auto">
                  <Avatar 
                    src={chatInfo?.groupImage} 
                    name={chatInfo?.name} 
                    size="custom" 
                    className="w-48 h-48 rounded-full border border-[#ffffff05] shadow-lg"
                  />
                  {isGroupAdmin && (
                    <label className="absolute inset-0 bg-black/40 rounded-full flex flex-col items-center justify-center text-white cursor-pointer opacity-0 group-hover/icon-change:opacity-100 transition-opacity">
                      <Camera className="w-8 h-8 mb-2" />
                      <span className="text-[10px] uppercase font-bold">Change Group Photo</span>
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
                <div className="px-6">
                  <h2 className="text-2xl font-normal text-[#e9edef] leading-tight">{chatInfo?.name}</h2>
                  <p className="text-[#8696a0] mt-1">Group • {groupMembers.length} participants</p>
                </div>
              </div>

              {/* Description */}
              <div className="bg-[#111b21] mt-3 p-6 space-y-2 shadow-sm">
                 <h4 className="text-[14px] text-[#00a884]">Description</h4>
                 <p className="text-[15px] text-[#d1d7db] leading-relaxed">
                   {chatInfo?.description || 'No description provided.'}
                 </p>
              </div>

              {/* Members List */}
              <div className="bg-[#111b21] mt-3 pb-6 shadow-sm">
                <div className="p-6 flex items-center justify-between">
                  <h4 className="text-[#8696a0] text-[14px]">
                    {groupMembers.length} participants
                  </h4>
                  {isGroupAdmin && (
                    <button 
                      onClick={() => setShowAddMemberModal(true)}
                      className="p-2 text-[#00a884] hover:bg-[#374248] rounded-full transition-colors"
                    >
                      <UserPlus className="w-5 h-5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  {groupMembers.map(member => (
                    <div key={member.uid} className="flex items-center justify-between px-6 py-3 hover:bg-[#202c33] transition-colors group/member">
                      <div className="flex items-center gap-3">
                        <Avatar 
                          src={member.profileImage} 
                          name={member.fullName} 
                          size="md" 
                          className="w-10 h-10"
                        />
                        <div className="min-w-0">
                          <p className="text-[16px] text-[#e9edef] truncate">{member.fullName}</p>
                          <p className="text-[13px] text-[#8696a0] truncate">{member.status || 'Hey there! I am using FriendSpace'}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {chatInfo?.createdBy === member.uid && (
                          <span className="text-[11px] text-[#00a884] border border-[#00a884] px-1 rounded">
                            Group Admin
                          </span>
                        )}
                        {isGroupAdmin && member.uid !== profile?.uid && (
                          <button 
                            onClick={() => handleRemoveMember(member.uid)}
                            className="p-1.5 text-[#ea0038] opacity-0 group-hover/member:opacity-100 transition-all"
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
              <div className="bg-[#111b21] mt-3 py-4 shadow-sm">
                <button 
                  onClick={handleLeaveGroup}
                  className="w-full flex items-center gap-3 px-6 py-4 text-[#ea0038] hover:bg-[#202c33] transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                  <span className="text-[16px]">Exit group</span>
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
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-[#233138] rounded shadow-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-medium text-[#e9edef]">Add participants</h2>
                <button onClick={() => setShowAddMemberModal(false)} className="p-2 text-[#aebac1] hover:text-[#e9edef]">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="relative mb-4">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8696a0]" />
                <input 
                  type="text"
                  placeholder="Search name"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-[#111b21] rounded-lg py-2 pl-10 pr-4 text-sm text-[#d1d7db] outline-none"
                />
              </div>

              <div className="max-h-80 overflow-y-auto space-y-1 custom-scrollbar">
                {allUsers
                  .filter(u => u.fullName.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map(u => (
                  <div key={u.uid} className="flex items-center justify-between p-3 rounded hover:bg-[#202c33] cursor-pointer" onClick={() => handleAddMember(u.uid)}>
                    <div className="flex items-center gap-3">
                      <Avatar 
                        src={u.profileImage} 
                        name={u.fullName} 
                        size="md" 
                        className="w-10 h-10"
                      />
                      <div>
                        <p className="text-[16px] text-[#e9edef]">{u.fullName}</p>
                        <p className="text-[13px] text-[#8696a0]">{u.status || 'Available'}</p>
                      </div>
                    </div>
                    <button className="p-2 text-[#00a884]">
                      <UserPlus className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
