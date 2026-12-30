import { CalendarDays, Users, ArrowUpRight, CheckCircle2 } from 'lucide-react';

function formatDate(value) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export default function EventCard({ event, registered, onRegister, busy, registrationEnabled = true }) {
  const past = new Date(event.event_date).getTime() < Date.now();
  const disabled = !registrationEnabled || registered || past || busy;
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
      <div className="mb-5 flex items-start justify-between gap-3">
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-700">Hackathon</span>
        {registered && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"><CheckCircle2 size={13} /> Registered</span>}
      </div>
      <h2 className="text-xl font-extrabold leading-snug text-slate-900">{event.title}</h2>
      <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">{event.description}</p>
      <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-500">
        <div className="flex items-center gap-2"><CalendarDays size={16} className="text-blue-600" />{formatDate(event.event_date)}</div>
        <div className="flex items-center gap-2"><Users size={16} className="text-blue-600" />Maximum {event.max_team_size} members per team</div>
      </div>
      <button disabled={disabled} onClick={() => onRegister(event.id)} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">
        {!registrationEnabled ? 'Demo mode — registration unavailable' : registered ? 'Already registered' : past ? 'Registration closed' : busy ? 'Registering…' : <>Register for event <ArrowUpRight size={16} /></>}
      </button>
    </article>
  );
}
