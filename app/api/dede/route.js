import { env } from "cloudflare:workers";
import { serveAudit } from "../../../lib/audit.mjs";
export const dynamic = "force-dynamic";
export const POST = (request) => serveAudit(request, env.DB);
