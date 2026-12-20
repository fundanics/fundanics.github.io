import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = 'research-papers';
const OUTPUT_DIR = process.argv[2] || 'backup/storage/research-papers';
const PAGE_SIZE = 1000;

if (!SUPABASE_URL || !SERVICE_KEY) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
}

const baseUrl = SUPABASE_URL.replace(/\/$/, '');

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Supabase Storage request failed (${response.status}): ${body.slice(0, 1200)}`);
  }
  return response.json();
}

function safeRelativePath(value) {
  const parts = String(value || '').split('/');
  if (!parts.length || parts.some(part =>
    !part || part === '.' || part === '..' || part.includes('\\') ||
    part.includes('\0') || path.isAbsolute(part)
  )) {
    throw new Error(`Unsafe Storage object path: ${value}`);
  }
  return parts.join('/');
}

async function listPage(prefix, offset) {
  const url = `${baseUrl}/storage/v1/object/list/${encodeURIComponent(BUCKET)}`;
  return requestJson(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prefix,
      limit: PAGE_SIZE,
      offset,
      sortBy: { column: 'name', order: 'asc' }
    })
  });
}

async function downloadObject(objectPath, relativePath) {
  const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(
    `${baseUrl}/storage/v1/object/authenticated/${encodeURIComponent(BUCKET)}/${encodedPath}`,
    {
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`
      }
    }
  );
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Download failed for ${objectPath} (${response.status}): ${body.slice(0, 800)}`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  const destination = path.join(OUTPUT_DIR, ...relativePath.split('/'));
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, bytes);

  return {
    path: relativePath,
    size_bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    content_type: response.headers.get('content-type') || 'application/octet-stream'
  };
}

const manifest = [];
const visitedFolders = new Set();

async function walk(prefix = '') {
  if (visitedFolders.has(prefix)) return;
  visitedFolders.add(prefix);

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const items = await listPage(prefix, offset);
    if (!Array.isArray(items)) {
      throw new Error(`Unexpected list response for prefix "${prefix}".`);
    }

    for (const item of items) {
      if (!item || typeof item.name !== 'string') continue;
      const objectPath = safeRelativePath(prefix ? `${prefix}/${item.name}` : item.name);
      const isFolder = item.id == null && item.metadata == null;

      if (isFolder) {
        await walk(objectPath);
      } else {
        manifest.push(await downloadObject(objectPath, objectPath));
      }
    }

    if (items.length < PAGE_SIZE) break;
  }
}

await mkdir(OUTPUT_DIR, { recursive: true });
await walk('');

const manifestPath = path.join(OUTPUT_DIR, 'manifest.json');
await writeFile(manifestPath, JSON.stringify({
  bucket: BUCKET,
  created_at: new Date().toISOString(),
  object_count: manifest.length,
  objects: manifest
}, null, 2) + '\n');

console.log(`Backed up ${manifest.length} object(s) from ${BUCKET}.`);
