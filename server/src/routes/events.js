import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { demoEvents } from '../data/demoEvents.js';

const router = Router();

router.get('/', async (req, res, next) => {
  if (process.env.EVENTS_MODE === 'demo' || process.argv.includes('--demo')) {
    return res.json({ events: demoEvents, source: 'demo' });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('events')
      .select('id,title,description,event_date,max_team_size,created_at')
      .order('event_date', { ascending: true });

    if (error) throw error;
    res.json({ events: data || [], source: 'supabase' });
  } catch (error) {
    next(error);
  }
});

export default router;
