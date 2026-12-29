import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowUpRight, LogOut, Menu, X, Zap } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  async function logout() {
    try {
      await signOut();
      setOpen(false);
      navigate('/');
    } catch (error) {
      window.alert(error.message);
    }
  }

  const linkClass = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-white"><Zap size={19} fill="currentColor" /></span>
          Event<span className="text-blue-600">X</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={linkClass}>Explore events</NavLink>
          {user ? <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink> : null}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <span className="max-w-44 truncate text-sm text-slate-500">{user.email}</span>
              <button onClick={logout} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><LogOut size={16} /> Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900">Log in</Link>
              <Link to="/signup" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700">Get started <ArrowUpRight size={16} /></Link>
            </>
          )}
        </div>
        <button className="rounded-lg p-2 text-slate-700 md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X /> : <Menu />}</button>
      </div>
      {open && <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
        <div className="flex flex-col gap-1">
          <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>Explore events</NavLink>
          {user ? <NavLink to="/dashboard" className={linkClass} onClick={() => setOpen(false)}>Dashboard</NavLink> : <><NavLink to="/login" className={linkClass} onClick={() => setOpen(false)}>Log in</NavLink><NavLink to="/signup" className={linkClass} onClick={() => setOpen(false)}>Sign up</NavLink></>}
          {user && <button onClick={logout} className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"><LogOut size={16} /> Logout</button>}
        </div>
      </div>}
    </header>
  );
}
