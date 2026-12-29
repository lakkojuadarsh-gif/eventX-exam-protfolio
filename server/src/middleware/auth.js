import { supabaseAdmin } from '../config/supabase.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return res.status(401).json({ error: 'Authentication required. Provide a Bearer access token.' });
    }

    const { data, error } = await supabaseAdmin.auth.getUser(match[1]);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid or expired access token.' });
    }

    req.user = {
      id: data.user.id,
      email: data.user.email,
      full_name: data.user.user_metadata?.full_name || ''
    };
    next();
  } catch (error) {
    next(error);
  }
}
