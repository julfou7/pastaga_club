import { env } from "cloudflare:workers";
import { serve } from "../../../lib/service.mjs";
export const dynamic = "force-dynamic";
export async function POST(request) {
  return serve(request, env.DB);
}
