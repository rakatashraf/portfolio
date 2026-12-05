// supabase/functions/contact/index.ts — Contact form delivery (Slice 2).
// Deno Edge Function. Deploy with:  supabase functions deploy contact --no-verify-jwt
// --no-verify-jwt is intentional: anyone may SUBMIT the form (that's the
// point of a contact form). The function itself validates the input and
// inserts with the SERVICE-ROLE key, which lives ONLY in the Supabase
// Dashboard (Edge Function secrets) — never in this repo, never in the
// browser. It never returns message contents to the caller.
// Required secret:  supabase secrets set SUPABASE_SERVICE_ROLE_KEY=...
//   (the Dashboard also injects SUPABASE_URL automatically.)
// Rate limiting: none durable inside a stateless function — abuse is
// contained by validation (short fields, one message per call) and by
// the admin deleting spam in Studio. If spam becomes a problem, add a
// CAPTCHA or an hourly per-IP count in this function later.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "https://rakatashraf.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  let data: { name?: unknown; email?: unknown; message?: unknown; website?: unknown };
  try {
    const body = await req.text();
    if (body.length > 12000) return json(413, { error: "Request too large" });
    data = JSON.parse(body);
    if (!data || typeof data !== "object") return json(400, { error: "Invalid payload" });
  } catch {
    return json(400, { error: "Invalid JSON" });
  }

  if (typeof data.website === "string" && data.website.trim()) return json(400, { error: "Invalid submission" });
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const message = typeof data.message === "string" ? data.message.trim() : "";

  if (!name || name.length > 100) return json(400, { error: "Name is required (max 100 characters)" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return json(400, { error: "A valid email address is required" });
  }
  if (!message || message.length > 2000) {
    return json(400, { error: "Message is required (max 2000 characters)" });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    console.error("contact: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set");
    return json(500, { error: "Contact service is not configured yet" });
  }

  const res = await fetch(`${url}/rest/v1/rpc/submit_portfolio_contact`, {
    method: "POST",
    headers: {
      "apikey": serviceKey,
      "Authorization": `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      "Prefer": "return=representation",
    },
    body: JSON.stringify({ p_name: name, p_email: email, p_message: message }),
  });

  if (!res.ok) {
    console.error("contact: insert failed", res.status, await res.text());
    return json(500, { error: "Could not save your message — please email instead" });
  }
  const accepted = await res.json().catch(() => false);
  if (accepted !== true) return json(429, { error: "Too many messages. Please try later or email directly." });
  return json(200, { ok: true });
});
