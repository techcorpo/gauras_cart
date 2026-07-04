'use client';
import { MessageCircle } from 'lucide-react';
import { useChat } from './ChatProvider';

export default function ChatInboxBadge() {
  const { unread, openInbox } = useChat() || { unread: 0, openInbox: () => {} };
  return (
    <button
      type="button"
      onClick={openInbox}
      className="relative inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-slate-700 text-white"
      title="Messages"
      aria-label="Messages"
    >
      <MessageCircle size={20} />
      {unread > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </button>
  );
}
