#!/usr/bin/env node
/**
 * Safety-net checker for frontend/src/utils/mealImageResolver.js.
 * Fetches every URL in DISH_IMAGES, prints HTTP status + Content-Type,
 * and reports any duplicate URLs / photo IDs or broken/non-image responses.
 */
const fs = require('fs');
const path = require('path');

const RESOLVER_PATH = path.resolve(__dirname, '../frontend/src/utils/mealImageResolver.js');

const extractDishImages = (source) => {
  const blockMatch = source.match(/export const DISH_IMAGES\s*=\s*\{([\s\S]*?)\};/);
  if (!blockMatch) {
    throw new Error('Could not find DISH_IMAGES object in mealImageResolver.js');
  }
  const block = blockMatch[1];
  const entries = [];
  const lineRe = /^\s*([a-zA-Z0-9_]+)\s*:\s*['"](https?:\/\/[^'"]+)['"]/gm;
  let m;
  while ((m = lineRe.exec(block)) !== null) {
    entries.push({ key: m[1], url: m[2] });
  }
  return entries;
};

const extractPhotoId = (url) => {
  const base = url.split('?')[0];
  return base;
};

const checkUrl = async (url) => {
  const headers = { 'User-Agent': 'NutriGenie/1.0 (https://frontend-blush-nine-11.vercel.app)' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    let res = await fetch(url, { method: 'HEAD', redirect: 'follow', headers, signal: controller.signal });
    // Some hosts reject HEAD with 405/403 — retry with GET
    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(url, { method: 'GET', redirect: 'follow', headers, signal: controller.signal });
    }
    const contentType = res.headers.get('content-type') || '';
    return {
      status: res.status,
      ok: res.status === 200 && contentType.startsWith('image/'),
      contentType,
    };
  } catch (err) {
    return {
      status: 0,
      ok: false,
      contentType: '',
      error: err.message,
    };
  } finally {
    clearTimeout(timeout);
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const main = async () => {
  const source = fs.readFileSync(RESOLVER_PATH, 'utf8');
  const entries = extractDishImages(source);

  console.log(`Checking ${entries.length} DISH_IMAGES URLs...\n`);

  // Check duplicates
  const seen = new Map();
  for (const { key, url } of entries) {
    const id = extractPhotoId(url);
    if (!seen.has(id)) seen.set(id, []);
    seen.get(id).push(key);
  }
  const duplicates = [...seen.entries()].filter(([, keys]) => keys.length > 1);

  // Throttle Wikimedia requests to avoid triggering 429 burst limits
  const failures = [];
  const lastHostRequestAt = new Map();
  for (const entry of entries) {
    const host = new URL(entry.url).host;
    if (host.includes('wikimedia.org')) {
      const last = lastHostRequestAt.get(host) || 0;
      const wait = Math.max(0, 1100 - (Date.now() - last));
      if (wait > 0) await sleep(wait);
      lastHostRequestAt.set(host, Date.now());
    }
    const r = { ...entry, ...(await checkUrl(entry.url)) };
    const tag = r.ok ? 'OK  ' : 'FAIL';
    const detail = r.error ? `ERR: ${r.error}` : `${r.status} (${r.contentType})`;
    console.log(`[${tag}] ${r.key.padEnd(22)} ${detail}  ${r.url}`);
    if (!r.ok) failures.push(r);
  }

  console.log('\n--- Summary ---');
  console.log(`Total entries : ${entries.length}`);
  console.log(`Broken/invalid: ${failures.length}`);
  console.log(`Duplicate IDs : ${duplicates.length}`);

  if (duplicates.length > 0) {
    console.log('\nDuplicates:');
    for (const [id, keys] of duplicates) {
      console.log(`  - ${id} -> ${keys.join(', ')}`);
    }
  }

  if (failures.length > 0 || duplicates.length > 0) {
    process.exit(1);
  }
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
