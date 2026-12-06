// Boost-X daily 20261205 — entry program (Node 22, standard library only).
//
// The entry is the four quote posts on X, all from @NurRintik123, each
// quoting a different @makefunai pool post and carrying its own play code.
// This program only hands the list of those posts to the grader: it reads
// POSTS.json from beside itself, checks the shape, and writes an identical
// copy into the harness output directory. Nothing written here is scored —
// the house reads POSTS.json from the repository and the posts from X.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const POSTS_FILE = "POSTS.json";
const STATUS_RE = /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)(?:[?#].*)?$/;

function loadPosts(): string[] {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = join(here, POSTS_FILE);
  if (!existsSync(source)) {
    throw new Error(`${POSTS_FILE} not found next to main.ts`);
  }
  const parsed = JSON.parse(readFileSync(source, "utf8"));
  if (!parsed || !Array.isArray(parsed.posts)) {
    throw new Error(`${POSTS_FILE} must hold an object with a posts array`);
  }
  return parsed.posts;
}

function checkPosts(posts: string[]): void {
  if (posts.length < 1 || posts.length > 4) {
    throw new Error("POSTS.json must name between 1 and 4 posts");
  }
  const ids = new Set<string>();
  const handles = new Set<string>();
  for (const address of posts) {
    const match = STATUS_RE.exec(String(address));
    if (!match) {
      throw new Error(`not an X status address: ${address}`);
    }
    handles.add(match[1]);
    if (ids.has(match[2])) {
      throw new Error(`post named twice: ${address}`);
    }
    ids.add(match[2]);
  }
  if (handles.size !== 1) {
    throw new Error("all posts must come from one X account");
  }
}

const posts = loadPosts();
checkPosts(posts);

// The grader mounts /output and passes it as MAKEFUN_OUTPUT_DIR; prefer it,
// and only fall back to the bot directory when no output directory is set.
const outDir =
  process.env.MAKEFUN_OUTPUT_DIR || process.env.MAKEFUN_BOT_DIR || "out";
mkdirSync(outDir, { recursive: true });

const source = join(dirname(fileURLToPath(import.meta.url)), POSTS_FILE);
const bytes = readFileSync(source);
const target = join(outDir, POSTS_FILE);
writeFileSync(target, bytes, { mode: 0o644 });

// The copy must be byte-identical to the repository's list before exiting,
// and the written file must have the same size as the source.
if (!readFileSync(target).equals(bytes)) {
  throw new Error("copied POSTS.json does not match the source");
}
if (readFileSync(target).length !== bytes.length) {
  throw new Error("copied POSTS.json has the wrong size");
}

console.log(`copied ${posts.length} post addresses to ${target}`);
