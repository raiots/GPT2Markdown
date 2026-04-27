import { cp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("..", import.meta.url);
const outDir = join(root.pathname, "dist");

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });
await cp(join(root.pathname, "index.html"), join(outDir, "index.html"));
await cp(join(root.pathname, "src"), join(outDir, "src"), { recursive: true });
