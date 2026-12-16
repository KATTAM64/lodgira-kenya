import { readFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const backupDirectory = process.env.BACKUP_DIRECTORY;
const bucket = "listing-photos";

if (!supabaseUrl || !serviceKey || !backupDirectory) {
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
      throw new Error(`Supabase restore request failed (${response.status}): ${detail.slice(0, 1000)}`);
    }
    await delay(attempt * 1000);
  }
  throw new Error("Supabase restore request failed after retries.");
}

const manifestPath = path.join(backupDirectory, "storage-manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
if (manifest.bucket !== bucket || !Array.isArray(manifest.objects)) {
  throw new Error("The backup manifest is invalid or names an unexpected bucket.");
}

for (const object of manifest.objects) {
  if (
    typeof object.name !== "string" ||
    !object.name ||
    object.name.includes("/") ||
    object.name === "." ||
    object.name === ".."
  ) {
    throw new Error("The backup manifest contains an invalid object path.");
  }
  const file = path.join(backupDirectory, bucket, object.name);
  const bytes = await readFile(file);
  if (bytes.length !== object.size) {
    throw new Error(`Backup image size does not match the manifest: ${object.name}`);
  }
  await request(
    `${supabaseUrl}/storage/v1/object/${bucket}/${encodeURIComponent(object.name)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": object.contentType || "application/octet-stream",
        "x-upsert": "true",
      },
      body: bytes,
    },
  );
}

let updatedListings = 0;
for (let offset = 0; ; offset += 1000) {
  const query = new URLSearchParams({
    select: "id,photos",
    order: "id.asc",
    limit: "1000",
    offset: String(offset),
  });
  const response = await request(`${supabaseUrl}/rest/v1/listings?${query}`);
  const listings = await response.json();
  if (!Array.isArray(listings)) throw new Error("Supabase returned an invalid listings response.");

  for (const listing of listings) {
    const photos = (listing.photos ?? []).map((photoUrl) => {
      const marker = `/storage/v1/object/public/${bucket}/`;
      const markerIndex = photoUrl.indexOf(marker);
      if (markerIndex < 0) {
        throw new Error(`A listing photo is not stored in the expected Supabase bucket: ${photoUrl}`);
      }
      const name = decodeURIComponent(photoUrl.slice(markerIndex + marker.length));
      if (!name || name.includes("/")) throw new Error("A listing photo has an invalid storage path.");
      return `${supabaseUrl}${marker}${encodeURIComponent(name)}`;
    });

    await request(
      `${supabaseUrl}/rest/v1/listings?id=eq.${encodeURIComponent(listing.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ photos }),
      },
    );
    updatedListings++;
  }

  if (listings.length < 1000) break;
}

console.log(`Restored ${manifest.objects.length} image(s) and updated ${updatedListings} listing photo references.`);
