// Timmy GUI: server voor de AI, de daglimiet en account verwijderen.
// Geheime instellingen (Supabase > Edge Functions > Secrets):
//   ANTHROPIC_API_KEY   jouw sleutel van console.anthropic.com
//   FREE_DAILY_BUDGET   gratis verbruik per persoon per dag in dollars (standaard 0.10)
//   OWNER_EMAILS        jouw e-mailadres(sen), met komma's ertussen: eigenaar = geen limiet, alle modellen
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "x-usage-pct",
};
// Eigen modelnamen -> echte modellen
//   Timmy Flash = quick, Timmy Core = default, Timmy Ultra = complex (alleen Super en Black)
const MODELS: Record<string, string> = {
  quick: "claude-haiku-5-5",
  default: "claude-sonnet-5-5",
  complex: "claude-opus-5-5",
};
const ULTRA_PLANS = ["super", "black", "owner"];
// Prijs per 1 miljoen tokens (input, output) in dollars = miljoensten dollar per token
const RATES: Record<string, [number, number]> = {
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-sonnet-5-5": [2, 10],
  "claude-opus-5-5": [4, 20],
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, ...extra, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const auth = req.headers.get("Authorization") ?? "";
  const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return json({ error: "not_signed_in" }, 401);
  const admin = createClient(url, service);

  let body: { action?: string; key?: string; prompt?: string; images?: { media_type: string; data: string }[]; tier?: string };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }

  if (body.action === "delete_account") {
    const { error } = await admin.auth.admin.deleteUser(user.id);
    return error ? json({ error: error.message }, 500) : json({ ok: true });
  }

  const owners = (Deno.env.get("OWNER_EMAILS") ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  const isOwner = !!user.email && !!user.email_confirmed_at && owners.includes(user.email.toLowerCase());

  if (body.action === "make_key") {
    if (!isOwner) return json({ error: "owner_only" }, 403);
    const { data, error } = await admin.rpc("make_invite_key", { note: String((body as { note?: string }).note ?? "").slice(0, 80) || null });
    return error ? json({ error: error.message }, 500) : json({ key: data });
  }

  if (body.action === "redeem") {
    const { data: ok, error } = await admin.rpc("redeem_invite", { uid: user.id, k: String(body.key ?? "").slice(0, 40) });
    if (error) return json({ error: error.message }, 500);
    return ok ? json({ ok: true, plan: "black" }) : json({ error: "bad_key" }, 400);
  }

  const { data: profile } = await admin.from("profiles").select("plan, birth_date, terms_accepted_at").eq("id", user.id).single();
  if (!profile?.birth_date || !profile?.terms_accepted_at) return json({ error: "profile_incomplete" }, 403);
  // Dagbudget per abonnement in dollars. Elke vraag kost wat hij echt kost: grotere vraag = meer verbruik.
  const budgets: Record<string, number> = {
    free: Number(Deno.env.get("FREE_DAILY_BUDGET") ?? 0.1),
    pro: 0.25,
    super: 0.6,
    black: 2,
  };
  const plan = isOwner ? "owner" : profile.plan;
  const budget = Math.round((budgets[profile.plan] ?? budgets.free) * 1_000_000);
  const today = new Date().toISOString().slice(0, 10);
  const { data: row } = await admin.from("usage").select("spent").eq("user_id", user.id).eq("day", today).maybeSingle();
  const spent = Number(row?.spent ?? 0);
  const pct = isOwner ? 0 : Math.min(100, Math.round((spent / budget) * 1000) / 10);

  if (body.action === "usage") return json({ pct, plan });

  const prompt = String(body.prompt ?? "").slice(0, 400_000);
  if (!prompt) return json({ error: "empty" }, 400);
  if (!isOwner && spent >= budget) return json({ error: "limit", pct: 100 }, 429, { "x-usage-pct": "100" });

  const content: unknown[] = [];
  for (const img of (body.images ?? []).slice(0, 6)) {
    if (/^image\/(png|jpeg|gif|webp)$/.test(img.media_type) && img.data.length < 7_000_000) {
      content.push({ type: "image", source: { type: "base64", media_type: img.media_type, data: img.data } });
    }
  }
  content.push({ type: "text", text: prompt });

  const model = (body.tier === "complex" && !ULTRA_PLANS.includes(plan)) ? MODELS.default : (MODELS[body.tier ?? "default"] ?? MODELS.default);
  const ai = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": Deno.env.get("ANTHROPIC_API_KEY") ?? "",
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 16000,
      stream: true,
      messages: [{ role: "user", content }],
    }),
  });
  if (!ai.ok || !ai.body) {
    const detail = (await ai.text()).slice(0, 300);
    return json({ error: "ai", detail }, 502);
  }

  // Stuur alleen de tekst door, stukje voor stukje.
  const reader = ai.body.getReader();
  const dec = new TextDecoder();
  const enc = new TextEncoder();
  let buf = "";
  let tin = 0, tout = 0, saved = false;
  const save = async () => {
    if (saved) return; saved = true;
    const [ri, ro] = RATES[model] ?? [2, 10];
    const cost = Math.ceil(tin * ri + tout * ro);
    if (cost > 0) await admin.rpc("add_spend", { uid: user.id, amount: cost });
  };
  const stream = new ReadableStream({
    async pull(ctrl) {
      const { value, done } = await reader.read();
      if (done) { await save(); ctrl.close(); return; }
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        try {
          const ev = JSON.parse(line.slice(5));
          if (ev.type === "message_start") tin = (ev.message?.usage?.input_tokens ?? 0) + (ev.message?.usage?.cache_creation_input_tokens ?? 0) + (ev.message?.usage?.cache_read_input_tokens ?? 0);
          if (ev.type === "message_delta" && ev.usage?.output_tokens != null) tout = ev.usage.output_tokens;
          if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") ctrl.enqueue(enc.encode(ev.delta.text));
          if (ev.type === "error") ctrl.enqueue(enc.encode(""));
        } catch { /* half regel */ }
      }
    },
    async cancel() { reader.cancel(); await save(); },
  });
  return new Response(stream, {
    headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8", "x-usage-pct": String(pct) },
  });
});
