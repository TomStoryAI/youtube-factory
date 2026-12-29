// Joins the four quarters of every realistic picture. Usage: node preview/make-closeups.mjs <folder with the quarters>
import path from "node:path";
import sharp from "sharp";
const here = import.meta.dirname, src = process.argv[2];
const quarters = {
  "real-paw": ["1798455952847-u7g251", "1798455952848-oq3sv0", "1798455952848-iycivu", "1798455952848-xc4j0k"],
  "real-eye": ["1798455952848-vrhhn1", "1798455952848-wuhmym", "1798455952848-vlx9vc", "1798455952848-azmrgu"],
  "real-muzzle": ["1798456082029-luyw0z", "1798456082029-75bqsm", "1798456082029-26rtb0", "1798456082030-3m8gvs"],
  "real-socket": ["1798456082030-suwm2h", "1798456082030-0j9pgy", "1798456082030-t5fme6", "1798456082030-9z8bmp"],
  "real-face": ["1798456082030-howdtr", "1798456082030-k5nyey", "1798456082031-ss9dh4", "1798456082031-xx4yoj"],
  "real-gun": ["1798471159226-kf1e5o", "1798471159226-v9yrki", "1798471159226-vyzfyr", "1798471159227-lawgd5"],
  "real-sight": ["1798471159227-0j5mti", "1798471159227-ltqt8w", "1798471159227-fqsyza", "1798471159227-fpl04u"],
  "real-rock": ["1798471159227-f3c041", "1798471159228-4x1e01", "1798471159228-fi85bw", "1798471159228-fzvozz"],
};
for (const [name, ids] of Object.entries(quarters)) {
  const parts = await Promise.all(ids.map((id) => sharp(path.join(src, `mcp-Claude_Browser-blob-${id}.jpg`)).extract({ left: 0, top: 0, width: 807, height: 453 }).resize(960, 540, { fit: "fill", kernel: "lanczos3" }).toBuffer()));
  const all = await sharp({ create: { width: 1920, height: 1080, channels: 3, background: "#000" } }).composite(parts.map((input, i) => ({ input, left: (i % 2) * 960, top: Math.floor(i / 2) * 540 }))).png().toBuffer();
  for (const file of [path.join(here, "assets", `${name}.jpg`), path.join(here, "../pictures", `${name}.jpg`)]) await sharp(all).jpeg({ quality: 94 }).toFile(file);
}
// pictures that were saved in one piece
const whole = {
  "real-raise": "1798472266775-guddgz", "real-fist": "1798472266775-fyp78d", "real-charge": "1798472266775-cqwlsq", "real-slam": "1798472266775-sx47po", "real-fleet": "1798472266775-fov7r8",
  "real-rich": "1798472266775-likeot", "real-computer": "1798472266775-syex27", "real-memory": "1798472266775-d5ojix", "real-quiet": "1798472266775-8bwgvp", "real-room": "1798473509518-fnokrz", "real-space": "1798474164052-ucs9w8",
};
for (const [name, id] of Object.entries(whole)) for (const folder of ["assets", "../pictures"]) await sharp(path.join(src, `mcp-Claude_Browser-blob-${id}.jpg`)).resize(1920, 1080, { fit: "fill", kernel: "lanczos3" }).jpeg({ quality: 94 }).toFile(path.join(here, folder, `${name}.jpg`));
// quarters that were saved at full size
const fine = { "real-mind": ["1798474304534-ef84h3", "1798474304534-ynak05", "1798474304535-ojwbfo", "1798474304535-qr0nw5"], "real-front": ["1798474304535-5wpbvq", "1798474304535-2j1oh3", "1798474304535-346mwj", "1798474304535-7nfixw"] };
for (const [name, ids] of Object.entries(fine)) {
  const parts = await Promise.all(ids.map((id) => sharp(path.join(src, `mcp-Claude_Browser-blob-${id}.jpg`)).extract({ left: 0, top: 0, width: 1279, height: 719 }).resize(960, 540, { fit: "fill", kernel: "lanczos3" }).toBuffer()));
  const all = await sharp({ create: { width: 1920, height: 1080, channels: 3, background: "#000" } }).composite(parts.map((input, i) => ({ input, left: (i % 2) * 960, top: Math.floor(i / 2) * 540 }))).png().toBuffer();
  for (const folder of ["assets", "../pictures"]) await sharp(all).jpeg({ quality: 94 }).toFile(path.join(here, folder, `${name}.jpg`));
}
// pictures that were saved in two halves: 800 of 1344 points each, the right half starts at 544
const halves = { "real-battle": ["k0obs0", "uhdmvk"], "real-city": ["icmo34", "mvbs61"], "real-money": ["rhrowo", "ouryje"], "real-leap": ["mvett4", "1wjtkw"], "real-army": ["iimnhx", "kinbli"] };
for (const [name, ids] of Object.entries(halves)) {
  const [left, right] = await Promise.all(ids.map((id) => sharp(path.join(src, `mcp-Claude_Browser-blob-1798476421633-${id}.jpg`).replace("1798476421633-k0obs0", "1798476421632-k0obs0")).resize(800, 760, { fit: "fill", kernel: "lanczos3" }).extract({ left: 0, top: 0, width: 798, height: 754 }).toBuffer()));
  const all = await sharp({ create: { width: 1342, height: 754, channels: 3, background: "#000" } }).composite([{ input: right, left: 544, top: 0 }, { input: left, left: 0, top: 0 }]).png().toBuffer();
  for (const folder of ["assets", "../pictures"]) await sharp(all).resize(1920, 1080, { fit: "fill", kernel: "lanczos3" }).sharpen({ sigma: 0.8 }).jpeg({ quality: 94 }).toFile(path.join(here, folder, `${name}.jpg`));
}
// halves saved at 1.25 times their size: 1000 points each, the right half starts at 680
const large = { "real-side": ["1798521792073-eqo60i", "1798521792073-fmakta"], "real-side-on": ["1798521792073-kwxh40", "1798521792073-q01l8m"], "real-back": ["1798521792073-x4u90q", "1798521792073-6yloff"], "real-back-on": ["1798521792073-c4a9jv", "1798521792073-pzieny"],
  "real-skim": ["1798521796600-bb6uca", "1798521796600-h8syav"], "real-soldier": ["1798521796600-f1859c", "1798521796600-s2g415"], "real-armada": ["1798521796600-4rk014", "1798521796600-xr7va9"], "real-clash": ["1798521796600-mamq0z", "1798521796600-corcca"], "real-panic": ["1798521860519-ypge7s", "1798521860520-1wi57n"] };
