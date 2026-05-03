export type UserRole = 'admin' | 'member' | 'pending' | 'rejected' | 'bot';
export type ApprovalStatus = 'new' | 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  department?: string;
  major?: string;
  year?: string;
  bio?: string;
  interests?: string[];
  socialLinks?: {
    instagram?: string;
    linkedin?: string;
    twitter?: string;
    github?: string;
  };
  profileImage?: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  joinedAt?: any;
  createdAt: any;
  updatedAt: any;
  isOnline?: boolean;
  status?: string;
  lastSeen?: any;
  provider?: string;
  isBot?: boolean;
  notificationPreferences?: {
    privateMessages: boolean;
    communityUpdates: boolean;
    groupActivity: boolean;
    announcements: boolean;
  };
}

export interface JoinRequest {
  requestId: string;
  uid: string;
  fullName: string;
  email: string;
  department: string;
  year: string;
  reason: string;
  messageToAdmin?: string;
  profileImage?: string;
  status: ApprovalStatus;
  requestedAt: any;
  reviewedAt?: any;
  reviewedBy?: string;
  reviewNote?: string;
}

export interface Chat {
  chatId: string;
  type: 'community' | 'private' | 'group';
  name?: string;
  description?: string;
  tag?: string;
  category?: string;
  members: string[];
  createdBy: string;
  createdAt: any;
  updatedAt: any;
  lastMessage?: string;
  lastMessageTime?: any;
  lastMessageSenderId?: string;
  unreadCount?: number;
  groupImage?: string;
  isActive: boolean;
}

export interface Message {
  messageId: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderType: UserRole;
  isBot?: boolean;
  text: string;
  messageType: 'text' | 'image' | 'file';
  fileUrl?: string;
  fileName?: string;
  replyToMessageId?: string;
  seenBy: string[];
  createdAt: any;
  editedAt?: any;
  deletedAt?: any;
}

export interface Announcement {
  announcementId: string;
  title: string;
  content: string;
  createdBy: string;
  authorName?: string;
  createdAt: any;
  updatedAt: any;
  priority: 'low' | 'medium' | 'high';
  isPinned: boolean;
  attachmentUrl?: string;
}
