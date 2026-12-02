# Private blog — React + CSS + Supabase

1. Extract the ZIP into its own folder. Open that folder (the one containing package.json) in VS Code.
2. Install a supported Node.js LTS version (Node 22.12+ or newer recommended).
3. In the VS Code PowerShell terminal: `npm install`.
4. In Supabase Authentication, create/confirm your one email/password user and disable new signups and anonymous sign-ins. Copy its UID. If you already ran the one-owner SQL from the chat, keep the database. Otherwise open supabase/setup.sql, copy it to SQL Editor, replace both YOUR_USER_UID placeholders, and run it. This script preserves existing posts but replaces all policies on the dedicated posts table.
5. In the project root copy .env.example to .env.local (PowerShell: `Copy-Item .env.example .env.local`). Fill all three values with the project URL, sb_publishable_ key, and your UID. Do NOT put a secret key or password into this file. VITE_ values are public in the built app.
6. Run `npm run dev`, open the URL printed by Vite. Click blog, sign in, publish a non-sensitive test post, edit, delete, log out, and verify you cannot read while logged out. Reload and ensure you need to sign in again. Verify the SQL policies before adding private content.
7. To change the homepage name, edit SITE_NAME near the top of src/App.jsx. To change colors/fonts, edit src/index.css. Login, list, editor and reader each have their own components in src/components.
8. Build locally using `npm run build`. To deploy, upload the source to a new GitHub repository (private is fine), excluding .env.local, node_modules, dist, and any old unencrypted articles. Import the repository in Vercel, select Vite, and add all three VITE_ variables in Environment Variables. Deploy. Check the published site in a private browser window.
9. Publishing posts from the website writes to Supabase, not GitHub. Only code changes require redeployment. Never publish old unencrypted HTML or private images. The current editor supports plain text, not image uploads or rich text. Sign out when finished. Refreshing clears the in-memory login; moving between home/blog within the same tab does not.

Public frontend code contains no private articles. The security boundary is Supabase Row Level Security, not the login UI. This is not end-to-end encryption, and someone with dashboard/database administrator access can read the data. Back up important writing separately.
