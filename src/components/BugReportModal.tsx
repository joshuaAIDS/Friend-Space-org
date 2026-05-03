import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Bug, Send, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { bugReportService, BugSeverity } from '../services/bugReportService';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';

interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BugReportModal: React.FC<BugReportModalProps> = ({ isOpen, onClose }) => {
  const { user, profile } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<BugSeverity>(BugSeverity.MEDIUM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !user) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await bugReportService.submitReport({
        title,
        description,
        severity,
        uid: user.uid,
        fullName: profile?.fullName || user.displayName || 'Member'
      });
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setTitle('');
        setDescription('');
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to submit system anomaly report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-[#233138] rounded shadow-2xl z-[101] overflow-hidden border border-[#ffffff10]"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-[#00a884]/10 flex items-center justify-center text-[#00a884]">
                    <Bug className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-medium text-[#e9edef]">Report a bug</h2>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 text-[#aebac1] hover:text-[#e9edef] transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {isSuccess ? (
                <div className="py-10 flex flex-col items-center text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-16 h-16 bg-[#00a884]/20 rounded-full flex items-center justify-center text-[#00a884] mb-4"
                  >
                    <CheckCircle2 className="w-10 h-10" />
                  </motion.div>
                  <h3 className="text-lg font-medium text-[#e9edef] mb-1">Report Submitted</h3>
                  <p className="text-sm text-[#8696a0]">Thank you! We've received your report.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {error && (
                    <div className="p-3 bg-[#ea0038]/10 border border-[#ea0038]/20 rounded text-[#ea0038] text-sm flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      {error}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-sm text-[#00a884]">Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="What's wrong?"
                      className="w-full bg-[#111b21] rounded py-2.5 px-3 text-[15px] text-[#d1d7db] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]/50 transition-all font-normal"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm text-[#00a884]">Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Tell us what happened..."
                      rows={4}
                      className="w-full bg-[#111b21] rounded py-2.5 px-3 text-[15px] text-[#d1d7db] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]/50 transition-all font-normal resize-none"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-sm text-[#00a884]">Priority</label>
                      <select
                        value={severity}
                        onChange={(e) => setSeverity(e.target.value as BugSeverity)}
                        className="w-full bg-[#111b21] rounded py-2.5 px-3 text-[15px] text-[#d1d7db] focus:outline-none focus:ring-1 focus:ring-[#00a884]/50 transition-all font-normal appearance-none cursor-pointer"
                      >
                        <option value={BugSeverity.LOW}>Low</option>
                        <option value={BugSeverity.MEDIUM}>Medium</option>
                        <option value={BugSeverity.HIGH}>High</option>
                        <option value={BugSeverity.CRITICAL}>Critical</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        disabled={isSubmitting || !title.trim() || !description.trim()}
                        className="w-full h-[42px] bg-[#00a884] hover:bg-[#008f6f] text-[#111b21] rounded font-bold transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        <span>{isSubmitting ? 'Sending...' : 'Send'}</span>
                        <Send className="w-4 h-4 ml-1" />
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
