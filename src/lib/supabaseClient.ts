import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Fallback to provided credentials only if env vars are missing
const fallbackUrl = 'https://tdosijmozusnkzqgvgur.supabase.co';
const fallbackKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkb3Npam1venVzbmt6cWd2Z3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIzMjM5MDYsImV4cCI6MjA3Nzg5OTkwNn0.TTsQoyLYy56wdsq4YaH5vdG9DwimparqzMzA6Lb08Wc';

export const supabase = createClient(
  SUPABASE_URL ?? fallbackUrl,
  SUPABASE_ANON_KEY ?? fallbackKey
);


