import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuthStore } from '../state/authStore';

export default function CreateGroup() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    course_name: '',
    course_code: '',
    description: '',
    topics: '',
    is_public: true,
    max_capacity: 5,
    preferred_location: '',
    schedule_pref: '',
    meeting_day: '',
    meeting_time: ''
  });
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (form.max_capacity < 3 || form.max_capacity > 10) {
      setError('Capacity must be between 3 and 10.');
      return;
    }
    const schedule_pref = form.meeting_day && form.meeting_time ? `${form.meeting_day} ${form.meeting_time}` : form.schedule_pref;
    const { data, error } = await supabase
      .from('groups')
      .insert({
        ...form,
        schedule_pref,
        topics: form.topics || null,
        preferred_location: form.preferred_location || null,
        creator_id: user.id
      })
      .select()
      .single();
    if (error) return setError(error.message);
    // auto add membership for creator
    await supabase.from('group_memberships').insert({
      user_id: user.id,
      group_id: (data as any).id,
      role: 'creator',
      status: 'active'
    });
    navigate(`/groups/${(data as any).id}`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-4 text-2xl font-semibold">Create Group</h2>
      <form onSubmit={submit} className="card grid gap-3">
        <div>
          <label className="label">Group name</label>
          <input className="input" placeholder="Study Buddies" value={form.name} onChange={e => set('name', e.target.value)} required />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Course name</label>
            <input className="input" value={form.course_name} onChange={e => set('course_name', e.target.value)} required />
          </div>
          <div>
            <label className="label">Course code</label>
            <input className="input" value={form.course_code} onChange={e => set('course_code', e.target.value)} required />
          </div>
        </div>
        <div>
          <label className="label">Description</label>
          <textarea className="input min-h-[96px]" value={form.description} onChange={e => set('description', e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Topics (comma separated)</label>
            <input className="input" value={form.topics} onChange={e => set('topics', e.target.value)} />
          </div>
          <div>
            <label className="label">Max capacity (3–10)</label>
            <input className="input" type="number" min={3} max={10} value={form.max_capacity} onChange={e => set('max_capacity', Number(e.target.value))} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Preferred location</label>
            <input className="input" value={form.preferred_location} onChange={e => set('preferred_location', e.target.value)} />
          </div>
          <div>
            <label className="label">Schedule preference</label>
            <input className="input" placeholder="e.g. Mon/Wed evenings" value={form.schedule_pref} onChange={e => set('schedule_pref', e.target.value)} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Meeting day</label>
            <input className="input" placeholder="e.g. Monday" value={form.meeting_day} onChange={e => set('meeting_day', e.target.value)} />
          </div>
          <div>
            <label className="label">Meeting time</label>
            <input className="input" placeholder="e.g. 5:00 PM" value={form.meeting_time} onChange={e => set('meeting_time', e.target.value)} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input className="h-4 w-4" type="checkbox" checked={form.is_public} onChange={e => set('is_public', e.target.checked)} /> Public group
        </label>
        {error && <div className="text-sm text-red-600">{error}</div>}
        <div className="flex justify-end">
          <button type="submit" className="btn-primary">Create</button>
        </div>
      </form>
    </div>
  );
}


