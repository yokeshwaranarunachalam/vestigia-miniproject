// @ts-nocheck
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.116.0';
import { corsHeaders } from '../_shared/cors.ts';

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing authorization header' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return jsonResponse({ error: 'Unauthorized user' }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) {
      return jsonResponse({ error: 'Message is required' }, 400);
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      return jsonResponse({ error: 'GEMINI_API_KEY is not configured on the server' }, 500);
    }

    // Query signed-in student's real records under PostgreSQL RLS
    const [profileRes, semestersRes, certificatesRes, projectsRes, hackathonsRes] =
      await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, department, college, joining_year, graduating_year')
          .eq('id', user.id)
          .maybeSingle(),
        supabase
          .from('semesters')
          .select('semester, gpa, cgpa')
          .order('semester', { ascending: true }),
        supabase
          .from('certificates')
          .select('title, provider, issued_on')
          .order('issued_on', { ascending: false, nullsFirst: false }),
        supabase
          .from('projects')
          .select('title, tech_stack')
          .order('created_at', { ascending: false }),
        supabase
          .from('hackathons')
          .select('event_name, project_name, prize')
          .order('event_date', { ascending: false, nullsFirst: false }),
      ]);

    const studentContext = {
      profile: profileRes.data || null,
      semesters: semestersRes.data || [],
      certificates: certificatesRes.data || [],
      projects: projectsRes.data || [],
      hackathons: hackathonsRes.data || [],
    };

    const systemInstruction = [
      'You are the Vestigia AI Assistant for a student academic portfolio.',
      'Answer concisely, helpfully, and accurately using ONLY the provided student records below.',
      'If a requested detail is missing or empty in the records, state that clearly without inventing numbers or items.',
      `Student Records (JSON): ${JSON.stringify(studentContext)}`,
    ].join('\n');

    const geminiRes = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: message }],
            },
          ],
        }),
      }
    );

    const geminiData = await geminiRes.json().catch(() => ({}));
    if (!geminiRes.ok) {
      const apiErr = geminiData?.error?.message || `Gemini API error (${geminiRes.status})`;
      return jsonResponse({ error: apiErr }, 500);
    }

    const reply =
      geminiData?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || '')
        .join('')
        .trim() || 'I could not generate a response from your portfolio records.';

    return jsonResponse({ reply }, 200);
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: errMsg }, 500);
  }
});
