/**
 * Génère les icônes PWA de Gestion de boutique à partir des tokens.
 * Le pictogramme reste volontairement géométrique pour rester lisible à 48 px.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { readTokenFromFile } from "../config/tokens.ts";

const OUT = new URL("../public/icons/", import.meta.url);

function hexToRgb(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (match === null) throw new Error(`Couleur hexadécimale attendue, reçu « ${hex} »`);
  const n = Number.parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** PNG RVB : fond `bg`, devanture blanche et accent textile ambre. */
function png(size, bg, fg) {
  const amber = [245, 158, 11];
  const scale = size / 192;
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x++) {
      const px = x / scale;
      const py = y / scale;
      let color = bg;
      const storefront = px >= 38 && px <= 154 && py >= 84 && py <= 158;
      const roof = px >= 30 && px <= 162 && py >= 42 && py <= 86;
      const stripe = roof && py >= 56 && py < 86 && Math.floor((px - 30) / 22) % 2 === 0;
      const door = px >= 82 && px <= 111 && py >= 112 && py <= 158;
      const window = storefront && py >= 102 && py < 128 && !door;
      if (storefront || roof) color = fg;
      if (stripe) color = amber;
      if (door) color = bg;
      if (window) color = amber;
      const [r, g, b] = color;
      row.set([r, g, b], 1 + x * 3);
    }
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits, RVB, sans entrelacement
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const primaryToken = readTokenFromFile("--color-primary");
const primary = primaryToken.match(/^#[0-9a-f]{6}$/i)?.[0] ?? primaryToken.match(/,\s*(#[0-9a-f]{6})\)$/i)?.[1];
if (primary === undefined) throw new Error(`Couleur primaire non résolue : ${primaryToken}`);
const onPrimary = readTokenFromFile("--color-on-primary");
mkdirSync(OUT, { recursive: true });
for (const size of [192, 512]) {
  writeFileSync(
    new URL(`icon-${size}.png`, OUT),
    png(size, hexToRgb(primary), hexToRgb(onPrimary)),
  );
}
writeFileSync(
  new URL("icon.svg", OUT),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><title>Gestion de boutique</title>` +
    `<rect width="192" height="192" fill="${primary}"/>` +
    `<path fill="${onPrimary}" d="M30 54h132l-12-30H42L30 54Zm8 10v98h116V64H38Zm16 18h32v28H54V82Zm52 0h32v28h-32V82Zm-12 76v-34h24v34H94Z"/>` +
    `<path fill="#F59E0B" d="M30 54h132v12H30zM30 54h22v32H30zm44 0h22v32H74zm44 0h22v32h-22z"/>` +
    `</svg>\n`,
);
console.log(`Icônes PWA générées (${primary} / ${onPrimary}) dans public/icons/`);
