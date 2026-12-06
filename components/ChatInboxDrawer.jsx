'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { useUI } from './Providers';
import { X, MessageCircle } from 'lucide-react';

export default function ChatInboxDrawer({ onSelect, onClose }) {
  const { t } = useUI() || { t: (x) => x };
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const r = await apiFetch('/chat/threads', { auth: true });
      setThreads(r.threads || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="fixed inset-0 z-[100] flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative ml-auto h-full w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-slate-800 text-white">
          <div className="flex items-center gap-2 font-bold"><MessageCircle size={18} /> {t('Messages')}</div>
          <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded" aria-label="Close"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 bg-slate-50 dark:bg-slate-950">
          {loading && <div className="text-slate-500 text-center mt-6">{t('Loading…') || 'Loading…'}</div>}
          {!loading && threads.length === 0 && (
            <div className="text-center text-slate-400 mt-10">
              <MessageCircle className="mx-auto mb-2 opacity-40" size={40} />
              <div>{t('No messages yet')}</div>
            </div>
          )}
          <div className="space-y-2">
            {threads.map((th) => (
              <button
                key={th.thread_id}
                onClick={() => onSelect({ otherUserId: th.other_user_id, otherUserName: th.other_name })}
                className="w-full text-left bg-white text-slate-900 border border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 rounded-lg p-3 hover:bg-amber-50 dark:hover:bg-slate-700 flex items-center justify-between transition"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate">
                    {th.other_name}
                    <span className="text-xs text-slate-400 font-normal ml-2">({th.other_role})</span>
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-300 truncate">{th.last_body || t('No messages yet')}</div>
                </div>
                <div className="text-right ml-3 shrink-0">
                  {th.last_message_at && (
                    <div className="text-[10px] text-slate-400">
                      {new Date(th.last_message_at).toLocaleDateString()}
                    </div>
                  )}
                  {th.unread_count > 0 && (
                    <span className="inline-block mt-1 min-w-[20px] px-1 h-5 rounded-full bg-red-500 text-white text-xs font-bold text-center leading-5">
                      {th.unread_count}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
