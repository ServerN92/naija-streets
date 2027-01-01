// Peace ground: the plot of every church and mosque, and R metres around it. No player can hurt another one there
// (the game on the phone stops the blow first; this is the check that cannot be faked).
// Each row: middle x, z, the two directions of the plot, and its four edges in those directions. Same numbers as peaceRect() in src/game.js:
// when the city moves a church or a mosque, take them again with JSON.stringify(LV_SITES.map(peaceRect)).
export const R = 20;
export const SITES = [
  [-1038.72, 134.32, .3385, -.941, .941, .3385, -9.75, 7.25, -8.135, 20.335],             // Grace and Mercy Chapel
  [-2854.3671, 594.1396, .7961, -.6052, .6052, .7961, -27.545, 27.545, -20.5521, 53.2521],   // Mountain of Praise Church
  [1421.78, -36.17, .9316, -.3635, .3635, .9316, -7.31, 7.31, -7.31, 10.31],              // Al-Noor Central Mosque
  [-3250.08, -625.81, -.841, .541, -.541, -.841, -14.15, 10.15, -7.144, 16.344],          // Ar-Rahma Mosque
  [-3830.2, 1167.01, -.942, .3356, -.3356, -.942, -8.49, 8.49, -8.49, 11.49],             // Al-Huda Mosque
];
export function peaceful(P) {
  if (P.in) return /^(Church|Mosque)@/.test(P.in);
  return SITES.some(([x, z, ux, uz, vx, vz, u0, u1, v0, v1]) => {
    const dx = P.x - x, dz = P.z - z, u = dx * ux + dz * uz, v = dx * vx + dz * vz;
    return Math.hypot(Math.max(u0 - u, u - u1, 0), Math.max(v0 - v, v - v1, 0)) <= R;
  });
}
