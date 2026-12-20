# SasaOverlay v1.1
1. Upload/replace repository files with contents of this folder and wait for GitHub Pages deployment.
2. In Supabase SQL Editor run `supabase-setup.sql` AFTER the earlier schema.
3. In the panel enter Supabase Project URL and publishable/anon key, click Connect.
4. Register/login. If email confirmation is enabled, confirm email first.
5. Create room, then click Copy OBS URL. Add that URL as OBS Browser Source, 1920x1080.
6. Only publishable/anon key belongs in browser. Never put service_role/secret keys in GitHub.
The OBS URL contains the public anon key and room UUID. Public overlay rows can be read by anyone who has the URL; do not put private data in payload.
Current version supports owner login, room creation, uploads, item placement and Realtime. Moderator invitations/role UI are the next milestone.
