// © 2026 AO17 командасы. All Rights Reserved.
// AO17 «Бота 2»: Supabase Edge Function «bota-ai». Орнату: docs/BOTA-2.md. Кілт қосылмаса, функция 503 no_key береді.
// Орта айнымалылары (Supabase өзі береді): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
// Әкімші өзі қосады (Supabase > Edge Functions > Secrets): ANTHROPIC_API_KEY; міндетті емес: BOTA_MODEL, BOTA_DAILY_LIMIT, AO_ALLOWED_ORIGINS.
import Anthropic from "npm:@anthropic-ai/sdk@^1.25.0";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { handle } from "./handler.ts";

const KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const MODEL = Deno.env.get("BOTA_MODEL") || "claude-opus-5-6";
const LIMIT = Math.max(1, Math.min(200, parseInt(Deno.env.get("BOTA_DAILY_LIMIT") ?? "20", 10) || 20));
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const claude = KEY ? new Anthropic({ apiKey: KEY }) : null;

Deno.serve((req) =>
  handle(req, {
    allowedOrigins: (Deno.env.get("AO_ALLOWED_ORIGINS") ?? "https://mustafa7677.github.io").split(",").map((s) => s.trim()),
    hasKey: !!claude,
    model: MODEL,
    async userOf(jwt) {
      const { data, error } = await admin.auth.getUser(jwt);
      return error || !data.user ? null : data.user.id;
    },
    async take(userId) {
      const { data, error } = await admin.rpc("ao_bota_ai_take", { p_user: userId, p_limit: LIMIT });
      return !error && data === true;
    },
    async ask(system, messages) {
      const r = await claude!.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        output_config: { effort: "medium" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",   // қауіпсіздік сүзгісі бас тартса, API сұрақты өзі басқа модельге береді
        system,
        messages,
      });
      const text = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      return { text, refused: r.stop_reason === "refusal" };
    },
  })
);