for (const [name, ids] of Object.entries(large)) {
  const [left, right] = await Promise.all(ids.map((id) => sharp(path.join(src, `mcp-Claude_Browser-blob-${id}.jpg`)).extract({ left: 0, top: 0, width: 998, height: 943 }).toBuffer()));
  const { data, info } = await sharp({ create: { width: 1678, height: 943, channels: 3, background: "#000" } }).composite([{ input: right, left: 680, top: 0 }, { input: left, left: 0, top: 0 }]).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // nobody in the crowd is blue
  if (name === "real-panic") for (let y = 610; y < 943; y++) for (let x = 560; x < 1330; x++) { const i = (y * info.width + x) * 3, cold = data[i + 2] - data[i]; if (cold > 14) { data[i] += cold * 0.75; data[i + 1] = Math.min(data[i + 1], data[i] + 6); data[i + 2] = data[i] - 8; } }
  for (const folder of ["assets", "../pictures"]) await sharp(data, { raw: info }).resize(1920, 1080, { fit: "fill", kernel: "lanczos3" }).sharpen({ sigma: 0.7 }).jpeg({ quality: 94 }).toFile(path.join(here, folder, `${name}.jpg`));
}
{ // the calm cockpit from the front, saved the same way
  const [left, right] = await Promise.all(["1798531347449-e745oy", "1798531347449-4fuw6h"].map((id) => sharp(path.join(src, `mcp-Claude_Browser-blob-${id}.jpg`)).extract({ left: 0, top: 0, width: 998, height: 943 }).toBuffer()));
  const joined = await sharp({ create: { width: 1678, height: 943, channels: 3, background: "#000" } }).composite([{ input: right, left: 680, top: 0 }, { input: left, left: 0, top: 0 }]).png().toBuffer();
  // no reflection in the crystal of the computer: it sleeps
  const dark = await sharp(joined).extract({ left: 1100, top: 453, width: 62, height: 21 }).toBuffer();
  const calm = await sharp(joined).composite([{ input: dark, left: 1194, top: 453 }]).png().toBuffer();
  for (const folder of ["assets", "../pictures"]) await sharp(calm).resize(1920, 1080, { fit: "fill", kernel: "lanczos3" }).sharpen({ sigma: 0.7 }).jpeg({ quality: 94 }).toFile(path.join(here, folder, "real-calm.jpg"));
}
// his whole ship and the war without him, saved the same way
for (const [name, ids] of Object.entries({ "real-whole": ["1798531963623-h36kmi", "1798531963624-2atg3m"], "real-field": ["1798531963624-hii3mc", "1798531963624-7chpp3"], "real-board": ["1798531963624-p3ziby", "1798531963624-12m2jv"], "real-belly": ["1798532707200-1pxgwt", "1798532707200-j91gqh"] })) {
  const [left, right] = await Promise.all(ids.map((id) => sharp(path.join(src, `mcp-Claude_Browser-blob-${id}.jpg`)).extract({ left: 0, top: 0, width: 998, height: 943 }).toBuffer()));
  const joined = await sharp({ create: { width: 1678, height: 943, channels: 3, background: "#000" } }).composite([{ input: right, left: 680, top: 0 }, { input: left, left: 0, top: 0 }]).png().toBuffer();
  for (const folder of ["assets", "../pictures"]) await sharp(joined).resize(1920, 1080, { fit: "fill", kernel: "lanczos3" }).sharpen({ sigma: 0.7 }).jpeg({ quality: 94 }).toFile(path.join(here, folder, `${name}.jpg`));
}
