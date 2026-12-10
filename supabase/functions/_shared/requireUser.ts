import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

/**
 * The signed-in user behind a request, or null.
 *
 * The gateway's JWT check alone is not enough: the public anon key is itself a
 * valid JWT and ships in the app bundle, so anyone could call a paid function
 * with it. Only a real user session passes here.
 */
export async function requireUser(req: Request): Promise<{ id: string } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const { data, error } = await userClient(authHeader).auth.getUser();
  if (error || !data?.user) return null;
  return { id: data.user.id };
}

/**
 * For the paid functions: the signed-in user, and one call counted against
 * their daily cap (claim_api_call, see
 * supabase/migrations/20261210120000_security_hardening.sql).
 * 'unauthorized' → answer 401, 'quota' → answer 429.
 */
export async function requireUserWithQuota(
  req: Request,
  fn: "recognize-digit" | "synthesize-speech",
): Promise<{ id: string } | "unauthorized" | "quota"> {
  const user = await requireUser(req);
  if (!user) return "unauthorized";

  const { data, error } = await userClient(req.headers.get("Authorization")!)
    .rpc("claim_api_call", { p_fn: fn });
  if (error) throw error;
  return data === true ? user : "quota";
}

function userClient(authHeader: string) {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
}

/** Upstream API calls give up after this, so a hung provider can't keep a function running. */
export const UPSTREAM_TIMEOUT_MS = 10_000;
