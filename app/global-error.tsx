"use client";
import { useEffect } from "react";
import { rescueScript } from "../lib/rescue.mjs";

type Rescue = (error: unknown) => boolean;
// The game broke down: lib/rescue.mjs reloads it or shows the way back, over this empty page.
export default function GlobalError({ error }: { error: Error }) {
  useEffect(() => {
    (window as unknown as { pastagaRescue?: Rescue }).pastagaRescue?.(error);
  }, [error]);
  return (
    <html lang="fr">
      <body>
        {/* For a page that the server itself could not make: the layout is then absent. */}
        <script dangerouslySetInnerHTML={{ __html: `window.pastagaRescue||${rescueScript(__GAME_VERSION__)}` }} />
      </body>
    </html>
  );
}
