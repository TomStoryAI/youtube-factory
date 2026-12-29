/** A map of the world drawn by hand from rough coastlines: longitude, latitude. */
import * as THREE from 'three';

export const LAND = [
  // North America, Central America
  [
    -168, 66, -156, 71, -128, 70, -110, 68, -95, 72, -82, 70, -80, 64, -93, 60, -92, 57, -82, 55,
    -79, 52, -77, 58, -72, 62, -64, 59, -56, 52, -66, 49, -60, 46, -70, 43, -74, 40, -76, 35, -81,
    31, -80, 26, -83, 29, -90, 30, -97, 27, -97, 22, -94, 18, -88, 21, -88, 16, -83, 15, -83, 10,
    -78, 9, -81, 7, -86, 11, -92, 14, -98, 16, -105, 20, -109, 25, -114, 31, -110, 24, -115, 29,
    -118, 34, -124, 40, -124, 48, -133, 56, -146, 61, -153, 59, -163, 55, -158, 58, -165, 62,
  ],
  // Greenland
  [-55, 82, -30, 83, -18, 78, -22, 70, -40, 65, -44, 60, -51, 65, -54, 70, -68, 76],
  // South America
  [
    -78, 9, -72, 12, -62, 10, -51, 4, -44, -2, -35, -6, -39, -14, -41, -22, -48, -27, -54, -34, -58,
    -38, -65, -42, -66, -48, -69, -54, -74, -50, -73, -40, -71, -30, -70, -18, -76, -13, -81, -5,
    -80, 1, -77, 5,
  ],
  // Africa
  [
    -6, 35, 10, 37, 11, 33, 20, 31, 25, 32, 33, 31, 37, 21, 43, 12, 51, 12, 47, 4, 40, -4, 40, -15,
    35, -22, 32, -29, 26, -34, 18, -34, 14, -24, 12, -15, 13, -6, 9, 0, 9, 4, 4, 6, -8, 4, -14, 9,
    -17, 15, -16, 22, -10, 30,
  ],
  // Europe and Asia
  [
    -9, 37, -9, 43, -1, 44, -4, 48, 2, 51, 8, 54, 9, 57, 12, 54, 20, 55, 24, 59, 30, 60, 22, 61, 25,
    65, 18, 62, 17, 57, 12, 56, 6, 58, 5, 62, 14, 68, 26, 71, 41, 67, 45, 68, 60, 69, 70, 73, 85,
    74, 105, 78, 115, 74, 140, 73, 160, 70, 179, 68, 178, 64, 163, 60, 162, 52, 156, 57, 160, 61,
    143, 59, 137, 54, 141, 47, 131, 43, 128, 39, 129, 35, 126, 35, 125, 39, 121, 40, 119, 36, 122,
    31, 119, 25, 110, 21, 106, 18, 109, 12, 105, 9, 101, 13, 100, 8, 104, 1, 98, 8, 98, 15, 94, 17,
    90, 22, 86, 20, 80, 15, 80, 10, 77, 8, 73, 17, 72, 21, 67, 25, 57, 26, 51, 29, 48, 30, 52, 25,
    56, 25, 59, 22, 52, 16, 44, 13, 39, 21, 35, 28, 36, 36, 27, 37, 27, 41, 33, 42, 41, 41, 38, 45,
    31, 46, 28, 43, 23, 40, 23, 37, 19, 41, 13, 45, 18, 40, 16, 38, 11, 43, 4, 43, 0, 40, -5, 36,
  ],
  // Australia
  [
    114, -22, 122, -18, 130, -12, 136, -12, 140, -17, 142, -11, 146, -19, 153, -26, 150, -37, 144,
    -39, 138, -34, 130, -32, 116, -35,
  ],
  [-5, 50, 1, 51, 0, 54, -3, 58, -6, 57, -3, 54],
  [-10, 52, -6, 52, -6, 55, -9, 54],
  [-24, 65, -14, 65, -18, 63],
  [44, -25, 47, -25, 50, -15, 48, -13, 44, -18],
  [131, 32, 136, 34, 141, 36, 142, 40, 145, 43, 142, 45, 139, 38, 132, 35],
  [96, 5, 104, -2, 106, -6, 100, 0],
  [109, 1, 117, 7, 118, 1, 115, -4, 110, -3],
  [106, -6, 114, -7, 114, -9, 106, -8],
  [120, 1, 125, 1, 121, -2, 123, -5, 119, -4],
  [131, -1, 141, -3, 150, -10, 141, -9, 135, -4],
  [173, -35, 178, -38, 174, -42, 167, -46, 172, -41],
  [120, 18, 122, 18, 126, 7, 122, 10],
  [-85, 22, -75, 20, -77, 19, -84, 21],
  [-74, 20, -68, 19, -73, 18],
  [80, 9, 82, 7, 80, 6],
  [
    -180, -78, -150, -76, -120, -74, -90, -73, -60, -64, -58, -74, -20, -72, 20, -69, 60, -67, 100,
    -66, 140, -66, 170, -72, 180, -78, 180, -90, -180, -90,
  ],
];
const SEAS = [
  [47, 47, 53, 46, 51, 42, 54, 37, 50, 37, 48, 42],
  [-95, 58, -88, 57, -80, 52, -78, 58, -82, 63, -90, 62],
  [-91, 47, -84, 46, -80, 44, -83, 42, -87, 42],
];

