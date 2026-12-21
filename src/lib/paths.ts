// Internal links. On the live site these are normal paths. In the static test preview
// (NEXT_PUBLIC_PREVIEW=1, hosted under an unknown sub-path) they become relative .html files.
const PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";

export function to(path: string): string {
  if (!PREVIEW) return path;
  const [p, q] = path.split("?");
  const page = p === "/" ? "index" : p.replace(/^\//, "");
  return `./${page}.html${q ? `?${q}` : ""}`;
}
