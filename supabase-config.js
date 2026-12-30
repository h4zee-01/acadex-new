/* ===== supabase-config.js: connects the website to Supabase ===== */
const SUPABASE_URL = 'https://adhgyqfzppprxpxyqjyl.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFkaGd5cWZ6cHBwcnhweHlxanlsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2MTEwODcsImV4cCI6MjExNDE4NzA4N30.yIQ3OQO8KkkjTu7s6V32b1ooaQDEanlUxqYK3KBhs0k';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);