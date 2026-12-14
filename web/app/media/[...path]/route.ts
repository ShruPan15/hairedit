import { getFile } from "@/lib/storage";
import { one } from "@/lib/db";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Serves uploaded images. Gallery photos are served only while consent + publish are on
// (or to signed-in staff for review), and are never cached, so withdrawing consent hides them at once.
export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const path = (await ctx.params).path.join("/");
  const original = path.replace(/-sm\.webp$/, ".webp");
  let cache = "public, max-age=86400, stale-while-revalidate=604800";
  if (path.startsWith("gallery/")) {
    const pub = await one("select 1 from public_gallery where image_path = $1", [original]);
    if (!pub) {
      const u = await currentUser();
      if (!u || u.role === "client") return new Response("Not found", { status: 404 });
    }
    cache = "private, no-store";
  } else if (!path.startsWith("products/")) {
    return new Response("Not found", { status: 404 });
  }
  const data = await getFile(path);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), { headers: { "content-type": "image/webp", "cache-control": cache } });
}
