import React, { useState, useEffect } from 'react';
import { Users, Plus, Hash, MessageSquare, ArrowRight, Trash2, X, Edit3, Image as ImageIcon, Camera } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { groupService } from '../services/groupService';
import { Chat } from '../types';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

export default function Groups() {
  const { isAdmin, profile } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Chat[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupTag, setNewGroupTag] = useState('Engineering');
  const [newGroupIcon, setNewGroupIcon] = useState('');
  const [editingGroup, setEditingGroup] = useState<Chat | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const unsubscribe = groupService.getGroups((fetchedGroups) => {
      setGroups(fetchedGroups);
    }, isAdmin);
    return () => unsubscribe();
  }, [isAdmin]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || !profile) return;

    try {
      if (editingGroup) {
        await groupService.updateGroup(editingGroup.chatId, {
          name: newGroupName,
          description: newGroupDesc,
          tag: newGroupTag,
          groupImage: newGroupIcon || undefined,
        });
      } else {
        await groupService.createGroup({
          name: newGroupName,
          description: newGroupDesc,
          createdBy: profile.uid,
          members: [profile.uid],
          tag: newGroupTag,
          groupImage: newGroupIcon || undefined,
        });
      }
      resetForm();
    } catch (err) {
      console.error(err);
      alert('Failed to process group request');
    }
  };

  const resetForm = () => {
    setShowCreateModal(false);
    setEditingGroup(null);
    setNewGroupName('');
    setNewGroupDesc('');
    setNewGroupTag('Engineering');
    setNewGroupIcon('');
  };

  const handleEditGroup = (e: React.MouseEvent, group: Chat) => {
    e.stopPropagation();
    setEditingGroup(group);
    setNewGroupName(group.name || '');
    setNewGroupDesc(group.description || '');
    setNewGroupTag(group.tag || 'Engineering');
    setNewGroupIcon(group.groupImage || '');
    setShowCreateModal(true);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 300) {
      alert("Icon is too large. Limit 300KB.");
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Content = event.target?.result as string;
      setNewGroupIcon(base64Content);
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteGroup = async (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this group?')) {
      try {
        await groupService.deleteGroup(chatId);
      } catch (err) {
        console.error(err);
        alert('Failed to delete group');
      }
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
         <div>
            <h1 className="text-3xl font-bold mb-2">My Groups</h1>
            <p className="text-slate-400">Collaborate with your inner circles for project research and focused learning.</p>
         </div>
         <button 
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-500 text-white h-[55px] px-6 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-95 transition-all"
         >
            <Plus className="w-5 h-5 flex-shrink-0" /> <span className="truncate">New Group</span>
         </button>
      </header>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
         {groups.map((group) => {
           const isGroupAdmin = group.createdBy === profile?.uid;
           return (
             <div 
               key={group.chatId} 
               onClick={() => navigate(`/chat/${group.chatId}`)}
               className="p-8 rounded-[2.5rem] bg-slate-900/50 border border-slate-800 hover:border-indigo-500/30 transition-all group cursor-pointer relative overflow-hidden"
             >
                <div className="mb-6 flex justify-between items-start">
                   <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform overflow-hidden font-bold">
                      {group.groupImage ? (
                        <img src={group.groupImage} alt={group.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xl uppercase">{group.name?.charAt(0) || <Hash className="w-7 h-7" />}</span>
                      )}
                   </div>
                   <div className="flex gap-2">
                      <div className="px-3 py-1 rounded-full bg-slate-800 text-[10px] font-bold text-slate-500 uppercase">
                         {group.tag || 'General'}
                      </div>
                      {(isAdmin || isGroupAdmin) && (
                        <>
                          <button 
                            onClick={(e) => handleEditGroup(e, group)}
                            className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={(e) => handleDeleteGroup(e, group.chatId)}
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                   </div>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{group.name}</h3>
                <p className="text-sm text-slate-500 leading-relaxed mb-8 line-clamp-2">{group.description}</p>
                
                <div className="flex items-center justify-between mt-auto">
                   <div className="flex items-center gap-2 text-xs font-bold text-indigo-400">
                      <Users className="w-4 h-4" />
                      {group.members.length} Members
                   </div>
                   {isGroupAdmin && (
                     <div className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-[8px] uppercase font-black tracking-widest text-indigo-400">
                       Group Lead
                     </div>
                   )}
                </div>

                {/* Polish blur */}
                <div className="absolute -bottom-10 -right-10 w-24 h-24 bg-indigo-500/10 blur-[40px] rounded-full group-hover:bg-indigo-500/20 transition-all" />
             </div>
           );
         })}
         {groups.length === 0 && (
           <div className="col-span-full py-20 text-center bg-slate-900/30 border border-dashed border-slate-800 rounded-[3rem]">
             <div className="w-16 h-16 bg-slate-800/50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-slate-600">
                <Users className="w-8 h-8" />
             </div>
             <h3 className="text-xl font-bold text-white mb-2">No Groups Joined</h3>
             <p className="text-slate-500 mb-8 max-w-xs mx-auto text-sm">You haven't joined any signal circles yet. Create one or wait for an invitation.</p>
             <button 
               onClick={() => setShowCreateModal(true)}
               className="text-indigo-400 font-bold hover:text-indigo-300 transition-colors underline underline-offset-8"
             >
               Launch First signal
             </button>
           </div>
         )}
      </div>

      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreateModal(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-white">{editingGroup ? 'Edit Group Settings' : 'Create New Group'}</h2>
                <button onClick={resetForm} className="p-2 text-slate-400 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleCreateGroup} className="space-y-6">
                {/* Icon Selection */}
                <div className="flex flex-col items-center gap-4 mb-8">
                  <div className="relative group/icon">
                    <div className="w-24 h-24 rounded-[2rem] bg-slate-800 border-2 border-dashed border-slate-700 flex items-center justify-center overflow-hidden transition-all group-hover/icon:border-indigo-500/50">
                      {newGroupIcon ? (
                        <img src={newGroupIcon} className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-slate-600" />
                      )}
                    </div>
                    <label className="absolute bottom-0 right-0 w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center text-white cursor-pointer shadow-lg hover:bg-indigo-500 transition-all">
                      <Camera className="w-4 h-4" />
                      <input type="file" className="hidden" accept="image/*" onChange={handleFileSelect} />
                    </label>
                  </div>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Group Identity Icon</p>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-500 ml-1">Group Name</label>
                  <input 
                    autoFocus
                    type="text" 
                    required
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="w-full bg-slate-800/50 border border-slate-700/50 rounded-2xl p-4 text-white focus:border-indigo-500 outline-none transition-all"
                    placeholder="e.g. Advanced AI Research"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-500 ml-1">Description</label>
                  <textarea 
                    rows={3}
                    value={newGroupDesc}
                    onChange={(e) => setNewGroupDesc(e.target.value)}
                    className="w-full bg-slate-800/50 border border-slate-700/50 rounded-2xl p-4 text-white focus:border-indigo-500 outline-none transition-all resize-none"
                    placeholder="What's this circle about?"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-500 ml-1">Category Tag</label>
                  <select 
                    value={newGroupTag}
                    onChange={(e) => setNewGroupTag(e.target.value)}
                    className="w-full bg-slate-800/50 border border-slate-700/50 rounded-2xl p-4 text-white focus:border-indigo-500 outline-none transition-all"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Design">Design</option>
                    <option value="Management">Management</option>
                    <option value="Science">Science</option>
                    <option value="Social">Social</option>
                  </select>
                </div>

                <button 
                  type="submit"
                  disabled={isUploading}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white py-4 rounded-2xl font-bold transition-all shadow-xl shadow-indigo-600/20 active:scale-95"
                >
                  {editingGroup ? 'Update signal Parameters' : 'Confirm Registration'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
