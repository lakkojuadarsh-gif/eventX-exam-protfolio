import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

async function getTeam(teamId) {
  const { data, error } = await supabaseAdmin
    .from('teams')
    .select('id,event_id,name,leader_id,created_at,event:events(id,title,max_team_size)')
    .eq('id', teamId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function getMembers(teamIds) {
  if (!teamIds.length) return [];
  const { data, error } = await supabaseAdmin
    .from('team_members')
    .select('id,team_id,user_id,joined_at,profile:users(id,email,full_name)')
    .in('team_id', teamIds)
    .order('joined_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { event_id, name } = req.body || {};
    if (typeof event_id !== 'string' || !event_id.trim()) {
      return res.status(400).json({ error: 'A valid event_id is required.' });
    }
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
      return res.status(400).json({ error: 'Team name must contain 2 to 60 characters.' });
    }

    const { data: registration, error: regError } = await supabaseAdmin
      .from('registrations').select('id')
      .eq('event_id', event_id).eq('user_id', req.user.id).maybeSingle();
    if (regError) throw regError;
    if (!registration) return res.status(403).json({ error: 'Register for this event before creating a team.' });

    const { data: existingMembership, error: memberLookupError } = await supabaseAdmin
      .from('team_members')
      .select('id,team:teams!inner(event_id)')
      .eq('user_id', req.user.id)
      .eq('team.event_id', event_id)
      .maybeSingle();
    if (memberLookupError) throw memberLookupError;
    if (existingMembership) return res.status(409).json({ error: 'You already belong to a team for this event.' });

    const { data: event, error: eventError } = await supabaseAdmin
      .from('events').select('max_team_size').eq('id', event_id).maybeSingle();
    if (eventError) throw eventError;
    if (!event) return res.status(404).json({ error: 'Event not found.' });

    const { data: team, error: createError } = await supabaseAdmin
      .from('teams')
      .insert({ event_id, name: name.trim(), leader_id: req.user.id })
      .select('id,event_id,name,leader_id,created_at')
      .single();
    if (createError) throw createError;

    const { error: addLeaderError } = await supabaseAdmin
      .from('team_members').insert({ team_id: team.id, user_id: req.user.id });
    if (addLeaderError) {
      await supabaseAdmin.from('teams').delete().eq('id', team.id);
      throw addLeaderError;
    }

    res.status(201).json({ message: 'Team created.', team: { ...team, event, members: [] } });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const { data: memberships, error: membershipError } = await supabaseAdmin
      .from('team_members').select('team_id').eq('user_id', req.user.id);
    if (membershipError) throw membershipError;

    const ids = [...new Set((memberships || []).map((item) => item.team_id))];
    const { data: ledTeams, error: ledError } = await supabaseAdmin
      .from('teams')
      .select('id,event_id,name,leader_id,created_at,event:events(id,title,max_team_size)')
      .eq('leader_id', req.user.id);
    if (ledError) throw ledError;

    const allIds = [...new Set([...ids, ...(ledTeams || []).map((team) => team.id)])];
    if (!allIds.length) return res.json({ teams: [] });

    const { data: teams, error: teamsError } = await supabaseAdmin
      .from('teams')
      .select('id,event_id,name,leader_id,created_at,event:events(id,title,max_team_size)')
      .in('id', allIds)
      .order('created_at', { ascending: false });
    if (teamsError) throw teamsError;

    const members = await getMembers(allIds);
    const result = (teams || []).map((team) => ({
      ...team,
      members: members.filter((member) => member.team_id === team.id)
    }));
    res.json({ teams: result });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const { name } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
      return res.status(400).json({ error: 'Team name must contain 2 to 60 characters.' });
    }
    const team = await getTeam(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found.' });
    if (team.leader_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the team leader can modify this team.' });
    }

    const { data, error } = await supabaseAdmin
      .from('teams').update({ name: name.trim() })
      .eq('id', team.id).eq('leader_id', req.user.id)
      .select('id,event_id,name,leader_id,created_at')
      .single();
    if (error) throw error;
    res.json({ message: 'Team updated.', team: data });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const team = await getTeam(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found.' });
    if (team.leader_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the team leader can delete this team.' });
    }

    const { error } = await supabaseAdmin
      .from('teams').delete().eq('id', team.id).eq('leader_id', req.user.id);
    if (error) throw error;
    res.json({ message: 'Team deleted.' });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/members', requireAuth, async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ error: 'Enter a valid participant email.' });
    }
    const team = await getTeam(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found.' });
    if (team.leader_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the team leader can manage members.' });
    }

    const { data: event } = await supabaseAdmin
      .from('events').select('max_team_size').eq('id', team.event_id).single();
    const { data: currentMembers, error: countError } = await supabaseAdmin
      .from('team_members').select('id').eq('team_id', team.id);
    if (countError) throw countError;
    if ((currentMembers || []).length >= event.max_team_size) {
      return res.status(409).json({ error: `This team has reached its maximum size of ${event.max_team_size}.` });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('users').select('id,email,full_name')
      .ilike('email', email.trim()).maybeSingle();
    if (profileError) throw profileError;
    if (!profile) return res.status(404).json({ error: 'No EventX account was found for that email.' });

    const { data: registration, error: registrationError } = await supabaseAdmin
      .from('registrations').select('id')
      .eq('event_id', team.event_id).eq('user_id', profile.id).maybeSingle();
    if (registrationError) throw registrationError;
    if (!registration) return res.status(400).json({ error: 'That participant must register for this event first.' });

    const { data: alreadyOnTeam, error: membershipError } = await supabaseAdmin
      .from('team_members').select('id,team:teams!inner(event_id)')
      .eq('user_id', profile.id).eq('team.event_id', team.event_id).maybeSingle();
    if (membershipError) throw membershipError;
    if (alreadyOnTeam) return res.status(409).json({ error: 'That participant already belongs to a team for this event.' });

    const { data, error } = await supabaseAdmin
      .from('team_members').insert({ team_id: team.id, user_id: profile.id })
      .select('id,team_id,user_id,joined_at')
      .single();
    if (error?.code === '23505') return res.status(409).json({ error: 'That participant is already on this team.' });
    if (error) throw error;
    res.status(201).json({ message: 'Team member added.', member: { ...data, profile } });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id/members/:userId', requireAuth, async (req, res, next) => {
  try {
    const team = await getTeam(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found.' });
    if (team.leader_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the team leader can manage members.' });
    }
    if (req.params.userId === team.leader_id) {
      return res.status(400).json({ error: 'The team leader cannot remove themselves. Delete the team instead.' });
    }
    const { data, error } = await supabaseAdmin
      .from('team_members').delete()
      .eq('team_id', team.id).eq('user_id', req.params.userId)
      .select('id');
    if (error) throw error;
    if (!data?.length) return res.status(404).json({ error: 'Team member not found.' });
    res.json({ message: 'Team member removed.' });
  } catch (error) {
    next(error);
  }
});

export default router;
