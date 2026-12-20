# Switching on accounts and playing together (Supabase)

Strumprint Studio works without any of this: every player's settings, taught notes, chords and patches are saved in their own browser. Accounts add three things:

- **Your persona follows you.** Preferences, taught notes, corrections, chords, patches and loop settings are saved to your account and come back on any computer.
- **The shared library.** Players who say yes share their corrections, chord shapes and finger positions. That public-domain library is what lets Strumprint get better for everyone.
- **Playing together.** Loop-synced jams (the default), save-and-send songs, and live jams.

It runs on [Supabase](https://supabase.com), an open-source backend with a free plan. The JavaScript library it uses, `supabase-js`, is MIT licensed.

## Set-up (about 15 minutes, once)

1. **Make a project.** Sign up at supabase.com, click **New project**, give it a name (for example `strumprint`) and a database password, and pick the region closest to most of your players.
2. **Create the tables.** Open **SQL Editor → New query**, paste everything from `supabase/schema.sql`, and click **Run**. This creates:
   - the players' profiles
   - the shared training library
   - songs, members and loops
   - a private storage bucket for loop audio
   - the access rules that keep each player's data private
3. **Allow your site's address for sign-in links.** Open **Authentication → URL Configuration**:
   - set **Site URL** to where Strumprint lives, for example `https://YOURNAME.github.io/strumprint-studio/`
   - under **Redirect URLs**, add that same address followed by `**`, and also `http://localhost:8000/**` for testing on your computer
4. **Email sign-in.** Email sign-in links are on by default under **Authentication → Providers → Email**. The free plan sends only a few emails per hour from Supabase's own address, which is fine for a small group. For more, connect your own email service under **Authentication → Emails → SMTP Settings**.
5. **Connect the site.** Open **Project Settings → API**, copy the **Project URL** and the **anon / publishable key**, and paste them into `config.js`. The anon key is designed to be public; the access rules from step 2 protect the data. Never paste the `service_role` (secret) key anywhere in the site.
6. Commit and push. The **Sign in** link appears at the top right of every page.

## When the free project pauses, and what "restore" does

On the free plan, Supabase pauses a project after about a week with too little activity, to save its servers. Here is what that means for Strumprint:

- **Nothing is deleted.** The database, accounts, songs and loop audio stay on Supabase's disks, frozen. Supabase emails you about a week before it pauses the project, and again when it does.
- **Players can keep playing.** The studio, looper and pedals keep working, and everything still saves in each player's browser. The Sign in panel says the accounts server is asleep. Sign-in, syncing, songs and jams wait until you restore it.
- **To restore it:** open the Supabase dashboard, click the paused project, then **Resume / Restore project**, and confirm. It takes a few minutes. Everything comes back exactly as it was, with the same data and settings, and the site reconnects by itself. Players don't need to do anything.
- **How long you have.** Supabase's current docs give a restore window of up to a year; it used to be 90 days, so check the notice on your dashboard. After that window you can't resume the project, but you can still download its backup and load it into a new project.
- **The free plan keeps no backups of its own.** The shared library is copied to GitHub every month (next section). Once in a while, use **Database → Backups**, or download your data from the SQL Editor, so you have a copy. Players can also click **Download my data** in their account panel at any time.
- **To stop it pausing:** normal use keeps it awake, and any sign-in or sync counts as activity. Paid plans never pause.

## Monthly copy of the library to GitHub

The shared training library is the one thing worth keeping safe beyond Supabase. The workflow `.github/workflows/library-backup.yml` copies it into `training/library/` in this repo on the 1st of every month, so it survives even if the free project is paused too long or lost.

- **Switch it on (once).** GitHub only runs workflows from the hidden `.github/workflows/` folder, so move the ready-made file there. In Terminal:
  `cd ~/Documents/GitHub/strumprint-studio && mkdir -p .github/workflows && mv tools/library-backup.yml .github/workflows/`
  Then commit and push in GitHub Desktop. (Or, on github.com: **Add file → Create new file**, name it `.github/workflows/library-backup.yml`, paste the file's contents, commit, then **Fetch origin** in GitHub Desktop.)
- **Keys:** once `config.js` has your project's address and public key, the workflow reads them from there. If you'd rather keep them out of the workflow, add repository secrets named `SUPABASE_URL` and `SUPABASE_ANON_KEY` (Settings → Secrets and variables → Actions); those win.
- **Check it works:** on GitHub, open **Actions → Back up the training library → Run workflow**. A commit called "Training library backup …" appears if there's anything to copy.
- **It reads only the public library** (the `library_samples` view: no account ids, no emails), so it never needs the secret service key.
- **If Supabase is asleep** the run fails with a message saying so. Restore the project, then run it again by hand.
- **GitHub pauses scheduled workflows** in a repository with no activity for 60 days. If that happens, GitHub emails you; click **Enable workflow** on the Actions tab.
- **Deleted samples** leave the next copy, but earlier copies stay in the repo's history.
- **This is the library only.** Players' personas (settings, chords, patches) and songs stay in Supabase; for a full copy, also download a backup from **Database → Backups** now and then.

## What is stored, and where

| What | Where | Who can see it |
|---|---|---|
| Your persona (settings, taught notes, corrections, chords, patches) | `profiles.data` | Only you |
| Shared training data (only if you said yes) | `training_samples`, and without your account id in `library_samples` | Public, CC0, for everyone to build on |
| Songs you save or are invited to | `songs`, `song_members`, `song_loops`, storage bucket `loops` | You and the people you send the link to |
| Live and loop-synced jams | Sent through Supabase Realtime while you play, never stored | The people in the room |
| Camera video | **Never leaves your computer.** The studio only uses fingertip positions in the moment | Nobody |

Players can download their data, stop sharing, delete their shared training data, or delete their whole account from the **Sign in** panel.

## Limits on the free plan

Supabase's free plan includes 500 MB of database storage, 1 GB of file storage, 5 GB of bandwidth a month and up to 50,000 monthly active users. Realtime messages are capped at 256 KB each, and loop-synced jams split longer intervals into pieces under that. Check supabase.com/pricing for the current numbers.
