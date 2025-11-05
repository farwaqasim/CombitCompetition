import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuthStore } from '../state/authStore';

export default function Profile() {
  const { user } = useAuthStore();
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('');
  const [year, setYear] = useState<number | ''>('');
  const [message, setMessage] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  useEffect(() => {
    async function load() {
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      if (data) {
        setName((data as any).name ?? '');
        setUniversity((data as any).university ?? '');
        setDepartment((data as any).department ?? '');
        setSemester((data as any).semester ?? '');
        setYear((data as any).year ?? '');
        setAvatarPreview((data as any).avatar_url ?? null);
      }
    }
    load();
  }, [user]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    let avatar_url: string | null | undefined = avatarPreview || null;
    // upload avatar if file picked
    if (avatarFile) {
      if (!['image/png', 'image/jpeg'].includes(avatarFile.type)) {
        setMessage('Only PNG or JPEG allowed');
        return;
      }
      if (avatarFile.size > 1024 * 1024) {
        setMessage('Image must be <= 1MB');
        return;
      }
      const path = `${user.id}/${Date.now()}-${avatarFile.name}`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, avatarFile, { upsert: false });
      if (upErr) { setMessage(upErr.message); return; }
      const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
      avatar_url = pub.publicUrl;
    }
    const payload = {
      id: user.id,
      email: user.email,
      name,
      university,
      department,
      semester,
      year: year === '' ? null : Number(year),
      avatar_url: avatar_url ?? null
    };
    const { error } = await supabase.from('profiles').upsert(payload);
    if (!error && avatar_url) setAvatarPreview(avatar_url);
    setMessage(error ? error.message : 'Profile saved');
  }

  return (
    <div className="mx-auto max-w-2xl animate-fade">
      <h2 className="mb-4 text-2xl font-semibold">My Profile</h2>
      <form onSubmit={save} className="card grid gap-3">
        <div className="flex items-center gap-4">
          <img src={avatarPreview ?? 'https://placehold.co/96x96?text=Avatar'} alt="avatar" className="h-16 w-16 rounded-full object-cover" />
          <input type="file" accept="image/png,image/jpeg" onChange={e => { const f = e.target.files?.[0] ?? null; setAvatarFile(f); if (f) setAvatarPreview(URL.createObjectURL(f)); }} />
        </div>
        <input className="input" placeholder="Full name" value={name} onChange={e => setName(e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" placeholder="University" value={university} onChange={e => setUniversity(e.target.value)} />
          <input className="input" placeholder="Department" value={department} onChange={e => setDepartment(e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" placeholder="Semester" value={semester} onChange={e => setSemester(e.target.value)} />
          <input className="input" placeholder="Year" type="number" value={year} onChange={e => setYear(e.target.value === '' ? '' : Number(e.target.value))} />
        </div>
        <div className="flex justify-end"><button className="btn-primary" type="submit">Save</button></div>
      </form>
      {message && <p className="mt-2 text-sm text-gray-600">{message}</p>}
    </div>
  );
}


