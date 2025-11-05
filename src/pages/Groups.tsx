import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { Group } from '../types';
import { useAuthStore } from '../state/authStore';

export default function Groups() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [search, setSearch] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [location, setLocation] = useState('');
  const [meeting, setMeeting] = useState('');
  const [department, setDepartment] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { user } = useAuthStore();

  useEffect(() => {
    load();
  }, []);

  async function load(q?: string) {
    let query = supabase
      .from('groups_with_counts')
      .select('*, creator:creator_id(name, department)', { count: 'exact' });
    if (q) query = query.ilike('name', `%${q}%`);
    if (courseCode) query = query.ilike('course_code', `%${courseCode}%`);
    if (location) query = query.ilike('preferred_location', `%${location}%`);
    if (meeting) query = query.ilike('schedule_pref', `%${meeting}%`);
    if (department) query = query.ilike('creator.department', `%${department}%`);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data } = await query.order('created_at', { ascending: false }).range(from, to);
    setGroups((data as any) ?? []);
  }

  return (
    <div className="grid gap-4 animate-fade">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        <input
          className="input flex-1"
          placeholder="Search groups by name"
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && load(search)}
        />
        <input className="input" placeholder="Course code" value={courseCode} onChange={e => setCourseCode(e.target.value)} />
        <input className="input" placeholder="Location" value={location} onChange={e => setLocation(e.target.value)} />
        <input className="input" placeholder="Meeting day/time" value={meeting} onChange={e => setMeeting(e.target.value)} />
        <input className="input" placeholder="Department" value={department} onChange={e => setDepartment(e.target.value)} />
        <div className="flex items-center gap-2">
          <button className="btn-outline" onClick={() => { setPage(1); load(search); }}>Filter</button>
          {user && <Link to="/groups/create" className="btn-primary">Create Group</Link>}
        </div>
      </div>
      <div className="grid gap-3">
        {groups.map(g => (
          <Link key={g.id} to={`/groups/${g.id}`} className="card hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-semibold">{g.name} ({g.course_code})</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">{g.course_name} · {g.schedule_pref ?? ''}</div>
                <div className="text-xs text-gray-500">Creator: {((g as any).creator?.name) ?? '—'}</div>
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-300">{g.members_count ?? 0}/{g.max_capacity} · {g.is_public ? 'Public' : 'Private'}</div>
            </div>
          </Link>
        ))}
        {groups.length === 0 && <div className="text-sm text-gray-600">No groups found.</div>}
      </div>
      <div className="flex items-center justify-center gap-2">
        <button className="btn-outline" onClick={() => { if (page > 1) { setPage(p => p - 1); setTimeout(() => load(search), 0); } }}>&larr; Prev</button>
        <span className="text-sm">Page {page}</span>
        <button className="btn-outline" onClick={() => { setPage(p => p + 1); setTimeout(() => load(search), 0); }}>Next &rarr;</button>
      </div>
    </div>
  );
}


