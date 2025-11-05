import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl py-10 animate-fadeUp">
      <section className="rounded-xl bg-gradient-to-br from-brand to-brand-dark p-10 text-white shadow-lg">
        <h1 className="text-3xl font-bold tracking-tight">Find and manage study groups with ease</h1>
        <p className="mt-2 max-w-2xl text-white/90">Create public or private groups for your courses, schedule sessions, and keep everyone on the same page.</p>
        <div className="mt-5 flex gap-3">
          <Link to="/groups" className="btn bg-white text-brand hover:bg-white/90">Browse Groups</Link>
          <Link to="/register" className="btn-outline border-white text-white hover:bg-white/10">Get Started</Link>
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="card">
          <h3 className="font-semibold">Create & Join</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Open or private groups with capacity limits and approvals.</p>
        </div>
        <div className="card">
          <h3 className="font-semibold">Schedule Sessions</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Organize meetings and track attendance with simple RSVPs.</p>
        </div>
        <div className="card">
          <h3 className="font-semibold">Personal Dashboard</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">See upcoming sessions and the groups you’re part of.</p>
        </div>
      </section>
    </div>
  );
}


