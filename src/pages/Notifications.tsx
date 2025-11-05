import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuthStore } from '../state/authStore';

export default function Notifications() {
  const { user } = useAuthStore();
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => { load(); }, [user]);
  async function load() {
    if (!user) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setItems((data as any) ?? []);
  }

  async function markRead(id: string) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    await load();
  }

  return (
    <div className="card animate-fade">
      <h2 className="mb-2 text-lg font-semibold">Notifications</h2>
      {items.length === 0 ? <div className="text-sm text-gray-600">No notifications</div> : (
        <ul className="grid gap-2">
          {items.map(n => (
            <li key={n.id} className="flex items-center justify-between text-sm">
              <span>{n.type}: {n.data?.message ?? ''}</span>
              {!n.is_read && <button className="btn-outline" onClick={() => markRead(n.id)}>Mark as read</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


