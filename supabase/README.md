# Supabase setup for TEX 3D

1. Create a Supabase project.
2. Open SQL Editor and run `migrations/202612040001_tex_multiplayer.sql`.
3. In Project Settings → API, copy the Project URL and the **publishable/anon public key**. Never use the `service_role` secret in the browser or GitHub Pages.
4. In the GitHub repository, open Settings → Secrets and variables → Actions → New repository secret. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with those two public project values.
5. Push/merge the multiplayer changes to `main` so the Pages workflow can build with the secrets.

The room RPC functions enforce a maximum of three players and use unique six-digit room codes. Realtime Presence and Broadcast carry online player presence and live character movement. This starter does not yet synchronize arbitrary scene edits or provide account-based identity.
