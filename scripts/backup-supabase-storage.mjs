import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const outputDirectory = process.env.BACKUP_DIRECTORY;
const bucket = "listing-photos";

if (!supabaseUrl || !serviceKey || !outputDirectory) {
  throw new Error("SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and BACKUP_DIRECTORY are required.");
}

function headers(extra = {}) {
  const result = new Headers(extra);
  result.set("apikey", serviceKey);
  if (!serviceKey.startsWith("sb_secret_")) {
    result.set("Authorization", `Bearer ${serviceKey}`);
  }
  return result;
}

async function request(url, init = {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    let response;
    try {
      response = await fetch(url, {
        ...init,
        headers: headers(init.headers),
        signal: AbortSignal.timeout(60_000),
      });
    } catch (error) {
      if (attempt === 3) throw error;
      await delay(attempt * 1000);
      continue;
    }

    if (response.ok) return response;
    const detail = await response.text();
    if (response.status < 500 || attempt === 3) {
      throw new Error(`Supabase backup request failed (${response.status}): ${detail.slice(0, 1000)}`);
    }
    await delay(attempt * 1000);
  }
  throw new Error("Supabase backup request failed after retries.");
}

async function listStorageObjects() {
  const objects = [];
  for (let offset = 0; ; offset += 100) {
    const response = await request(`${supabaseUrl}/storage/v1/object/list/${bucket}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prefix: "",
        limit: 100,
        offset,
        sortBy: { column: "name", order: "asc" },
      }),
    });
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error("Supabase Storage returned an invalid object listing.");
    objects.push(...page.filter((object) => object.id));
    if (page.length < 100) break;
  }
  return objects;
}

async function listReferencedPhotos() {
  const referenced = new Set();
  for (let offset = 0; ; offset += 1000) {
    const query = new URLSearchParams({ select: "photos", order: "id.asc", limit: "1000", offset: String(offset) });
    const response = await request(`${supabaseUrl}/rest/v1/listings?${query}`);
    const listings = await response.json();
    if (!Array.isArray(listings)) throw new Error("Supabase returned an invalid listings response.");

    for (const listing of listings) {
      for (const photoUrl of listing.photos ?? []) {
        const marker = `/storage/v1/object/public/${bucket}/`;
        const markerIndex = photoUrl.indexOf(marker);
        if (markerIndex < 0) {
          throw new Error(`A listing photo is not stored in the expected Supabase bucket: ${photoUrl}`);
        }
        const name = decodeURIComponent(photoUrl.slice(markerIndex + marker.length));
        if (!name || name.includes("/")) throw new Error("A listing photo has an invalid storage path.");
        referenced.add(name);
      }
    }

    if (listings.length < 1000) break;
  }
  return referenced;
}

async function downloadObject(object, destination) {
  const name = object.name;
  if (typeof name !== "string" || !name || name.includes("/") || name === "." || name === "..") {
    throw new Error("Supabase Storage contains an unsupported object path.");
  }
  const response = await request(
    `${supabaseUrl}/storage/v1/object/${bucket}/${encodeURIComponent(name)}`,
  );
  const bytes = Buffer.from(await response.arrayBuffer());
  await writeFile(path.join(destination, name), bytes, { flag: "wx" });
  return {
    name,
    size: bytes.length,
    contentType: object.metadata?.mimetype ?? null,
  };
}

await mkdir(outputDirectory, { recursive: true });
const photosDirectory = path.join(outputDirectory, "listing-photos");
await mkdir(photosDirectory, { recursive: true });

const objects = await listStorageObjects();
const references = await listReferencedPhotos();
const objectNames = new Set(objects.map((object) => object.name));
const missing = [...references].filter((name) => !objectNames.has(name));
if (missing.length > 0) {
  throw new Error(`Backup stopped: ${missing.length} listing photo(s) are missing from Supabase Storage.`);
}

const manifest = [];
let nextObject = 0;
const worker = async () => {
  while (nextObject < objects.length) {
    const object = objects[nextObject++];
    manifest.push(await downloadObject(object, photosDirectory));
  }
};
await Promise.all(Array.from({ length: Math.min(8, objects.length) }, worker));
manifest.sort((a, b) => a.name.localeCompare(b.name));

await writeFile(
  path.join(outputDirectory, "storage-manifest.json"),
  JSON.stringify(
    {
      createdAt: new Date().toISOString(),
      bucket,
      objectCount: manifest.length,
      referencedPhotoCount: references.size,
      objects: manifest,
    },
    null,
    2,
  ),
);
console.log(`Downloaded ${manifest.length} storage object(s); verified ${references.size} listing photo reference(s).`);
