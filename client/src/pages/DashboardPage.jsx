import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, CirclePlus, Crown, Pencil, Plus, RefreshCw, Trash2, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

function dateLabel(value) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value));
}

export default function DashboardPage() {
  const { session, user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [teamName, setTeamName] = useState('');
  const [eventId, setEventId] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [editingName, setEditingName] = useState('');
  const [memberEmail, setMemberEmail] = useState({});
  const [busyTeam, setBusyTeam] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [regData, teamData] = await Promise.all([
        apiRequest('/api/registrations/me', { token: session.access_token }),
        apiRequest('/api/teams/me', { token: session.access_token })
      ]);
      setRegistrations(regData.registrations);
      setTeams(teamData.teams);
      setEventId((old) => old || regData.registrations[0]?.event_id || '');
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  }, [session.access_token]);

  useEffect(() => { load(); }, [load]);

  async function createTeam(e) {
    e.preventDefault();
    setCreating(true);
    setNotice(null);
    try {
      await apiRequest('/api/teams', { token: session.access_token, method: 'POST', body: { event_id: eventId, name: teamName } });
      setTeamName('');
      setNotice({ type: 'success', text: 'Your team has been created.' });
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setCreating(false);
    }
  }

  async function saveTeam(teamId) {
    setBusyTeam(teamId);
    try {
      await apiRequest(`/api/teams/${teamId}`, { token: session.access_token, method: 'PATCH', body: { name: editingName } });
      setEditingId('');
      setNotice({ type: 'success', text: 'Team name updated.' });
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusyTeam('');
    }
  }

  async function deleteTeam(team) {
    if (!window.confirm(`Delete "${team.name}" and its membership records?`)) return;
    setBusyTeam(team.id);
    try {
      await apiRequest(`/api/teams/${team.id}`, { token: session.access_token, method: 'DELETE' });
      setNotice({ type: 'success', text: 'Team deleted.' });
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusyTeam('');
    }
  }

  async function addMember(team) {
    const email = memberEmail[team.id] || '';
    setBusyTeam(team.id);
    try {
      await apiRequest(`/api/teams/${team.id}/members`, { token: session.access_token, method: 'POST', body: { email } });
      setMemberEmail((old) => ({ ...old, [team.id]: '' }));
      setNotice({ type: 'success', text: 'Participant added to your team.' });
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusyTeam('');
    }
  }

  async function removeMember(team, member) {
    if (!window.confirm(`Remove ${member.profile?.email || 'this participant'} from the team?`)) return;
    setBusyTeam(team.id);
    try {
      await apiRequest(`/api/teams/${team.id}/members/${member.user_id}`, { token: session.access_token, method: 'DELETE' });
      setNotice({ type: 'success', text: 'Participant removed.' });
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusyTeam('');
    }
  }

  const registeredEventIds = new Set(registrations.map((r) => r.event_id));
  const teamEventIds = new Set(teams.map((t) => t.event_id));
  const eligibleRegistrations = registrations.filter((r) => !teamEventIds.has(r.event_id));

  if (loading) return <div className="mx-auto grid min-h-[60vh] max-w-7xl place-items-center px-4 text-sm text-slate-500">Loading your dashboard…</div>;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-bold uppercase tracking-widest text-blue-600">Your workspace</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">Welcome, {user.user_metadata?.full_name || user.email?.split('@')[0]}</h1><p className="mt-2 text-sm text-slate-500">Manage your registrations and collaborate with your team.</p></div>
        <button onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"><RefreshCw size={15} /> Refresh</button>
      </div>
      {notice && <div role="status" className={`mb-6 rounded-xl border px-4 py-3 text-sm font-medium ${notice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{notice.text}</div>}

      <section className="mb-9 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Registrations</p><p className="mt-2 text-3xl font-extrabold text-slate-900">{registrations.length}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Teams</p><p className="mt-2 text-3xl font-extrabold text-slate-900">{teams.length}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Account</p><p className="mt-2 truncate text-base font-extrabold text-slate-900">{user.email}</p><p className="mt-1 text-xs text-emerald-600">Authenticated</p></div>
      </section>

      <section className="mb-10">
        <div className="mb-4 flex items-center gap-2"><CalendarDays className="text-blue-600" size={20} /><h2 className="text-xl font-extrabold text-slate-900">My registrations</h2></div>
        {registrations.length ? <div className="grid gap-3 md:grid-cols-2">{registrations.map((registration) => <div key={registration.id} className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"><div><h3 className="font-bold text-slate-900">{registration.event?.title}</h3><p className="mt-1 text-sm text-slate-500">{dateLabel(registration.event?.event_date)}</p></div><span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"><CheckCircle2 size={13} /> Registered</span></div>)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">You have not registered for any hackathons yet. Explore events to get started.</div>}
      </section>

      <section className="mb-10">
        <div className="mb-4 flex items-center gap-2"><Users className="text-blue-600" size={20} /><h2 className="text-xl font-extrabold text-slate-900">Team management</h2></div>
        {eligibleRegistrations.length > 0 && <form onSubmit={createTeam} className="mb-5 rounded-2xl border border-blue-100 bg-blue-50/50 p-5">
          <h3 className="font-extrabold text-slate-900">Create a team</h3><p className="mt-1 text-sm text-slate-500">You must be registered for an event before creating its team.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <select required value={eventId} onChange={(e) => setEventId(e.target.value)} className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"><option value="">Choose a registered event</option>{eligibleRegistrations.map((r) => <option key={r.event_id} value={r.event_id}>{r.event?.title}</option>)}</select>
            <input required minLength={2} maxLength={60} value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Your team name" className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500" />
            <button disabled={creating || !eventId} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"><Plus size={16} /> {creating ? 'Creating…' : 'Create team'}</button>
          </div>
        </form>}
        {teams.length ? <div className="grid gap-4 lg:grid-cols-2">{teams.map((team) => {
          const isLeader = team.leader_id === user.id;
          return <article key={team.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                {editingId === team.id ? <div className="flex gap-2"><input value={editingName} onChange={(e) => setEditingName(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" /><button disabled={busyTeam === team.id} onClick={() => saveTeam(team.id)} className="rounded-lg bg-blue-600 px-3 text-xs font-bold text-white">Save</button><button onClick={() => setEditingId('')} className="rounded-lg border px-2"><X size={15} /></button></div> : <h3 className="truncate text-lg font-extrabold text-slate-900">{team.name}</h3>}
                <p className="mt-1 text-sm text-slate-500">{team.event?.title}</p>
              </div>
              {isLeader ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700"><Crown size={13} /> Leader</span> : <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">Member</span>}
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="mb-3 flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Team members</p><p className="text-xs font-semibold text-slate-500">{team.members.length} / {team.event?.max_team_size}</p></div>
              <div className="space-y-2">{team.members.map((member) => <div key={member.id} className="flex items-center justify-between gap-2 text-sm"><div className="min-w-0"><span className="font-semibold text-slate-700">{member.profile?.full_name || member.profile?.email || 'Participant'}</span>{member.user_id === team.leader_id && <span className="ml-2 text-xs text-amber-600">Leader</span>}<p className="truncate text-xs text-slate-400">{member.profile?.email}</p></div>{isLeader && member.user_id !== team.leader_id && <button disabled={busyTeam === team.id} onClick={() => removeMember(team, member)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Remove member"><X size={15} /></button>}</div>)}</div>
              {isLeader && team.members.length < team.event?.max_team_size && <div className="mt-4 flex gap-2"><input type="email" value={memberEmail[team.id] || ''} onChange={(e) => setMemberEmail((old) => ({ ...old, [team.id]: e.target.value }))} placeholder="Participant's registered email" className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500" /><button disabled={busyTeam === team.id || !(memberEmail[team.id] || '').includes('@')} onClick={() => addMember(team)} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"><CirclePlus size={14} /> Add</button></div>}
              <p className="mt-3 text-xs text-slate-400">{isLeader ? 'Only you, as team leader, can edit this team.' : 'Only the team leader can edit or delete this team.'}</p>
            </div>
            {isLeader && <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3"><button onClick={() => { setEditingId(team.id); setEditingName(team.name); }} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"><Pencil size={14} /> Rename</button><button disabled={busyTeam === team.id} onClick={() => deleteTeam(team)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"><Trash2 size={14} /> Delete</button></div>}
          </article>;
        })}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No teams yet. Register for a hackathon and create your first team.</div>}
      </section>
    </main>
  );
}
