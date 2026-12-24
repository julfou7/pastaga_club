import { env } from "cloudflare:workers";
import { serveFriends } from "../../../lib/friends.mjs";
export const dynamic = "force-dynamic";
export const POST = (request) =>
  serveFriends(request, env.DB, { contact: new URL(request.url).origin });
