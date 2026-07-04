'use client';
import { MessageCircle } from 'lucide-react';
import { useChat } from './ChatProvider';

export default function ChatIcon({ otherUserId, otherUserName, orderId, orderLabel, className = '' }) {
  const { openChat } = useChat() || {};
  if (!otherUserId || !openChat) return null;
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); openChat({ otherUserId, otherUserName, orderId, orderLabel }); }}
      title={`Chat with ${otherUserName || ''}`}
      className={`inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-700 transition ${className}`}
    >
      <MessageCircle size={15} />
    </button>
  );
}
