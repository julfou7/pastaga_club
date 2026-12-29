import { env } from "cloudflare:workers";
import { serveBreakdown } from "../../../lib/breakdowns.mjs";
export const dynamic = "force-dynamic";
export const POST = (request) => serveBreakdown(request, env.DB);
