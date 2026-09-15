import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://vzabudsohfbwdimbmyqa.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ6YWJ1ZHNvaGZid2RpbWJteXFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk0MjY1NzksImV4cCI6MjEwNTAwMjU3OX0.5ZsXWq_1JS0mC7r_Ke_RnA120TVV5eDH4KbdbT9AeI8';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
