import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const readManifest = async name => JSON.parse(await readFile(new URL(`../src/lib/${name}.json`, import.meta.url), "utf8"));
const [primary, additional, verified, catalog] = await Promise.all([
  readManifest("institution-marks"),
  readManifest("additional-institution-marks"),
  readManifest("additional-verified-marks"),
  readManifest("catalog-institution-marks"),
]);

const sheets = [
  { name: "marks", columns: primary.columns, rows: primary.rows, slots: Object.values(primary.slots) },
  { name: "additional-marks", columns: additional.columns, rows: additional.rows, slots: Object.values(additional.slots) },
  { name: "additional-verified", columns: verified.columns, rows: verified.rows, slots: Object.values(verified.marks).map(mark => mark.slot) },
  ...catalog.rows.map((rows, sheet) => ({
    name: `catalog-${sheet + 1}`,
    columns: catalog.columns,
    rows,
    slots: Object.values(catalog.marks).filter(mark => mark.sheet === sheet).map(mark => mark.slot),
  })),
];

const images = new URL("../public/images/institutions/", import.meta.url);
for (const { name, columns, rows, slots } of sheets) {
  const source = fileURLToPath(new URL(`${name}.webp`, images));
  const target = new URL(`tiles/${name}/`, images);
  const { width, height } = await sharp(source).metadata();
  const tileWidth = width / columns;
  const tileHeight = height / rows;
  if (!Number.isInteger(tileWidth) || !Number.isInteger(tileHeight)) {
    throw new Error(`Invalid logo grid for ${name}`);
  }
  await mkdir(target, { recursive: true });

  const uniqueSlots = [...new Set(slots)];
  for (let offset = 0; offset < uniqueSlots.length; offset += 16) {
    await Promise.all(uniqueSlots.slice(offset, offset + 16).map(slot => sharp(source).extract({
      left: slot % columns * tileWidth,
      top: Math.floor(slot / columns) * tileHeight,
      width: tileWidth,
      height: tileHeight,
    }).webp({ lossless: true }).toFile(fileURLToPath(new URL(`${slot}.webp`, target)))));
  }
}
