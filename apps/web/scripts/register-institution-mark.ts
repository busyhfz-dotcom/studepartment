import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { normalizeInstitutionName } from "../src/lib/institution-mark";

type Registration = { name: string; src: string; source: string };
const registry = new URL("../src/lib/reviewed-institution-marks.json", import.meta.url);
const images = new URL("../public/images/institutions/reviewed/", import.meta.url);

async function main() {
  const [name, filename, sourceUrl, ...aliases] = process.argv.slice(2);
  if (!name || !filename || !sourceUrl) {
    throw new Error('Usage: pnpm institution:mark "Institution name" /path/logo.png "https://official-source.example/logo" ["Alias" ...]');
  }
  const source = new URL(sourceUrl);
  if (source.protocol !== "https:" || source.username || source.password) {
    throw new Error("Provide an HTTPS source where the approved logo can be verified.");
  }
  const names = [name, ...aliases].map(label => label.trim());
  const keys = names.map(normalizeInstitutionName);
  if (keys.some(key => !key)) throw new Error("Every name and alias needs at least one letter or number.");

  const image = sharp(filename, { animated: false, limitInputPixels: 16_000_000, density: 96 });
  const { width, height, format } = await image.metadata();
  if (!width || !height || !["svg", "png", "webp", "jpeg"].includes(format ?? "")) {
    throw new Error("Provide a readable SVG, PNG, WebP or JPEG logo.");
  }
  const data = await image.rotate().resize(160, 160, { fit: "inside", withoutEnlargement: true }).webp({ quality: 87 }).toBuffer();
  const file = createHash("sha256").update(data).digest("hex").slice(0, 24) + ".webp";
  const src = "/images/institutions/reviewed/" + file;
  const current = JSON.parse(await readFile(registry, "utf8")) as Record<string, Registration>;
  const entry = { name: names[0], src, source: source.href };
  for (const [key, registered] of Object.entries(current)) {
    if (normalizeInstitutionName(registered.name) === keys[0]) current[key] = entry;
  }
  for (const key of keys) {
    if (Object.hasOwn(current, key) && normalizeInstitutionName(current[key].name) !== keys[0]) {
      throw new Error(`The alias ${key} already belongs to ${current[key].name}.`);
    }
    current[key] = entry;
  }
  const ordered = Object.fromEntries(Object.entries(current).sort(([a], [b]) => a.localeCompare(b, "en")));
  const pending = new URL(registry.href + "." + randomUUID() + ".tmp");
  await mkdir(images, { recursive: true });
  await writeFile(new URL(file, images), data);
  await writeFile(pending, JSON.stringify(ordered, null, 2) + "\n");
  await rename(pending, registry);
  console.log(`Registered ${names[0]} at ${src}.`);
}

void main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
