import { createClient } from '@supabase/supabase-js';

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');

  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({
      error: 'METHOD_NOT_ALLOWED'
    });
  }

  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    return response.status(500).json({
      error: 'SERVER_CONFIGURATION_ERROR'
    });
  }

  try {
    const supabase = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });

    const { data, error } = await supabase
      .from('notes')
      .select('title, content')
      .order('id', { ascending: true });

    if (error) {
      return response.status(500).json({
        error: 'DATABASE_READ_ERROR'
      });
    }

    return response.status(200).json({
      sampleMarker: 'SAMPLE_NOTE_1',
      notes: data
    });
  } catch {
    return response.status(500).json({
      error: 'INTERNAL_SERVER_ERROR'
    });
  }
}
