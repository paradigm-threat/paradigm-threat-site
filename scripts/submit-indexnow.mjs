#!/usr/bin/env node
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const publicDir = join(root, "public");
const baseUrl = (process.env.INDEXNOW_BASE_URL || "https://thirdstory.site").replace(
  /\/$/,
  "",
);
const host = new URL(baseUrl).host;

function findKey() {
  if (process.env.INDEXNOW_KEY) return process.env.INDEXNOW_KEY;
  const match = readdirSync(publicDir).find((name) =>
    /^[a-f0-9]{32}\.txt$/i.test(name),
  );
  if (!match) throw new Error("No IndexNow key file in public/.");
  const key = match.replace(/\.txt$/i, "");
  const body = readFileSync(join(publicDir, match), "utf8").trim();
  if (body !== key) throw new Error(`Key file ${match} content mismatch.`);
  return key;
}

async function loadUrls() {
  const fallback = [
    `${baseUrl}/`,
    `${baseUrl}/timeline`,
    `${baseUrl}/search`,
    `${baseUrl}/blog`,
  ];
  try {
    const res = await fetch(`${baseUrl}/sitemap.xml`);
    if (res.ok) {
      const xml = await res.text();
      const bare = host.replace(/^www\./, "");
      const allowed = new Set([host, bare, `www.${bare}`]);
      const urls = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)]
        .map((m) => m[1].trim())
        .filter((u) => {
          try {
            return allowed.has(new URL(u).host);
          } catch {
            return false;
          }
        });
      if (urls.length) return urls;
    }
  } catch {
    // ignore and use fallback
  }
  return fallback;
}

const key = findKey();
const keyLocation = `${baseUrl}/${key}.txt`;
const urlList = await loadUrls();
const res = await fetch(
  process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow",
  {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation, urlList }),
  },
);
const text = await res.text();
console.log(
  JSON.stringify(
    {
      ok: res.ok,
      status: res.status,
      host,
      keyLocation,
      urlCount: urlList.length,
      response: text.slice(0, 500) || null,
    },
    null,
    2,
  ),
);
if (![200, 202].includes(res.status)) process.exit(1);
