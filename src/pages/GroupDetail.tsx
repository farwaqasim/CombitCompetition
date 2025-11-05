import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { supabase } from '../lib/supabaseClient';
import { Group, Session } from '../types';
import { useAuthStore } from '../state/authStore';

export default function GroupDetail() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionAttendees, setSessionAttendees] = useState<Record<string, { attending: number; maybe: number; cannot: number }>>({});
  const [requests, setRequests] = useState<any[]>([]);
  const isCreator = useMemo(() => user && group && user.id === group.creator_id, [user, group]);
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const [resources, setResources] = useState<any[]>([]);

  useEffect(() => { load(); }, [id]);

  async function load() {
    if (!id) return;
    const { data: g } = await supabase.from('groups').select('*').eq('id', id).single();
    setGroup(g as any);
    const { data: m } = await supabase
      .from('group_memberships')
      .select('*, profiles(name, email)')
      .eq('group_id', id)
      .eq('status', 'active');
    setMembers((m as any) ?? []);
    const { data: s } = await supabase
      .from('sessions')
      .select('*')
      .eq('group_id', id)
      .order('start_time', { ascending: true });
    setSessions((s as any) ?? []);
    const ids = ((s as any) ?? []).map((row: any) => row.id);
    if (ids.length) {
      const { data: r } = await supabase
        .from('rsvps')
        .select('session_id,status');
      const map: Record<string, { attending: number; maybe: number; cannot: number }> = {};
      (r as any)?.forEach((x: any) => {
        if (!map[x.session_id]) map[x.session_id] = { attending: 0, maybe: 0, cannot: 0 };
        if (x.status === 'attending') map[x.session_id].attending++;
        else if (x.status === 'maybe') map[x.session_id].maybe++;
        else map[x.session_id].cannot++;
      });
      setSessionAttendees(map);
    } else setSessionAttendees({});
    if (isCreator) {
      const { data: r } = await supabase
        .from('join_requests')
        .select('*, profiles(name, email)')
        .eq('group_id', id)
        .eq('status', 'pending');
      setRequests((r as any) ?? []);
    }
    const { data: res } = await supabase
      .from('resources')
      .select('*')
      .eq('group_id', id)
      .order('uploaded_at', { ascending: false });
    setResources((res as any) ?? []);
  }

  async function joinPublic() {
    if (!user || !group || !id) return;
    // capacity check on DB via RPC or server policies ideally; here naive client check
    const activeCount = members.length;
    if (activeCount >= group.max_capacity) return alert('Group is full');
    const { error } = await supabase.from('group_memberships').upsert({
      user_id: user.id,
      group_id: id,
      role: 'member',
      status: 'active'
    }, { onConflict: 'user_id,group_id', ignoreDuplicates: true });
    if (error) return alert(error.message);
    await load();
  }

  async function requestJoin() {
    if (!user || !id) return;
    const { error } = await supabase.from('join_requests').insert({ user_id: user.id, group_id: id, status: 'pending' });
    if (error) return alert(error.message);
    alert('Join request sent');
  }

  async function approve(reqId: string) {
    if (!id || !group) return;
    const activeCount = members.length;
    if (activeCount >= group.max_capacity) return alert('Group is full');
    const { data: req } = await supabase.from('join_requests').update({ status: 'approved', acted_at: new Date().toISOString() }).eq('id', reqId).select().single();
    if (req) {
      await supabase.from('group_memberships').upsert({ user_id: (req as any).user_id, group_id: id, role: 'member', status: 'active' }, { onConflict: 'user_id,group_id', ignoreDuplicates: true });
    }
    await load();
  }

  async function reject(reqId: string) {
    await supabase.from('join_requests').update({ status: 'rejected', acted_at: new Date().toISOString() }).eq('id', reqId);
    await load();
  }

  async function leave() {
    if (!user || !id) return;
    await supabase.from('group_memberships').delete().eq('group_id', id).eq('user_id', user.id);
    await load();
  }

  async function createSession() {
    const title = prompt('Session title');
    const start = prompt('Start time (YYYY-MM-DD HH:MM)');
    const end = prompt('End time (YYYY-MM-DD HH:MM)');
    if (!title || !start || !end || !id || !user) return;
    const startIso = new Date(start.replace(' ', 'T')).toISOString();
    const endIso = new Date(end.replace(' ', 'T')).toISOString();
    const { error } = await supabase.from('sessions').insert({
      group_id: id,
      title,
      agenda: null,
      location: null,
      start_time: startIso,
      end_time: endIso,
      created_by: user.id,
      status: 'scheduled'
    });
    if (error) return alert(error.message);
    await load();
  }

  async function cancelSession(idToCancel: string) {
    await supabase.from('sessions').update({ status: 'canceled' }).eq('id', idToCancel);
    await load();
  }

  async function deleteGroup() {
    if (!group) return;
    if (!confirm('Delete this group? This cannot be undone.')) return;
    await supabase.from('groups').delete().eq('id', group.id);
    window.history.back();
  }

  async function rsvp(sessionId: string, status: 'attending' | 'maybe' | 'cannot') {
    if (!user) return;
    await supabase.from('rsvps').upsert({ session_id: sessionId, user_id: user.id, status });
    await load();
  }

  async function uploadResource() {
    if (!user || !id || !resourceFile) return;
    const path = `${id}/${user.id}-${Date.now()}-${resourceFile.name}`;
    const { error: upErr } = await supabase.storage.from('resources').upload(path, resourceFile, { upsert: false });
    if (upErr) return alert(upErr.message);
    const { data: pub } = supabase.storage.from('resources').getPublicUrl(path);
    await supabase.from('resources').insert({
      group_id: id,
      uploaded_by: user.id,
      filename: resourceFile.name,
      url: pub.publicUrl,
      mime_type: resourceFile.type
    });
    setResourceFile(null);
    await load();
  }

  if (!group) return <div className="text-sm text-gray-500">Loading...</div>;

  const amMember = !!members.find(m => m.user_id === user?.id);

  return (
    <div className="grid gap-6 animate-fade">
      <div className="card">
        <h2 className="text-2xl font-semibold">{group.name} ({group.course_code})</h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{group.description}</p>
        <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">{members.length}/{group.max_capacity} · {group.is_public ? 'Public' : 'Private'} · {group.schedule_pref ?? ''} · {group.preferred_location ?? ''}</div>
        <div className="mt-3 flex gap-2">
          {!amMember && group.is_public && <button className="btn-primary" onClick={joinPublic}>Join group</button>}
          {!amMember && !group.is_public && <button className="btn-primary" onClick={requestJoin}>Request to join</button>}
          {amMember && <button className="btn-outline" onClick={leave}>Leave group</button>}
          {isCreator && <button className="btn-outline" onClick={deleteGroup}>Delete group</button>}
        </div>
      </div>

      <section className="card">
        <h3 className="mb-2 text-lg font-semibold">Members</h3>
        <ul className="grid gap-1 text-sm">
          {members.map(m => (
            <li key={m.id}>{m.profiles?.name ?? m.profiles?.email ?? m.user_id} {m.role === 'creator' ? '(creator)' : ''}</li>
          ))}
        </ul>
      </section>

      {isCreator && (
        <section className="card">
          <h3 className="mb-2 text-lg font-semibold">Pending join requests</h3>
          {requests.length === 0 ? <div className="text-sm text-gray-600">No pending requests</div> : (
            <ul className="grid gap-2">
              {requests.map(r => (
                <li key={r.id} className="flex items-center justify-between">
                  <span className="text-sm">{r.profiles?.name ?? r.profiles?.email ?? r.user_id}</span>
                  <div className="flex gap-2">
                    <button className="btn-primary" onClick={() => approve(r.id)}>Approve</button>
                    <button className="btn-outline" onClick={() => reject(r.id)}>Reject</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Sessions</h3>
          {amMember && <button className="btn-primary" onClick={createSession}>New session</button>}
        </div>
        {sessions.length === 0 ? <div className="text-sm text-gray-600">No sessions yet</div> : (
          <ul className="grid gap-2">
            {sessions.map(s => (
              <li key={s.id} className="rounded-md border border-gray-200 p-3 dark:border-gray-800">
                <div className="font-medium">{s.title}</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">{format(new Date(s.start_time), 'PPpp')} → {format(new Date(s.end_time), 'PPpp')}</div>
                <div className="text-xs text-gray-500">Attending: {sessionAttendees[s.id]?.attending ?? 0} · Maybe: {sessionAttendees[s.id]?.maybe ?? 0} · Cannot: {sessionAttendees[s.id]?.cannot ?? 0}</div>
                {amMember && (
                  <div className="mt-2 flex gap-2">
                    <button className="btn-primary" onClick={() => rsvp(s.id, 'attending')}>Attending</button>
                    <button className="btn-outline" onClick={() => rsvp(s.id, 'maybe')}>Maybe</button>
                    <button className="btn-outline" onClick={() => rsvp(s.id, 'cannot')}>Cannot</button>
                    {(isCreator || user?.id === s.created_by) && s.status !== 'canceled' && (
                      <button className="btn-outline" onClick={() => cancelSession(s.id)}>Cancel</button>
                    )}
                    {s.status === 'canceled' && <span className="text-sm text-red-600">Canceled</span>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Resources</h3>
          {amMember && (
            <div className="flex items-center gap-2">
              <input type="file" onChange={e => setResourceFile(e.target.files?.[0] ?? null)} />
              <button className="btn-primary" onClick={uploadResource}>Upload</button>
            </div>
          )}
        </div>
        {resources.length === 0 ? <div className="text-sm text-gray-600">No resources yet</div> : (
          <ul className="grid gap-2">
            {resources.map(r => (
              <li key={r.id} className="flex items-center justify-between text-sm">
                <a className="text-brand underline" href={r.url} target="_blank" rel="noreferrer">{r.filename}</a>
                <span className="text-gray-600">{new Date(r.uploaded_at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}


