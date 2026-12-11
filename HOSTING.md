# BEC course finder

The application code is MIT licensed. BEC branding and university materials retain their respective rights.

The production Worker uses the Cloudflare Workers Free plan and a D1 database. Set up an Access application for the `/admin/*` path with a policy allowing only the administrator email. Configure an email one-time PIN provider and set `COURSE_ADMIN_EMAIL` accordingly.

The D1 database must contain this table before deployment:

```sql
CREATE TABLE IF NOT EXISTS catalogue_records (key TEXT PRIMARY KEY, content TEXT NOT NULL, revision INTEGER NOT NULL);
```

Run `python3 scripts/build.py --cloudflare` and deploy using `npx wrangler deploy`. Configure a D1 binding named DB in wrangler.jsonc. Additions from the administrator dashboard are stored in D1. The included catalogue is packaged in the application. The Workers Free and D1 Free plans apply hard limits; requests or database operations can fail until quotas reset. Verify the Cloudflare account remains on free plans and check Cloudflare's current limits.

For the older ChatGPT Sites build, run `python3 scripts/build.py` and provide its configured R2 binding. Data in different hosting environments does not automatically synchronize.
