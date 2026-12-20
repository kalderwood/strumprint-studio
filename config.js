/* Strumprint Studio · connection settings
   Accounts, saved personas and playing together use a free Supabase project. Without these two values
   everything else still works, and players' data stays in their own browser.
   Set-up guide: docs/supabase-setup.md
   - supabaseUrl:     Project Settings -> API -> Project URL (looks like https://abcdefgh.supabase.co)
   - supabaseAnonKey: Project Settings -> API -> the "anon" / "publishable" key. This key is meant to be public:
                      the Row Level Security rules in supabase/schema.sql are what keep each player's data private.
                      Never put the "service_role" / secret key here. */
window.SP_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};
