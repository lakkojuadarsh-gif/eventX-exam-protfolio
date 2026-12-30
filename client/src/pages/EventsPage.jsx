import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import EventCard from '../components/EventCard';

export default function EventsPage() {
  const { session, user } = useAuth();
  const [events, setEvents] = useState([]);
  const [registeredIds, setRegisteredIds] = useState([]);
  const [demoMode, setDemoMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const eventResult = await apiRequest('/api/events');
      setEvents(eventResult.events);
      const isDemoMode = eventResult.source === 'demo';
      setDemoMode(isDemoMode);
      if (isDemoMode) {
        setRegisteredIds([]);
        setNotice({ type: 'warning', text: 'Demo mode: these sample hackathons are view-only. Configure valid Supabase credentials to enable registrations.' });
        return;
      }

      const registrationResult = session
        ? await apiRequest('/api/registrations/me', { token: session.access_token })
        : { registrations: [] };
      setRegisteredIds(registrationResult.registrations.map((item) => item.event_id));
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [session?.access_token]);

  async function register(eventId) {
    if (demoMode) return;
    if (!session) {
      window.location.href = '/login';
      return;
    }
    setBusyId(eventId);
    setNotice(null);
    try {
      await apiRequest('/api/registrations', { token: session.access_token, method: 'POST', body: { event_id: eventId } });
      setRegisteredIds((old) => [...old, eventId]);
      setNotice({ type: 'success', text: 'You are registered! Visit your dashboard to create or join a team.' });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
      if (error.status === 409) setRegisteredIds((old) => [...new Set([...old, eventId])]);
    } finally {
      setBusyId('');
    }
  }

  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full bg-blue-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 left-1/3 h-72 w-72 rounded-full bg-indigo-100/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.1fr_.9fr] md:items-center md:py-24 lg:px-8">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700"><Sparkles size={14} /> IDEAS INTO IMPACT</div>
            <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">Find your next <span className="text-blue-600">big build.</span></h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">Discover hackathons, register in seconds, and bring your team together to build something meaningful.</p>
            <a href="#events" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">Explore hackathons <ArrowRight size={17} /></a>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
            <div className="flex items-center justify-between">
              <div><p className="text-sm font-semibold text-slate-500">Your next opportunity</p><p className="mt-1 text-2xl font-extrabold text-slate-900">Starts here.</p></div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600"><CalendarCheck2 size={24} /></div>
            </div>
            <div className="mt-7 space-y-4">
              {['Discover an event that inspires you', 'Register with your EventX account', 'Create a team and start building'].map((item, i) => <div key={item} className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-extrabold text-slate-700">{i + 1}</span><span className="text-sm font-medium text-slate-600">{item}</span></div>)}
            </div>
            {!user && <p className="mt-7 border-t border-slate-100 pt-5 text-sm text-slate-500">New to EventX? <Link to="/signup" className="font-bold text-blue-600 hover:underline">Create an account</Link></p>}
          </div>
        </div>
      </section>

      <section id="events" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-bold uppercase tracking-widest text-blue-600">Explore</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Upcoming hackathons</h2><p className="mt-2 text-sm text-slate-500">Find an event, register, and get your team ready.</p></div>
          {user && <Link to="/dashboard" className="text-sm font-bold text-blue-700 hover:underline">View my dashboard <ArrowRight size={14} className="inline" /></Link>}
        </div>
        {notice && <div role="status" className={`mb-6 rounded-xl border px-4 py-3 text-sm font-medium ${notice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : notice.type === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{notice.text}</div>}
        {loading ? <div className="py-16 text-center text-sm text-slate-500">Loading events…</div> : events.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{events.map((event) => <EventCard key={event.id} event={event} registered={registeredIds.includes(event.id)} onRegister={register} busy={busyId === event.id} registrationEnabled={!demoMode} />)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-500">No events are available right now.</div>}
      </section>
    </>
  );
}
