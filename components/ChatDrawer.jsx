'use client';
import { useEffect, useRef, useState } from 'react';
import { apiFetch, Session } from '../lib/api';
import { useUI } from './Providers';
import { X, Send } from 'lucide-react';

export default function ChatDrawer({ otherUserId, otherUserName, orderId, orderLabel, onClose }) {
  const { t } = useUI() || { t: (x) => x };
  const [threadId, setThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const meId = Session.user?.id;
  const endRef = useRef(null);
  const pollRef = useRef(null);
  const lastAtRef = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await apiFetch('/chat/open', { method: 'POST', auth: true, body: { other_user_id: otherUserId, order_id: orderId || null } });
        if (!alive) return;
        setThreadId(r.thread_id);
        setMessages(r.messages || []);
        lastAtRef.current = r.messages?.length ? r.messages[r.messages.length - 1].created_at : new Date(0).toISOString();
      } catch (e) { console.error(e); }
    })();
    return () => { alive = false; };
  }, [otherUserId, orderId]);

  useEffect(() => {
    if (!threadId) return;
    pollRef.current = setInterval(async () => {
      try {
        const since = lastAtRef.current || new Date(0).toISOString();
        const r = await apiFetch(`/chat/threads/${threadId}/messages?since=${encodeURIComponent(since)}`, { auth: true });
        if (r.messages?.length) {
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            const fresh = r.messages.filter((m) => !seen.has(m.id));
            if (!fresh.length) return prev;
            return [...prev, ...fresh];
          });
          const maxAt = r.messages.reduce((acc, m) => (m.created_at > acc ? m.created_at : acc), lastAtRef.current);
          lastAtRef.current = maxAt;
        }
      } catch { /* poll error ignored */ }
    }, 6000);
    return () => clearInterval(pollRef.current);
  }, [threadId]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function send() {
    const text = body.trim();
    if (!text || sending || !threadId) return;
    setSending(true);
    try {
      const r = await apiFetch(`/chat/threads/${threadId}/messages`, { method: 'POST', auth: true, body: { body: text, order_id: orderId || null } });
      setMessages((prev) => [...prev, r.message]);
      lastAtRef.current = r.message.created_at;
      setBody('');
    } catch (e) { alert(e.message); }
    finally { setSending(false); }
  }

  return (
    <div className="fixed inset-0 z-[100] flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative ml-auto h-full w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-slate-800 text-white">
          <div>
            <div className="font-bold">{otherUserName || t('Chat')}</div>
            {orderLabel && <div className="text-xs text-slate-300">{t('Re:')} {orderLabel}</div>}
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-slate-50 dark:bg-slate-950">
          {messages.length === 0 && <div className="text-center text-slate-400 mt-8">{t('No messages yet')}</div>}
          {messages.map((m) => {
            const mine = m.sender_id === meId;
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${mine ? 'bg-amber-500 text-slate-950 rounded-br-sm' : 'bg-white text-slate-900 border border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 rounded-bl-sm'}`}>
                  <div className="whitespace-pre-wrap break-words">{m.body}</div>
                  <div className={`text-[10px] mt-1 ${mine ? 'text-amber-950' : 'text-slate-500 dark:text-slate-400'}`}>{new Date(m.created_at).toLocaleString()}</div>
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>
        <div className="p-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex gap-2">
          <textarea
            className="input flex-1 resize-none h-12 text-sm"
            placeholder={t('Type a message')}
            value={body}
            maxLength={2000}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          />
          <button onClick={send} disabled={sending || !body.trim()} className="px-4 rounded-lg bg-amber-500 text-white font-bold disabled:opacity-40">
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
