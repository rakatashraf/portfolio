# Portfolio Studio and publishing

The site is static and works without Supabase. For source-controlled edits, edit app/src/content.ts and app/src/editorial.ts through authenticated GitHub access and rebuild. Never put private drafts or credentials in this public repository.

## Optional secure Studio backend

1. In your own Supabase project, create/confirm your sole owner Auth account and disable public sign-ups. Run supabase/portfolio-studio.sql in SQL Editor. If using legacy tables, apply the existing schema and RLS first; run portfolio-studio.sql last. Do not re-enable anonymous contact inserts.
2. Copy the owner's **Auth user UUID** from Authentication → Users. Explicitly insert it into public.portfolio_editors using the commented SQL at the end of portfolio-studio.sql. Do not authorize other UUIDs.
3. Set only the public project URL and anon/publishable key in app/src/backend.ts. Never include the database password, service-role key or secret key. Rebuild.
4. Open /portfolio/studio/. Sign in with your owner credentials. Drafts stay private in portfolio_drafts. Publish writes an explicitly public override. The editor supports profile, existing projects, existing experience, pillars, goals, approved articles and credential document URLs. Static records remain when overrides are removed. New public content is fetched on page load; invalid or unavailable remote data falls back to static content.
5. Deploy supabase/functions/contact with --no-verify-jwt after the rate-limited SQL function exists. Test with a harmless sample message, verify the Studio inbox, then set contactEnabled to true in backend.ts and rebuild. The function uses its server-side service-role key, rejects a honeypot, and atomically limits submissions per email and globally. For higher abuse resistance add a managed CAPTCHA before promoting the form. Do not re-enable direct public table INSERT. Until enabled, email draft mode works normally.
6. Verify anonymous access cannot read drafts, editor UUIDs or inbox, cannot write public entries, and cannot invoke the contact RPC; verify an authenticated non-editor cannot write. Check legitimate owner editing and sign-out. No real Supabase project was provisioned or tested in this session.

## Assets and articles

Only publish original approved articles or credential document URLs. The static build includes route-specific metadata for current pages; new remote article routes work through the SPA fallback (add static entries when rebuilding for full HTTP-200 metadata). The public project case studies display two inspected original repository images plus source links. Hallmate has no repository screenshots; its illustration is labelled conceptual. Keep private drafts outside GitHub. The original 2D game archive remains untouched.
