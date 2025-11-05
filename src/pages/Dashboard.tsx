import { useEffect, useState } from 'react';
import { addDays, isWithinInterval } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { useAuthStore } from '../state/authStore';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [groups, setGroups] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [stats, setStats] = useState<{ groupsJoined: number; sessionsScheduled: number; sessionsAttended: number }>({ groupsJoined: 0, sessionsScheduled: 0, sessionsAttended: 0 });
  const [recommendations, setRecommendations] = useState<any[]>([]);

  useEffect(() => { load(); }, [user]);

  async function load() {
    if (!user) return;
    const { data: memberships } = await supabase
      .from('group_memberships')
      .select('groups(*)')
      .eq('user_id', user.id)
      .eq('status', 'active');
    setGroups((memberships as any)?.map((m: any) => m.groups) ?? []);

    const { data: mySessions } = await supabase
      .from('sessions')
      .select('*, groups(name)')
      .in('group_id', ((memberships as any) ?? []).map((m: any) => m.groups.id));
    setSessions((mySessions as any) ?? []);

    // stats
    const groupsJoined = (memberships as any)?.length ?? 0;
    const { data: scheduledByMe } = await supabase
      .from('sessions')
      .select('id')
      .eq('created_by', user.id);
    const { data: rsvps } = await supabase
      .from('rsvps')
      .select('status')
      .eq('user_id', user.id);
    const sessionsScheduled = scheduledByMe?.length ?? 0;
    const sessionsAttended = (rsvps as any)?.filter((r: any) => r.status === 'attending').length ?? 0;
    setStats({ groupsJoined, sessionsScheduled, sessionsAttended });

    // recommendations: same department, capacity available, not already a member
    const { data: profile } = await supabase.from('profiles').select('department').eq('id', user.id).maybeSingle();
    const myDept = (profile as any)?.department ?? '';
    const myGroupIds = ((memberships as any) ?? []).map((m: any) => m.groups.id);
    const { data: recs } = await supabase
      .from('groups_with_counts')
      .select('*, creator:creator_id(department)')
      .eq('is_public', true)
      .lt('members_count', supabase.rpc as any) as any;
    // Fallback: filter client-side due to PostgREST limitations
    const filtered = ((recs as any) ?? [])
      .filter((g: any) => myDept && (g.creator?.department ?? '') === myDept)
      .filter((g: any) => (g.members_count ?? 0) < g.max_capacity)
      .filter((g: any) => !myGroupIds.includes(g.id))
      .slice(0, 5);
    setRecommendations(filtered);
  }

  const upcoming = sessions.filter(s => {
    const now = new Date();
    const in7 = addDays(now, 7);
    const start = new Date(s.start_time);
    return isWithinInterval(start, { start: now, end: in7 });
  });

  return (
    <div className="grid gap-6 animate-fade">
      <h2 className="text-2xl font-semibold">Dashboard</h2>
      <section className="card">
        <h3 className="mb-2 text-lg font-semibold">My Groups ({groups.length})</h3>
        <ul className="grid gap-1 text-sm">
          {groups.map(g => <li key={g.id}>{g.name}</li>)}
        </ul>
      </section>
      <section className="card">
        <h3 className="mb-2 text-lg font-semibold">Sessions this week ({upcoming.length})</h3>
        <ul className="grid gap-2 text-sm">
          {upcoming.map(s => (
            <li key={s.id} className="flex items-center justify-between">
              <span>{s.groups?.name}</span>
              <span className="text-gray-600 dark:text-gray-300">{new Date(s.start_time).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h3 className="mb-2 text-lg font-semibold">Quick stats</h3>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-2xl font-semibold">{stats.groupsJoined}</div>
            <div className="text-xs text-gray-600 dark:text-gray-300">Groups joined</div>
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.sessionsScheduled}</div>
            <div className="text-xs text-gray-600 dark:text-gray-300">Sessions scheduled</div>
          </div>
          <div>
            <div className="text-2xl font-semibold">{stats.sessionsAttended}</div>
            <div className="text-xs text-gray-600 dark:text-gray-300">RSVP attending</div>
          </div>
        </div>
      </section>
      <section className="card">
        <h3 className="mb-2 text-lg font-semibold">Recommended groups</h3>
        {recommendations.length === 0 ? (
          <div className="text-sm text-gray-600">No recommendations yet.</div>
        ) : (
          <ul className="grid gap-2 text-sm">
            {recommendations.map(r => (
              <li key={r.id} className="flex items-center justify-between">
                <span>{r.name} · {r.course_code}</span>
                <span className="text-gray-600">{r.members_count}/{r.max_capacity}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}


