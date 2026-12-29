import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('events')
      .select('id,title,description,event_date,max_team_size,created_at')
      .order('event_date', { ascending: true });

    if (error) throw error;
    res.json({ events: data || [] });
  } catch (error) {
    next(error);
  }
});

export default router;
