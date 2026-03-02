
import { createClient } from "@supabase/supabase-js";

// Use environment variables for Supabase configuration
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://upabukcncgxkavpehbxe.supabase.co";
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVwYWJ1a2NuY2d4a2F2cGVoYnhlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5ODU0MjMsImV4cCI6MjA4NTU2MTQyM30.cGtiRzqP4BR_jnhRWDMARctifWRlK_my33LNG1NeSVM";

if (!supabaseUrl || !supabaseKey || supabaseKey.startsWith('sb_')) {
  console.error("ATTENTION : Votre clé Supabase semble incorrecte. Une clé valide commence généralement par 'eyJ'.");
}

export const supabase = createClient(supabaseUrl, supabaseKey);
