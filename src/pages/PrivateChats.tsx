import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { chatService } from '../services/chatService';
import { Chat, Message, UserProfile } from '../types';
import { useAuth } from '../context/AuthContext';
import { Avatar, LazyImage } from '../components/ui/Avatar';
import { 
  Users, 
  Send, 
  User as UserIcon, 
  MessageSquare, 
  Search, 
  MoreHorizontal,
  Megaphone,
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
  PanelLeftOpen,
  Camera
} from 'lucide-react';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { cn, formatSafeDate } from '../lib/utils';
import { useLocation, useNavigate, Link } from 'react-router-dom';

export default function PrivateChats() {
  const { user, profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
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
    const checkInitialChat = async () => {
      if (location.state?.startChatWith && members.length > 0) {
        const targetUser = location.state.startChatWith;
        await handleStartChat(targetUser);
        // Clear state so it doesn't re-trigger on refresh or back navigation
        navigate(location.pathname, { replace: true, state: {} });
      }
    };
    
    if (!loading && members.length > 0) {
      checkInitialChat();
    }
  }, [location.state, members, loading]);

  useEffect(() => {
    if (selectedChat) {
      const unsubscribeMessages = chatService.getMessages(selectedChat.chatId, setMessages);
      const unsubscribeTyping = chatService.listenTypingStatus(selectedChat.chatId, setTypingUsers);
      
      // Reset unread count for this chat
      if (selectedChat.unreadCount && selectedChat.unreadCount > 0) {
        chatService.resetUnreadCount(selectedChat.chatId);
      }
      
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
    <div className="h-full flex bg-[#111b21] overflow-hidden relative text-[#e9edef]">
      {/* Sidebar - Chat List & User Search */}
      <div className={cn(
        "flex flex-col transition-all duration-300 ease-in-out h-full bg-[#111b21] shrink-0 border-r border-[#ffffff10]",
        isSidebarCollapsed 
          ? "w-0 md:w-20 opacity-0 md:opacity-100" 
          : "w-full md:w-[400px] opacity-100",
        selectedChat && isSidebarCollapsed ? "hidden md:flex" : "flex"
      )}>
        {/* Sidebar Header */}
        <div className="h-[60px] bg-[#202c33] flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-4">
            <Avatar 
              src={profile?.profileImage} 
              name={profile?.fullName} 
              size="sm" 
              className="w-10 h-10 cursor-pointer hover:opacity-80"
            />
          </div>
          <div className="flex items-center gap-1">
             <button className="p-2 text-[#aebac1] hover:bg-[#374248] rounded-full transition-colors" title="Status">
               <Circle className="w-6 h-6" />
             </button>
             <button className="p-2 text-[#aebac1] hover:bg-[#374248] rounded-full transition-colors" title="New Chat">
               <MessageSquare className="w-6 h-6" />
             </button>
             <button className="p-2 text-[#aebac1] hover:bg-[#374248] rounded-full transition-colors" title="Menu">
               <MoreHorizontal className="w-6 h-6" />
             </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="p-2 space-y-2 shrink-0">
          <div className="relative group px-2">
            <div className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8696a0] group-focus-within:text-[#00a884] transition-colors z-10 flex items-center justify-center">
              <Search className="w-4 h-4" />
            </div>
            <input 
              type="text" 
              placeholder="Search or start a new chat"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#202c33] rounded-lg py-1.5 pl-12 pr-4 text-sm text-[#d1d7db] placeholder:text-[#8696a0] focus:outline-none transition-all font-normal"
            />
          </div>

          <div className="flex items-center gap-2 px-2 pb-1 overflow-x-auto no-scrollbar">
            {['All', 'Unread', 'Favourites', 'Groups'].map((filter) => (
              <button
                key={filter}
                className={cn(
                  "px-3 py-1 rounded-full text-sm whitespace-nowrap transition-colors",
                  filter === 'All' ? "bg-[#005c4b] text-[#e9edef]" : "bg-[#202c33] text-[#8696a0] hover:bg-[#374248]"
                )}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {searchQuery && !isSidebarCollapsed ? (
            <div className="py-2">
              <p className="text-xs font-medium text-[#00a884] px-4 py-2 uppercase tracking-wider">Contacts</p>
              {filteredMembers.map(m => (
                <button
                  key={m.uid}
                  onClick={() => handleStartChat(m)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#202c33] transition-colors group"
                >
                  <Avatar 
                    src={m.profileImage} 
                    name={m.fullName} 
                    size="md" 
                    className="w-12 h-12"
                  />
                  <div className="flex-1 text-left min-w-0 border-b border-[#ffffff05] pb-3">
                    <p className="font-medium text-[#e9edef] truncate">{m.fullName}</p>
                    <p className="text-sm text-[#8696a0] truncate">{m.status || 'Hey there! I am using FriendSpace'}</p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-2">
              {chats.map(chat => {
                const isActive = selectedChat?.chatId === chat.chatId;
                return (
                  <button
                    key={chat.chatId}
                    onClick={() => setSelectedChat(chat)}
                    className={cn(
                      "w-full flex items-center px-4 py-3 transition-colors relative group",
                      isActive ? "bg-[#2a3942]" : "hover:bg-[#202c33]"
                    )}
                  >
                    <Avatar 
                      src={getChatPartnerImage(chat)} 
                      name={getChatPartnerName(chat)} 
                      size="md" 
                      className="w-12 h-12"
                    />
                    <div className={cn(
                      "flex-1 text-left min-w-0 ml-3 py-3",
                      !isActive && "border-b border-[#ffffff05]"
                    )}>
                      <div className="flex justify-between items-center mb-0.5">
                        <p className="font-medium text-[16px] text-[#e9edef] truncate tracking-tight">
                          {getChatPartnerName(chat)}
                        </p>
                        {chat.lastMessageTime && (
                           <span className="text-xs text-[#8696a0]">
                             {formatSafeDate(chat.lastMessageTime, 'HH:mm')}
                           </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 overflow-hidden">
                          {chat.lastMessageSenderId === user?.uid && <CheckCheck className="w-4 h-4 text-[#53bdeb] shrink-0" />}
                          <p className="text-[14px] text-[#8696a0] truncate font-normal">
                            {chat.lastMessage || 'Start a conversation...'}
                          </p>
                        </div>
                        {(chat.unreadCount || 0) > 0 && (
                          <span className="bg-[#25d366] text-[#111b21] text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={cn(
        "flex-1 flex flex-col bg-[#0b141a] relative min-w-0",
        (selectedChat && isSidebarCollapsed) ? "flex" : "hidden md:flex"
      )}>
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="h-[60px] bg-[#202c33] px-4 flex items-center justify-between shrink-0 border-l border-[#ffffff05] relative z-10">
               <div className="flex items-center gap-3">
                  <button 
                    onClick={() => {
                      if (window.innerWidth < 768) setSelectedChat(null);
                    }}
                    className="p-1 md:hidden text-[#8696a0] hover:text-[#e9edef]"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <Link to={`/profile/${selectedChat.members.find(id => id !== user?.uid)}`}>
                    <Avatar 
                      src={getChatPartnerImage(selectedChat)} 
                      name={getChatPartnerName(selectedChat)} 
                      size="sm" 
                      className="w-10 h-10 cursor-pointer"
                    />
                  </Link>
                  <Link to={`/profile/${selectedChat.members.find(id => id !== user?.uid)}`} className="cursor-pointer group">
                    <h2 className="text-[#e9edef] font-medium leading-tight group-hover:underline">{getChatPartnerName(selectedChat)}</h2>
                    <p className="text-[12px] text-[#8696a0]">online</p>
                  </Link>
               </div>
               <div className="flex items-center gap-2">
                  <button className="p-2 text-[#aebac1] hover:bg-[#374248] rounded-full transition-colors">
                    <Search className="w-5 h-5" />
                  </button>
                  <button className="p-2 text-[#aebac1] hover:bg-[#374248] rounded-full transition-colors">
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
               </div>
            </div>

            {/* Messages View */}
            <div 
              className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-2 relative"
              style={{
                backgroundImage: `url("https://w7.pngwing.com/pngs/303/305/png-transparent-whatsapp-social-media-background-social-media-design-patterns-white-text-black.png")`,
                backgroundSize: '400px',
                backgroundBlendMode: 'soft-light',
                backgroundColor: '#0b141a'
              }}
            >
              <AnimatePresence initial={false}>
                {messages.map((msg, idx) => {
                  const isOwn = msg.senderId === user?.uid;
                  const prevMsg = messages[idx - 1];
                  const showDateSeparator = !prevMsg || 
                    formatSafeDate(msg.createdAt, 'yyyy-MM-dd') !== 
                    formatSafeDate(prevMsg.createdAt, 'yyyy-MM-dd');
                  
                  return (
                    <React.Fragment key={msg.messageId}>
                      {showDateSeparator && (
                        <div className="flex justify-center my-4">
                          <span className="px-3 py-1.5 rounded-lg bg-[#182229] border border-[#ffffff05] text-[11px] text-[#8696a0] uppercase tracking-wide">
                            {formatSafeDate(msg.createdAt, 'MMMM d, yyyy')}
                          </span>
                        </div>
                      )}
                      
                      <div className={cn(
                        "flex w-full mb-1",
                        isOwn ? "justify-end" : "justify-start"
                      )}>
                        <div className={cn(
                          "max-w-[85%] md:max-w-[65%] rounded-lg px-2 py-1 shadow relative group",
                          isOwn ? "bg-[#005c4b] text-[#e9edef] rounded-tr-none" : "bg-[#202c33] text-[#e9edef] rounded-tl-none"
                        )}>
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
                            {isOwn && <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />}
                          </div>

                          {/* Bubble Tails */}
                          <div className={cn(
                            "absolute top-0 w-3 h-4",
                            isOwn 
                              ? "-right-2 bg-[#005c4b] [clip-path:polygon(0%_0%,0%_100%,100%_0%)]" 
                              : "-left-2 bg-[#202c33] [clip-path:polygon(100%_0%,100%_100%,0%_0%)]"
                          )} />
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="bg-[#202c33] px-4 py-2 flex items-center gap-2 shrink-0 relative z-10">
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
                      placeholder="Type a message"
                      className="w-full bg-[#2a3942] rounded-lg py-2.5 px-4 text-[15px] text-[#d1d7db] placeholder:text-[#8696a0] focus:outline-none transition-all"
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
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center bg-[#222e35]">
             <div className="max-w-md space-y-6">
                <div className="w-64 h-64 mx-auto bg-indigo-500/10 rounded-full flex items-center justify-center border border-indigo-500/20 shadow-2xl shadow-indigo-500/10">
                   <Megaphone className="w-32 h-32 text-indigo-400 opacity-50" />
                </div>
                <h2 className="text-3xl font-light text-[#e9edef]">FriendSpace Web</h2>
                <p className="text-[#8696a0] text-sm leading-relaxed">
                  Connect with your friends and stay updated with campus life. <br/>
                  Your private conversations are secured and prioritized.
                </p>
                <div className="pt-8 border-t border-[#ffffff05] flex items-center justify-center gap-2 text-[#8696a0] text-xs">
                   <Users className="w-4 h-4" />
                   Secure Campus Network
                </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
