// Generates PWA icon PNGs from a small inline SVG.
// Run: node scripts/gen-icons.mjs
// Produces public/icon-192.png, public/icon-512.png, public/icon-maskable-512.png
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Resvg } from "@resvg/resvg-js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const out = join(__dirname, "..", "public");
mkdirSync(out, { recursive: true });

const svg = (size, mask) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">
  <rect width="64" height="64" fill="${mask ? "#c9a14a" : "#0c0d10"}" rx="${mask ? 0 : 12}"/>
  ${mask ? "" : '<rect x="2" y="2" width="60" height="60" rx="10" fill="#14161b"/>'}
  <g transform="translate(0,0)">
    <path d="M32 12c-10 0-18 7.5-18 17.5 0 5.5 2.7 10 6.5 13v6c0 1.5 1.3 3 3 3h2v-3.5h2V51h6v-3.5h2V51h2c1.7 0 3-1.5 3-3v-6c3.8-3 6.5-7.5 6.5-13C50 19.5 42 12 32 12zM26.5 33a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7zm11 0a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7zm-5.5 8-2.5 5h5l-2.5-5z" fill="${mask ? "#0c0d10" : "#c9a14a"}"/>
  </g>
</svg>
`;

function render(size, mask, file) {
  const r = new Resvg(svg(size, mask), { fitTo: { mode: "width", value: size } });
  writeFileSync(join(out, file), r.render().asPng());
}

render(192, false, "icon-192.png");
render(512, false, "icon-512.png");
render(512, true, "icon-maskable-512.png");
console.log("Icons written to public/");
