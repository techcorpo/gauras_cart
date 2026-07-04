'use client';
import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { apiFetch, Session } from '../lib/api';
import ChatDrawer from './ChatDrawer';
import ChatInboxDrawer from './ChatInboxDrawer';

const ChatCtx = createContext(null);

export function ChatProvider({ children }) {
  const [active, setActive] = useState(null); // { otherUserId, otherUserName, orderId, orderLabel }
  const [inboxOpen, setInboxOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const pollRef = useRef(null);

  const pollUnread = useCallback(async () => {
    if (!Session.access) return;
    try {
      const r = await apiFetch('/chat/unread-count', { auth: true });
      setUnread(r.count || 0);
    } catch { /* unread poll failed */ }
  }, []);

  useEffect(() => {
    pollUnread();
    pollRef.current = setInterval(pollUnread, 20000);
    return () => clearInterval(pollRef.current);
  }, [pollUnread]);

  const openChat  = useCallback((opts) => { setInboxOpen(false); setActive(opts); }, []);
  const closeChat = useCallback(() => { setActive(null); pollUnread(); }, [pollUnread]);
  const openInbox  = useCallback(() => { setActive(null); setInboxOpen(true); }, []);
  const closeInbox = useCallback(() => { setInboxOpen(false); pollUnread(); }, [pollUnread]);

  return (
    <ChatCtx.Provider value={{ openChat, closeChat, openInbox, closeInbox, unread, refreshUnread: pollUnread }}>
      {children}
      {inboxOpen && !active && (
        <ChatInboxDrawer
          onSelect={(sel) => openChat(sel)}
          onClose={closeInbox}
        />
      )}
      {active && <ChatDrawer {...active} onClose={closeChat} />}
    </ChatCtx.Provider>
  );
}
export const useChat = () => useContext(ChatCtx);
