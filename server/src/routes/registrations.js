import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { event_id } = req.body || {};
    if (typeof event_id !== 'string' || !event_id.trim()) {
      return res.status(400).json({ error: 'A valid event_id is required.' });
    }

    const { data: event, error: eventError } = await supabaseAdmin
      .from('events').select('id').eq('id', event_id).maybeSingle();
    if (eventError) throw eventError;
    if (!event) return res.status(404).json({ error: 'Event not found.' });

    const { data: existing, error: lookupError } = await supabaseAdmin
      .from('registrations')
      .select('id')
      .eq('user_id', req.user.id)
      .eq('event_id', event_id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (existing) {
      return res.status(409).json({ error: 'You are already registered for this event.' });
    }

    const { data, error } = await supabaseAdmin
      .from('registrations')
      .insert({ user_id: req.user.id, event_id })
      .select('id,user_id,event_id,created_at')
      .single();

    if (error?.code === '23505') {
      return res.status(409).json({ error: 'You are already registered for this event.' });
    }
    if (error) throw error;
    res.status(201).json({ message: 'Registration successful.', registration: data });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('registrations')
      .select('id,user_id,event_id,created_at,event:events(id,title,description,event_date,max_team_size)')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ registrations: data || [] });
  } catch (error) {
    next(error);
  }
});

export default router;
