import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  MessageSquare,
  Send,
  Paperclip,
  Search,
  CheckCheck,
  FileText,
  ArrowLeft,
  Plus,
  X
} from 'lucide-react';
import { Avatar } from './Avatar';
import { ChatChannel } from '../types';

export const MessagingView: React.FC = () => {
  const {
    currentUser,
    dataLoading,
    channels,
    messages,
    activeChannelId,
    setActiveChannelId,
    createChannel,
    sendMessage
  } = useApp();

  const [inputContent, setInputContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'faculty' | 'group' | 'direct'>('all');
  const [attachedFile, setAttachedFile] = useState<{ name: string; size: string; type: string } | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [showNewChannelModal, setShowNewChannelModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelType, setNewChannelType] = useState<ChatChannel['type']>('group');
  const [newChannelRole, setNewChannelRole] = useState('');
  const [creatingChannel, setCreatingChannel] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeChannel = channels.find((c) => c.id === activeChannelId) || channels[0];
  const currentMessages = messages[activeChannelId] || [];

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length, activeChannelId, mobileShowChat]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputContent.trim() && !attachedFile) || !activeChannelId || sending) return;
    setChatError(null);
    setSending(true);
    const res = await sendMessage(activeChannelId, inputContent.trim(), attachedFile || undefined);
    setSending(false);
    if (res.ok) {
      setInputContent('');
      setAttachedFile(null);
    } else {
      setChatError(res.error || 'Failed to send message.');
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    setChatError(null);
    setCreatingChannel(true);
    const res = await createChannel({
      name: newChannelName.trim(),
      type: newChannelType,
      recipientRole: newChannelRole.trim() || undefined
    });
    setCreatingChannel(false);
    if (res.ok) {
      setShowNewChannelModal(false);
      setNewChannelName('');
      setNewChannelRole('');
      setMobileShowChat(true);
    } else {
      setChatError(res.error || 'Could not create conversation thread.');
    }
  };

  const filteredChannels = channels.filter((ch) => {
    const matchesFilter = filterType === 'all' || ch.type === filterType;
    const matchesSearch = ch.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleSelectChannel = (channelId: string) => {
    setActiveChannelId(channelId);
    setMobileShowChat(true);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E8E3F4] overflow-hidden flex flex-col md:flex-row h-[calc(100vh-152px)] md:h-[calc(100vh-132px)] min-h-[500px]">
      {/* Conversation List Screen (always visible on md+, hidden on <md when chat is open) */}
      <div
        className={`${
          mobileShowChat ? 'hidden md:flex' : 'flex'
        } w-full md:w-80 border-b md:border-b-0 md:border-r border-[#EFEBF8] flex-col shrink-0 bg-[#FAF8FD] h-full`}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-[#EFEBF8] space-y-3 bg-white">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-[#1E1B2E] flex items-center gap-2 text-base">
              <MessageSquare className="w-4 h-4 text-violet-700" />
              <span>Messages</span>
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {channels.length} threads
              </span>
              {currentUser.role === 'faculty' && (
                <button
                  type="button"
                  onClick={() => setShowNewChannelModal(true)}
                  className="px-2.5 py-1 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>New</span>
                </button>
              )}
            </div>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search faculty or groups..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E8E3F4] bg-[#FAF8FD] focus:bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 min-h-[40px]"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#F3EFFB] rounded-xl overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All' },
              { id: 'faculty', label: 'Professors' },
              { id: 'group', label: 'Groups' },
              { id: 'direct', label: 'Direct' }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id as typeof filterType)}
                className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  filterType === f.id
                    ? 'bg-violet-700 text-white'
                    : 'text-slate-600 hover:text-[#1E1B2E]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Channel List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#EFEBF8]">
          {filteredChannels.length > 0 ? (
            filteredChannels.map((ch) => {
              const isActive = ch.id === activeChannelId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectChannel(ch.id)}
                  className={`w-full p-3.5 flex items-start gap-3 text-left transition-colors min-h-[64px] ${
                    isActive
                      ? 'bg-violet-50/90'
                      : 'hover:bg-white'
                  }`}
                >
                  <div className="relative shrink-0">
                    <Avatar src={ch.avatar} name={ch.name} size="md" />
                    {ch.status === 'online' && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className={`text-xs font-semibold truncate ${isActive ? 'text-violet-900' : 'text-[#1E1B2E]'}`}>
                        {ch.name}
                      </h4>
                      <span className="text-[11px] text-slate-400 font-mono tabular-nums shrink-0">
                        {ch.lastMessageTime}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {ch.lastMessage}
                    </p>

                    {(ch.recipientRole || ch.membersCount) && (
                      <p className="text-[11px] text-slate-400 mt-1 truncate">
                        {ch.recipientRole && <span className="text-violet-700 font-medium">{ch.recipientRole}</span>}
                        {ch.recipientRole && ch.membersCount ? ' · ' : ''}
                        {ch.membersCount ? `${ch.membersCount} members` : ''}
                      </p>
                    )}
                  </div>

                  {ch.unreadCount > 0 && (
                    <span className="bg-violet-700 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full min-w-[18px] text-center tabular-nums shrink-0 mt-0.5">
                      {ch.unreadCount}
                    </span>
                  )}
                </button>
              );
            })
          ) : (
            <div className="p-6 text-center text-xs text-slate-400">
              {dataLoading && channels.length === 0
                ? 'Loading campus conversations...'
                : channels.length === 0
                ? 'No conversation threads created yet.'
                : 'No conversations match your filter.'}
            </div>
          )}
        </div>
      </div>

      {/* Active Chat Screen (always visible on md+, only shown on <md when mobileShowChat is true) */}
      <div
        className={`${
          mobileShowChat ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col min-w-0 bg-white h-full`}
      >
        {!activeChannel ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
            <MessageSquare className="w-8 h-8 mb-2 text-violet-300" />
            <p className="text-sm font-semibold text-[#1E1B2E]">No active conversation</p>
            <p className="text-xs text-slate-400 mt-1">
              Select a faculty member or course group to start messaging.
            </p>
          </div>
        ) : (
          <>
        {/* Active Chat Header */}
        <div className="px-4 py-3 border-b border-[#EFEBF8] flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileShowChat(false)}
              aria-label="Back to conversations"
              className="md:hidden p-2 -ml-1.5 rounded-xl text-slate-600 hover:text-[#1E1B2E] hover:bg-[#F3EFFB] min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <Avatar src={activeChannel.avatar} name={activeChannel.name} size="md" />

            <div className="min-w-0">
              <h3 className="text-sm font-display font-semibold text-[#1E1B2E] truncate">
                {activeChannel.name}
              </h3>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                {activeChannel.status === 'online' ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <span className="text-emerald-700 font-medium">Active now</span>
                  </>
                ) : (
                  <span>Offline</span>
                )}
                {activeChannel.recipientRole && (
                  <span className="truncate">· {activeChannel.recipientRole}</span>
                )}
              </p>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 hidden sm:block shrink-0">
            Campus Directory Chat
          </div>
        </div>

        {/* Message Thread */}
        <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 bg-[#FAF8FD]">
          {currentMessages.length === 0 && (
            <div className="h-full flex items-center justify-center text-center text-xs text-slate-400 py-8">
              No messages in this thread yet. Send a message below to start the conversation.
            </div>
          )}
          {currentMessages.map((msg) => {
            const isSelf = msg.isSelf || msg.senderId === currentUser.id;

            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 max-w-[88%] sm:max-w-[74%] ${
                  isSelf ? 'ml-auto flex-row-reverse' : ''
                }`}
              >
                {!isSelf && (
                  <Avatar
                    src={msg.senderAvatar}
                    name={msg.senderName}
                    size="sm"
                    className="self-end"
                  />
                )}

                <div className="space-y-1 min-w-0">
                  {!isSelf && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="font-semibold text-[#1E1B2E]">{msg.senderName}</span>
                      <span>· {msg.senderRole}</span>
                    </div>
                  )}

                  <div
                    className={`px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed break-words ${
                      isSelf
                        ? 'bg-violet-700 text-white rounded-br-sm'
                        : 'bg-white border border-[#E8E3F4] text-[#1E1B2E] rounded-bl-sm'
                    }`}
                  >
                    <p>{msg.content}</p>

                    {msg.attachment && (
                      <div
                        className={`mt-2 p-2 rounded-xl flex items-center gap-2 text-xs font-medium ${
                          isSelf ? 'bg-violet-800/80 text-white' : 'bg-[#F3EFFB] text-[#1E1B2E]'
                        }`}
                      >
                        <FileText className="w-4 h-4 shrink-0" />
                        <span className="truncate">{msg.attachment.name}</span>
                        <span className="text-[11px] opacity-75 font-mono tabular-nums shrink-0">
                          {msg.attachment.size}
                        </span>
                      </div>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-1 text-[11px] text-slate-400 font-mono tabular-nums ${
                      isSelf ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <span>{msg.timestamp}</span>
                    {isSelf && <CheckCheck className="w-3.5 h-3.5 text-violet-600" />}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Prompts */}
        <div className="px-4 py-2 border-t border-[#EFEBF8] bg-white flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
            Quick replies:
          </span>
          {[
            'Good morning Professor, when is the project viva scheduled?',
            'Where can I find the Lab 4 starter code?',
            'Could you share the assignment submission guidelines?'
          ].map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setInputContent(prompt)}
              className="px-2.5 py-1 rounded-lg bg-[#F3EFFB] hover:bg-violet-100 text-violet-800 text-[11px] font-medium whitespace-nowrap transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Attachment Preview */}
        {attachedFile && (
          <div className="px-4 py-2 bg-violet-50 border-t border-[#E8E3F4] flex items-center justify-between gap-2 text-xs text-violet-900 shrink-0">
            <span className="flex items-center gap-1.5 font-medium min-w-0">
              <FileText className="w-3.5 h-3.5 text-violet-700 shrink-0" />
              <span className="truncate">
                Attached: {attachedFile.name} ({attachedFile.size})
              </span>
            </span>
            <button
              type="button"
              onClick={() => setAttachedFile(null)}
              className="p-1 rounded-lg text-violet-700 hover:bg-violet-100 shrink-0"
              aria-label="Remove attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {chatError && (
          <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2 shrink-0">
            <span>{chatError}</span>
            <button
              type="button"
              onClick={() => setChatError(null)}
              className="text-rose-600 hover:text-rose-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Message Input Form */}
        <form
          onSubmit={(e) => void handleSendMessage(e)}
          className="p-3 sm:p-4 border-t border-[#EFEBF8] flex items-center gap-2 bg-white shrink-0"
        >
          <label
            title="Attach file"
            className="p-2.5 text-slate-500 hover:text-violet-700 hover:bg-[#F3EFFB] rounded-xl cursor-pointer transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
          >
            <Paperclip className="w-4 h-4" />
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  const f = e.target.files[0];
                  setAttachedFile({
                    name: f.name,
                    size: (f.size / 1024).toFixed(1) + ' KB',
                    type: f.type
                  });
                }
              }}
            />
          </label>

          <input
            type="text"
            placeholder={`Message ${activeChannel.name}...`}
            value={inputContent}
            onChange={(e) => setInputContent(e.target.value)}
            className="flex-1 min-w-0 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-[#E8E3F4] bg-[#FAF8FD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 min-h-[44px]"
          />

          <button
            type="submit"
            disabled={sending || (!inputContent.trim() && !attachedFile)}
            aria-label="Send message"
            className="p-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white disabled:opacity-40 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
          >
            {sending ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </form>
          </>
        )}
      </div>

      {/* Faculty Create Thread Modal */}
      {showNewChannelModal && (
        <div className="fixed inset-0 z-50 bg-[#1E1B2E]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-[#E8E3F4] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEBF8]">
              <h3 className="text-base font-display font-bold text-[#1E1B2E]">
                Create Campus Thread
              </h3>
              <button
                type="button"
                onClick={() => setShowNewChannelModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E1B2E] hover:bg-[#F3EFFB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateChannel(e)} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                  Thread / Channel Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Course Q&A Thread"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-[#1E1B2E] block mb-1.5">Thread Type</label>
                  <select
                    value={newChannelType}
                    onChange={(e) => setNewChannelType(e.target.value as ChatChannel['type'])}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] bg-white focus:outline-none focus:border-violet-600"
                  >
                    <option value="group">Course Group</option>
                    <option value="faculty">Professor Desk</option>
                    <option value="direct">Direct Thread</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-[#1E1B2E] block mb-1.5">
                    Role / Label (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dept of CSE"
                    value={newChannelRole}
                    onChange={(e) => setNewChannelRole(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8E3F4] text-[#1E1B2E] focus:outline-none focus:border-violet-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewChannelModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-[#F3EFFB] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingChannel}
                  className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-semibold disabled:opacity-50"
                >
                  {creatingChannel ? 'Creating...' : 'Create Thread'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