export function earthMap() {
  const [W, H] = [2048, 1024];
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  const area = (list) => {
    g.beginPath();
    for (let i = 0; i < list.length; i += 2)
      g.lineTo(((list[i] + 180) / 360) * W, ((90 - list[i + 1]) / 180) * H);
    g.closePath();
    g.fill();
  };
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff';
  LAND.forEach(area);
  g.fillStyle = '#000';
  SEAS.forEach(area);
  g.filter = 'blur(3px)';
  g.drawImage(c, 0, 0);
  g.filter = 'none';
  const mask = g.getImageData(0, 0, W, H).data;
  const h = (x, y, z) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const ease = (f) => f * f * (3 - 2 * f);
  const mixed = (a, b, k) => a + (b - a) * k;
  const noise = (x, y, z) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
    const row = (b, d) => mixed(h(i, j + b, k + d), h(i + 1, j + b, k + d), u);
    return mixed(mixed(row(0, 0), row(1, 0), v), mixed(row(0, 1), row(1, 1), v), w);
  };
  const cloud = (x, y, z) => {
    let [s, a] = [0, 0.5];
    for (let o = 0; o < 6; o++, a /= 2) {
      s += a * noise(x, y, z);
      [x, y, z] = [x * 2.03 + 3, y * 2.03 + 7, z * 2.03 + 1];
    }
    return s;
  };
  const colour = g.createImageData(W, H);
  const shine = g.createImageData(W, H);
  for (let py = 0; py < H; py++) {
    const lat = (0.5 - py / H) * Math.PI;
    for (let px = 0; px < W; px++) {
      const lon = (px / W) * Math.PI * 2;
      const [x, y, z] = [
        Math.cos(lat) * Math.cos(lon),
        Math.sin(lat),
        Math.cos(lat) * Math.sin(lon),
      ];
      const n = cloud(x * 6 + 9, y * 6, z * 6);
      const i = (py * W + px) * 4;
      // Rough coast: the soft edge of the drawing is cut where the noise says.
      const land = mask[i] / 255 > 0.5 + (n - 0.5) * 1.2;
      const cold = Math.abs(lat) + (n - 0.5) * 0.35;
      const dry = Math.exp(-(((Math.abs(lat) - 0.4) / 0.17) ** 2)) + (n - 0.5) * 1.6;
      let q;
      if (land) {
        q = [58 + 50 * n, 118 + 46 * n, 42];
        const k = Math.min(1, Math.max(0, dry * 1.5 - 0.35));
        q = q.map((a, j) => mixed(a, [218, 178, 108][j], k));
        if (cold > 1.12) q = [245, 250, 255];
      } else {
        const shelf = Math.min(1, mask[i] / 90);
        q = [mixed(8, 42, shelf) + n * 10, mixed(62, 140, shelf) + n * 16, mixed(160, 196, shelf)];
        if (cold > 1.32) q = [240, 247, 255];
      }
      const veil =
        Math.min(1, Math.max(0, (cloud(x * 2.6 + 4 * n, y * 5, z * 2.6 + 20) - 0.53) * 6)) * 0.88;
      for (let j = 0; j < 3; j++) {
        colour.data[i + j] = mixed(q[j], 255, veil);
        shine.data[i + j] = land || veil > 0.3 ? 220 : 90;
      }
      colour.data[i + 3] = shine.data[i + 3] = 255;
    }
  }
  const finish = (data, srgb) => {
    const d = document.createElement('canvas');
    d.width = W;
    d.height = H;
    d.getContext('2d').putImageData(data, 0, 0);
    const t = new THREE.CanvasTexture(d);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 12;
    return t;
  };
  return { map: finish(colour, true), rough: finish(shine) };
}
