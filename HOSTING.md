# BEC course finder deployment

The software source is licensed under MIT. University source pages, course data and BEC branding have their own rights and are not granted under the software licence.

## Independent hosting

The project supports Cloudflare Workers with R2. The Cloudflare account must belong to BEC Global. Configure a Cloudflare Access self-hosted application for the Worker hostname and /admin/*, with an access policy that allows only counsellor@becgpl.com. The Worker checks the Access-authenticated identity using ctx.access. Do not add static asset bindings or route the Worker through service bindings for admin requests, as those do not propagate the Access identity context. Keep all administrative requests on the Access-protected hostname.

Create an R2 bucket named bec-course-finder, or change the bucket name in wrangler.jsonc. The catalogue additions and university registrations live in this bucket. Data in the ChatGPT Site's bucket does not automatically move to this bucket. Export or migrate the records before changing the public address.

Run python3 scripts/build.py --cloudflare, then deploy wrangler.jsonc using Cloudflare Wrangler. Configure the Access application before sharing the new URL. Test anonymous denial, authorized sign-in, adding a test university and course, and public visibility before using it. The existing ChatGPT Sites deployment uses a different identity layer; deploy it with python3 scripts/build.py without the Cloudflare flag.

Users can search without logging in. Administrators register official *.edu.au university domains and review 2027 international course details before saving. Existing compiled course rows are updated through the source catalogue. New courses added through the admin page can be edited and removed in that page. New campus classifications are shown as unclassified until added to the verified campus mapping.

Cloudflare may impose usage limits, billing requirements or charges. Deployment requires access to a Cloudflare account and its Access and R2 services.
