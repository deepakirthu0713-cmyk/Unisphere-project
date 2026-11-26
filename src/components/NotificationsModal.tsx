import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Bell,
  X,
  AlertTriangle,
  Plus,
  Send,
  Pin
} from 'lucide-react';
import { Announcement } from '../types';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose
}) => {
  const {
    announcements,
    dataLoading,
    addAnnouncement,
    markAnnouncementAsRead,
    currentUser,
    hasNotificationPermission,
    requestNotificationPermission
  } = useApp();

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [showPostModal, setShowPostModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<Announcement['category']>('Academic');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredAnnouncements = announcements.filter(
    (a) => activeCategory === 'all' || a.category.toLowerCase() === activeCategory.toLowerCase()
  );

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim() || posting) return;
    setPostError(null);
    setPosting(true);
    const res = await addAnnouncement({
      title: newTitle.trim(),
      content: newContent.trim(),
      category: newCategory,
      sender: currentUser.name,
      senderRole: currentUser.roleTitle,
      isPinned: false,
      read: true
    });
    setPosting(false);
    if (res.ok) {
      setShowPostModal(false);
      setNewTitle('');
      setNewContent('');
    } else {
      setPostError(res.error || 'Failed to publish notice.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-xl border border-[#E8E3F4] flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#EFEBF8]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-violet-50 text-violet-700 shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-display font-bold text-[#1E1B2E] truncate">
                Announcements & Push Alerts
              </h3>
              <p className="text-xs text-slate-500">
                Official circulars, assignment deadlines, and exam schedule updates
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentUser.role === 'faculty' && (
              <button
                type="button"
                onClick={() => setShowPostModal(true)}
                className="px-3 py-1.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Post Notice</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="p-1.5 rounded-xl text-slate-400 hover:text-[#1E1B2E] hover:bg-[#F3EFFB]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Browser Push Permission Callout */}
        {!hasNotificationPermission && typeof window !== 'undefined' && 'Notification' in window && (
          <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Enable browser push alerts for assignment deadlines, grade updates, and exam schedule changes.</span>
            </div>
            <button
              type="button"
              onClick={requestNotificationPermission}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shrink-0 self-start sm:self-auto"
            >
              Turn On Alerts
            </button>
          </div>
        )}

        {/* Categories Bar */}
        <div className="flex items-center gap-1 p-1 bg-[#F3EFFB] rounded-xl mt-4 mb-2 overflow-x-auto no-scrollbar shrink-0">
          {['all', 'urgent', 'academic', 'exam', 'events', 'fee'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap capitalize transition-colors ${
                activeCategory === cat
                  ? 'bg-violet-700 text-white'
                  : 'text-slate-600 hover:text-[#1E1B2E]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pt-2">
          {filteredAnnouncements.length > 0 ? (
            filteredAnnouncements.map((ann) => {
              const catColor =
                ann.category === 'Exam'
                  ? 'text-violet-700'
                  : ann.category === 'Events'
                  ? 'text-emerald-700'
                  : ann.category === 'Urgent' || ann.category === 'Fee'
                  ? 'text-rose-600'
                  : 'text-slate-600';

              return (
                <div
                  key={ann.id}
                  onClick={() => markAnnouncementAsRead(ann.id)}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                    ann.isPinned
                      ? 'bg-violet-50/40 border-violet-300'
                      : 'bg-white border-[#E8E3F4] hover:border-violet-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${catColor}`}>
                        {ann.category}
                      </span>
                      {ann.isPinned && (
                        <span className="inline-flex items-center gap-1 font-semibold text-violet-700">
                          · <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                      {!ann.read && (
                        <span className="text-violet-700 font-semibold">· New</span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                      {ann.publishedDate}
                    </span>
                  </div>

                  <h4 className="text-sm font-display font-semibold text-[#1E1B2E] mt-1.5">
                    {ann.title}
                  </h4>

                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {ann.content}
                  </p>

                  <div className="pt-2.5 mt-2.5 border-t border-[#EFEBF8] text-[11px] text-slate-500">
                    Issued by <span className="font-semibold text-[#1E1B2E]">{ann.sender}</span> · {ann.senderRole}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center text-xs text-slate-400">
              {dataLoading && announcements.length === 0
                ? 'Syncing announcements from Cloud Firestore...'
                : 'No announcements in this category yet.'}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 mt-2 border-t border-[#EFEBF8] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs"
          >
            Close
          </button>
        </div>
      </div>

      {/* Faculty Post Notice Modal */}
      {showPostModal && (
        <div className="fixed inset-0 z-60 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-[#E8E3F4] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h4 className="text-base font-display font-bold text-[#1E1B2E]">
                Publish Campus Notice
              </h4>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E1B2E] hover:bg-[#F3EFFB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handlePostSubmit(e)} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                  Title / Subject
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Schedule Change: Lecture Shifted to 2 PM"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
                />
              </div>

              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as Announcement['category'])}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
                >
                  <option value="Academic">Academic</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Exam">Exam</option>
                  <option value="Events">Events</option>
                  <option value="Fee">Fee</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                  Announcement Details
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Type the announcement content..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
                />
              </div>

              {postError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {postError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-[#F3EFFB] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={posting}
                  className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{posting ? 'Publishing...' : 'Broadcast to Portal'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
