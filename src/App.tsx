import { Route, Routes, Link, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from './state/authStore';
import { supabase } from './lib/supabaseClient';
import Dashboard from './pages/Dashboard';
import Groups from './pages/Groups';
import GroupDetail from './pages/GroupDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import CreateGroup from './pages/CreateGroup';
import Home from './pages/Home';
import Notifications from './pages/Notifications';
import CalendarPage from './pages/Calendar';

function AppNav() {
  const { user, signOut, loadSession } = useAuthStore();
  useEffect(() => { loadSession(); }, [loadSession]);

  return (
    <header className="w-full border-b border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-950/60 backdrop-blur supports-[backdrop-filter]:bg-white/50 sticky top-0 z-40">
      <nav className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link to="/" className="text-lg font-semibold text-brand">Study Circle</Link>
        <Link to="/groups" className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white">Groups</Link>
        {!!user && <Link to="/dashboard" className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white">Dashboard</Link>}
        <div className="ml-auto flex items-center gap-3">
          {!user ? (
            <>
              <Link to="/login" className="btn-outline">Login</Link>
              <Link to="/register" className="btn-primary">Register</Link>
            </>
          ) : (
            <>
              <Link to="/calendar" className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white">Calendar</Link>
              <Link to="/notifications" className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white">Notifications</Link>
              <Link to="/profile" className="btn-outline">Profile</Link>
              <button onClick={signOut} className="btn-primary">Logout</button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loaded } = useAuthStore();
  if (!loaded) return <div style={{ padding: 24 }}>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  useEffect(() => {
    const { data: subscription } = supabase.auth.onAuthStateChange(() => {
      useAuthStore.getState().loadSession();
    });
    return () => subscription.subscription.unsubscribe();
  }, []);

  return (
    <div className="flex w-full flex-col">
      <AppNav />
      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/groups/:id" element={<GroupDetail />} />
          <Route path="/groups/create" element={<RequireAuth><CreateGroup /></RequireAuth>} />
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
          <Route path="/calendar" element={<RequireAuth><CalendarPage /></RequireAuth>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </main>
      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-center text-sm text-gray-500 dark:text-gray-400">© {new Date().getFullYear()} Study Circle</footer>
    </div>
  );
}


