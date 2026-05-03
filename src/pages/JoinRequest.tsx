import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/userService';
import { 
  ClipboardCheck, 
  Send, 
  Image as ImageIcon, 
  Building2, 
  GraduationCap, 
  MessageSquare,
  Sparkles,
  Camera
} from 'lucide-react';

export default function JoinRequest() {
  const { user, profile, isApproved, isPending } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    department: '',
    year: '',
    reason: '',
    messageToAdmin: '',
  });

  useEffect(() => {
    if (isApproved) navigate('/dashboard');
    if (isPending) navigate('/pending');
    
    // Pre-fill form if profile exists (for resubmission)
    if (profile && !isPending && !isApproved) {
      setFormData(prev => ({
        ...prev,
        department: profile.department || prev.department,
        year: profile.year || prev.year,
      }));
      if (profile.profileImage) {
        setImagePreview(profile.profileImage);
      }
    }
  }, [isApproved, isPending, profile, navigate]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      await userService.submitJoinRequest(user.uid, {
        ...formData,
        fullName: profile?.fullName || user.displayName || '',
        email: user.email || '',
      }, imageFile || undefined);
      navigate('/pending');
    } catch (err) {
      console.error(err);
      alert('Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 py-12 px-6 mt-[27px]">
      <div className="max-w-2xl mx-auto">
         <motion.div 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           className="text-center mb-12"
         >
           <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <ClipboardCheck className="text-indigo-400 w-8 h-8" />
           </div>
           <h1 className="text-4xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">Join the Community</h1>
           <p className="text-slate-400">Please provide your details for our moderation team to review.</p>
         </motion.div>

         <form onSubmit={handleSubmit} className="space-y-8">
            {/* Profile Image Upload */}
            <div className="flex flex-col items-center gap-4">
               <div className="relative group cursor-pointer">
                  <div className="w-32 h-32 rounded-3xl bg-slate-900 border-2 border-dashed border-slate-700 flex items-center justify-center overflow-hidden transition-all group-hover:border-indigo-500/50">
                     {imagePreview ? (
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                     ) : (
                        <div className="text-center p-4">
                           <Camera className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                           <span className="text-[10px] font-bold text-slate-500 uppercase">Upload Photo</span>
                        </div>
                     )}
                     <input 
                       type="file" 
                       accept="image/*" 
                       onChange={handleImageChange}
                       className="absolute inset-0 opacity-0 cursor-pointer"
                     />
                  </div>
                  {imagePreview && (
                    <div className="absolute -bottom-2 -right-2 bg-indigo-600 p-2 rounded-xl shadow-lg border-2 border-slate-950">
                       <Sparkles className="w-4 h-4 text-white" />
                    </div>
                  )}
               </div>
               <p className="text-xs text-slate-500">Optional: Helps us verify you're a student.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                   <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">Department</label>
                   <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input 
                        required
                        placeholder="Computer Science"
                        value={formData.department}
                        onChange={(e) => setFormData({...formData, department: e.target.value})}
                        className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                      />
                   </div>
                </div>
                <div className="space-y-2">
                   <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">Academic Year</label>
                   <div className="relative">
                      <GraduationCap className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input 
                        required
                        placeholder="3rd Year"
                        value={formData.year}
                        onChange={(e) => setFormData({...formData, year: e.target.value})}
                        className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                      />
                   </div>
                </div>
            </div>

            <div className="space-y-2">
               <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">Reason for joining</label>
               <div className="relative">
                  <Sparkles className="absolute left-4 top-4 w-5 h-5 text-slate-500" />
                  <textarea 
                    required
                    placeholder="Why would you like to be part of FriendSpace?"
                    rows={3}
                    value={formData.reason}
                    onChange={(e) => setFormData({...formData, reason: e.target.value})}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all resize-none"
                  />
               </div>
            </div>

            <div className="space-y-2">
               <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider ml-1">Note to Admin (Optional)</label>
               <div className="relative">
                  <MessageSquare className="absolute left-4 top-4 w-5 h-5 text-slate-500" />
                  <textarea 
                    placeholder="Anything else you'd like to share?"
                    rows={2}
                    value={formData.messageToAdmin}
                    onChange={(e) => setFormData({...formData, messageToAdmin: e.target.value})}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all resize-none"
                  />
               </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white py-5 rounded-3xl font-bold transition-all shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3"
            >
              {loading ? <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-white"></div> : <><Send className="w-5 h-5" /> Submit Application</>}
            </button>
         </form>

         <p className="mt-12 text-center text-xs text-slate-500 leading-relaxed">
            By submitting, you agree to follow our community guidelines. <br /> Our team typically reviews requests within 24-48 hours.
         </p>
      </div>
    </div>
  );
}
