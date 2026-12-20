# Shared training library (CC0)

This folder holds a monthly copy of Strumprint Studio's shared training library: the corrections, fret and string positions, taught notes, chord shapes and camera-confirmed finger positions that players chose to share.

- **License:** CC0 1.0. No rights reserved: anyone can use it for anything.
- **What's in it:** one sample per line in `library/<year-month>.jsonl` (by the month it was shared), with a count in `library/summary.json`. Each sample has a kind (`fix`, `position`, `taught`, `chord` or `camera`), the instrument, tuning and capo, and the note details.
- **What's never in it:** audio, video, names, emails or account ids.
- **How it gets here:** the workflow `.github/workflows/library-backup.yml` (kept in `tools/` until it's switched on) runs `tools/export-library.mjs` on the 1st of every month (or by hand from the Actions tab). It reads the public `library_samples` view from the Supabase project and rewrites these files.
- **Restoring:** if the Supabase project is ever lost, these files can be loaded back into a new project's `training_samples` table.
- **Deleted samples:** when a player deletes what they shared, it leaves the next monthly copy, but earlier copies stay in this repo's history.
