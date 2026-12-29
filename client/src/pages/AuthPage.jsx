import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound, Zap } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  if (user) return <Navigate to="/dashboard" replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() }, emailRedirectTo: window.location.origin }
        });
        if (error) throw error;
        if (!data.session) {
          setMessage({ type: 'success', text: 'Account created. Check your email to confirm your address, then log in.' });
        } else {
          navigate('/dashboard', { replace: true });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-64px)] max-w-7xl items-center justify-center px-4 py-12 sm:px-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-slate-950 p-10 text-white md:flex">
          <div className="flex items-center gap-2 text-xl font-extrabold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-500"><Zap size={19} fill="currentColor" /></span>EventX</div>
          <div><p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-300">Build together</p><h1 className="mt-4 text-4xl font-extrabold leading-tight">Great ideas need great teams.</h1><p className="mt-4 text-sm leading-6 text-slate-300">Your next hackathon experience starts with one account.</p></div>
          <p className="text-xs text-slate-500">Discover. Register. Collaborate.</p>
        </div>
        <div className="p-7 sm:p-10">
          <div className="mb-8 md:hidden"><span className="inline-flex items-center gap-2 text-lg font-extrabold"><Zap className="text-blue-600" /> EventX</span></div>
          <p className="text-sm font-bold uppercase tracking-widest text-blue-600">{isSignup ? 'Join the community' : 'Welcome back'}</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{isSignup ? 'Create your account' : 'Log in to EventX'}</h2>
          <p className="mt-2 text-sm text-slate-500">{isSignup ? 'Register to explore hackathons and create teams.' : 'Continue where your next big idea begins.'}</p>
          {message && <div role="alert" className={`mt-5 rounded-xl border px-3 py-3 text-sm ${message.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{message.text}</div>}
          <form onSubmit={submit} className="mt-7 space-y-4">
            {isSignup && <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Full name</span><span className="relative block"><UserRound className="absolute left-3 top-3.5 text-slate-400" size={17} /><input required minLength={2} value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50" placeholder="Your name" /></span></label>}
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Email address</span><span className="relative block"><Mail className="absolute left-3 top-3.5 text-slate-400" size={17} /><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50" placeholder="you@example.com" /></span></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Password</span><span className="relative block"><LockKeyhole className="absolute left-3 top-3.5 text-slate-400" size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete={isSignup ? 'new-password' : 'current-password'} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-11 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50" placeholder="At least 6 characters" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-slate-400" aria-label="Toggle password visibility">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
            <button disabled={busy} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/15 hover:bg-blue-700 disabled:opacity-60">{busy ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'} {!busy && <ArrowRight size={17} />}</button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">{isSignup ? 'Already have an account?' : "Don't have an account?"} <Link className="font-bold text-blue-600 hover:underline" to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Sign up'}</Link></p>
        </div>
      </div>
    </main>
  );
}
