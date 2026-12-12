import { useEffect, useState, useRef } from 'react';
import { notificationApi } from '../services/reviewApi';
import { dateStr } from '../../../shared/utils/format';

/** Bell icon with unread badge + dropdown. Polls every 60s. */
export default function NotificationBell() {
    const [data, setData] = useState({ unread_count: 0, notifications: [] });
    const [open, setOpen] = useState(false);
    const [tick, setTick] = useState(0);
    const box = useRef(null);

    useEffect(() => {
        let alive = true;
        notificationApi.list().then((d) => alive && setData(d)).catch(() => {});
        return () => { alive = false; };
    }, [tick]);

    useEffect(() => {
        const t = setInterval(() => setTick((n) => n + 1), 60000);
        const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', close);
        return () => { clearInterval(t); document.removeEventListener('mousedown', close); };
    }, []);

    const readAll = async () => { await notificationApi.markRead(); setTick((n) => n + 1); };
    const readOne = async (n) => { if (!n.is_read) { await notificationApi.markRead(n.id); setTick((x) => x + 1); } };

    return (
        <div className="relative" ref={box}>
            <button onClick={() => setOpen(!open)} className="p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer relative" title="Notifications">
                <i className="ri-notification-3-line text-xl"></i>
                {data.unread_count > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{data.unread_count > 9 ? '9+' : data.unread_count}</span>
                )}
            </button>
            {open && (
                <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 z-50">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                        <span className="font-bold text-gray-900 dark:text-white">Notifications</span>
                        {data.unread_count > 0 && <button onClick={readAll} className="text-xs font-bold text-purple-600">Mark all read</button>}
                    </div>
                    {data.notifications.length === 0 && <p className="p-6 text-center text-sm text-gray-500">You're all caught up.</p>}
                    {data.notifications.map((n) => (
                        <div key={n.id} onClick={() => readOne(n)} className={`px-4 py-3 border-b border-gray-50 dark:border-gray-700/50 cursor-pointer ${n.is_read ? '' : 'bg-purple-50/60 dark:bg-purple-500/10'}`}>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{n.title}</p>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">{n.body}</p>
                            <p className="text-[10px] text-gray-400 mt-1">{dateStr(n.created_at)}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
