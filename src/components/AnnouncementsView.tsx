import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Megaphone,
  Search,
  Pin,
  Calendar,
  Plus,
  Send,
  Trash2,
  X
} from 'lucide-react';
import { Announcement } from '../types';

export const AnnouncementsView: React.FC = () => {
  const {
    currentUser,
    dataLoading,
    announcements,
    addAnnouncement,
    deleteAnnouncement,
    markAnnouncementAsRead
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showPublishModal, setShowPublishModal] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<Announcement['category']>('Academic');
  const [newPinned, setNewPinned] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const categories = ['all', 'urgent', 'academic', 'exam', 'events', 'fee'];
  const isFaculty = currentUser.role === 'faculty';

  const filteredAnnouncements = announcements.filter((item) => {
    const matchesCategory =
      selectedCategory === 'all' ||
      item.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sender.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    setPublishError(null);
    setPublishing(true);
    const res = await addAnnouncement({
      title: newTitle.trim(),
      content: newContent.trim(),
      category: newCategory,
      sender: currentUser.name,
      senderRole: currentUser.roleTitle,
      isPinned: newPinned,
      read: true
    });
    setPublishing(false);
    if (res.ok) {
      setShowPublishModal(false);
      setNewTitle('');
      setNewContent('');
      setNewPinned(false);
    } else {
      setPublishError(res.error || 'Failed to publish announcement.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1E1B2E] tracking-tight">
            Campus Notice Board
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Official university circulars, exam updates, and academic announcements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 bg-white border border-[#E8E3F4] px-3 py-2 rounded-xl">
            <Calendar className="w-3.5 h-3.5 text-violet-700" />
            <span>Semester Autumn 2026</span>
          </div>

          {isFaculty && (
            <button
              type="button"
              onClick={() => setShowPublishModal(true)}
              className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Publish Notice</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-[#E8E3F4] p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search circulars, exams, notices..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-[#E8E3F4] bg-[#FAF8FD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 min-h-[40px]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F3EFFB] rounded-xl w-full md:w-auto overflow-x-auto no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap min-h-[36px] ${
                selectedCategory === cat
                  ? 'bg-violet-700 text-white'
                  : 'text-slate-600 hover:text-[#1E1B2E]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Announcements List */}
      <div className="space-y-3">
        {filteredAnnouncements.length > 0 ? (
          filteredAnnouncements.map((ann) => {
            const cat = ann.category.toLowerCase();
            const catAccent =
              cat === 'urgent'
                ? 'text-rose-600'
                : cat === 'exam'
                ? 'text-violet-700'
                : cat === 'fee'
                ? 'text-amber-700'
                : cat === 'events'
                ? 'text-emerald-700'
                : 'text-slate-600';

            return (
              <div
                key={ann.id}
                onClick={() => markAnnouncementAsRead(ann.id)}
                className={`bg-white rounded-2xl border p-5 transition-colors cursor-pointer ${
                  ann.isPinned
                    ? 'border-violet-300 bg-violet-50/30'
                    : 'border-[#E8E3F4] hover:border-violet-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold capitalize ${catAccent}`}>
                      {ann.category}
                    </span>
                    {ann.isPinned && (
                      <span className="inline-flex items-center gap-1 font-semibold text-violet-700">
                        · <Pin className="w-3 h-3" /> Pinned
                      </span>
                    )}
                    {!ann.read && (
                      <span className="text-violet-700 font-semibold">· Unread</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 font-mono tabular-nums">
                      {ann.publishedDate}
                    </span>
                    {isFaculty && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void deleteAnnouncement(ann.id);
                        }}
                        title="Delete announcement"
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="text-sm sm:text-base font-display font-semibold text-[#1E1B2E] mt-2">
                  {ann.title}
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-1.5">
                  {ann.content}
                </p>

                <div className="mt-4 pt-3 border-t border-[#EFEBF8] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div>
                    <span className="font-semibold text-[#1E1B2E]">{ann.sender}</span>
                    <span> · {ann.senderRole}</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Apex Institute Administration
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-2xl border border-[#E8E3F4] p-12 text-center text-slate-400">
            <Megaphone className="w-7 h-7 mx-auto mb-2 text-violet-300" />
            <p className="text-sm font-semibold text-[#1E1B2E]">
              {dataLoading && announcements.length === 0
                ? 'Syncing campus announcements from Cloud Firestore...'
                : announcements.length === 0
                ? 'No campus announcements published yet.'
                : 'No circulars match your search.'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {announcements.length === 0
                ? 'Faculty notices will appear here automatically in real time.'
                : 'Try selecting another category or clearing the search filter.'}
            </p>
          </div>
        )}
      </div>

      {/* Faculty Publish Notice Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-[#E8E3F4] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h3 className="text-base font-display font-bold text-[#1E1B2E]">
                Publish Campus Notice
              </h3>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E1B2E] hover:bg-[#F3EFFB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublish} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                  Title / Subject
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mid-Term Viva Schedule"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="font-semibold text-[#1E1B2E] block mb-1.5">Category</label>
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

                <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[#E8E3F4] bg-[#FAF8FD] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPinned}
                    onChange={(e) => setNewPinned(e.target.checked)}
                    className="rounded border-violet-300 text-violet-700 focus:ring-violet-500"
                  />
                  <span className="font-semibold text-[#1E1B2E]">Pin Notice</span>
                </label>
              </div>

              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                  Announcement Details
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Type the announcement content for students and faculty..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
                />
              </div>

              {publishError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {publishError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-[#F3EFFB] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={publishing}
                  className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{publishing ? 'Publishing...' : 'Broadcast to Portal'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
