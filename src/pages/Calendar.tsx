import { useEffect, useState } from 'react';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isSameDay } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useAuthStore } from '../state/authStore';

export default function CalendarPage() {
  const { user } = useAuthStore();
  const [days, setDays] = useState<Date[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);

  useEffect(() => {
    const now = new Date();
    setDays(eachDayOfInterval({ start: startOfMonth(now), end: endOfMonth(now) }));
    load();
  }, [user]);

  async function load() {
    if (!user) return;
    const { data: memberships } = await supabase
      .from('group_memberships')
      .select('groups(id)')
      .eq('user_id', user.id)
      .eq('status', 'active');
    const groupIds = ((memberships as any) ?? []).map((m: any) => m.groups.id);
    if (groupIds.length === 0) { setSessions([]); return; }
    const { data } = await supabase
      .from('sessions')
      .select('*, groups(name)')
      .in('group_id', groupIds);
    setSessions((data as any) ?? []);
  }

  return (
    <div className="animate-fade">
      <h2 className="mb-3 text-2xl font-semibold">Calendar</h2>
      <div className="grid grid-cols-7 gap-2">
        {days.map(d => (
          <div key={d.toISOString()} className="min-h-[110px] rounded-md border border-gray-200 p-2 text-sm dark:border-gray-800">
            <div className="mb-1 font-medium">{format(d, 'd')}</div>
            <ul className="space-y-1">
              {sessions.filter(s => isSameDay(new Date(s.start_time), d)).slice(0,3).map(s => (
                <li key={s.id} className="truncate text-xs text-brand">{s.title} ({s.groups?.name})</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}


