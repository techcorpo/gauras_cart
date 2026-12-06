'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { useChat } from '../../components/ChatProvider';
import { useUI } from '../../components/Providers';
import { MessageCircle } from 'lucide-react';

export default function ChatInboxPage() {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const { openChat } = useChat() || {};
  const { t } = useUI() || { t: (x) => x };

  async function load() {
    setLoading(true);
    try { const r = await apiFetch('/chat/threads', { auth: true }); setThreads(r.threads || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4 flex items-center gap-2"><MessageCircle /> {t('Messages')}</h1>
      {loading && <div className="text-slate-500">{t('Loading…')}</div>}
      {!loading && threads.length === 0 && <div className="text-slate-500">{t('No messages yet')}</div>}
      <div className="space-y-2">
        {threads.map((th) => (
          <button key={th.thread_id}
            onClick={() => openChat({ otherUserId: th.other_user_id, otherUserName: th.other_name })}
            className="w-full text-left bg-white text-slate-900 border border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 rounded-lg p-3 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-between">
            <div>
              <div className="font-semibold">{th.other_name} <span className="text-xs text-slate-500">({th.other_role})</span></div>
              <div className="text-sm text-slate-600 dark:text-slate-300 truncate max-w-[380px]">{th.last_body || t('No messages yet')}</div>
            </div>
            <div className="text-right">
              {th.last_message_at && <div className="text-xs text-slate-400">{new Date(th.last_message_at).toLocaleString()}</div>}
              {th.unread_count > 0 && <span className="inline-block mt-1 min-w-[20px] px-1 h-5 rounded-full bg-red-500 text-white text-xs font-bold text-center">{th.unread_count}</span>}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
