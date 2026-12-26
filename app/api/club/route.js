import { env } from "cloudflare:workers";
import { serve } from "../../../lib/service.mjs";
import { route } from "../../../lib/salon.mjs";
import { networkHeader, networkOf } from "../../../lib/home.mjs";
export const dynamic = "force-dynamic";
export async function POST(request) {
  const body = await request.text();
  let code;
  try {
    ({ code } = JSON.parse(body));
  } catch {}
  // The framework wraps its requests and edits its responses. What travels to and from
  // the room can be neither, hence the two copies.
  const headers = new Headers(request.headers),
    network = await networkOf(headers);
  headers.delete(networkHeader);
  if (network) headers.set(networkHeader, network);
  const plain = new Request(request.url, {
    method: "POST",
    headers,
    body,
  });
  const answer = await route(plain, env, code);
  return answer
    ? new Response(answer.body, answer)
    : serve(plain, env.DB);
}
