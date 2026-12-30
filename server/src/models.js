// The name of a phone as people know it. Android phones say their maker's code; the shop name comes from Google's public list (tools/phone_names.py).
// An iPhone never says which model it is: the size of its screen leaves a short list, and that is what we show.
import fs from 'node:fs';

let NAMES = null;
function names() {
  if (NAMES) return NAMES; NAMES = new Map();
  try { for (const l of fs.readFileSync(new URL('./phonenames.tsv', import.meta.url), 'utf8').split('\n')) { const i = l.indexOf('\t'); if (i > 0) NAMES.set(l.slice(0, i), l.slice(i + 1)); } } catch (e) { /* codes then */ }
  return NAMES;
}
// screen (points, upright) → the models that have it, oldest first
const IPHONE = {
  '320x568@2': ['5s', 'SE (first)'], '375x667@2': ['6', '6s', '7', '8', 'SE'], '414x736@3': ['6 Plus', '7 Plus', '8 Plus'], '375x812@3': ['X', 'XS', '11 Pro', '12 mini', '13 mini'],
  '414x896@2': ['XR', '11'], '414x896@3': ['XS Max', '11 Pro Max'], '390x844@3': ['12', '12 Pro', '13', '13 Pro', '14', '16e', '17e'], '428x926@3': ['12 Pro Max', '13 Pro Max', '14 Plus'],
  '393x852@3': ['14 Pro', '15', '15 Pro', '16'], '430x932@3': ['14 Pro Max', '15 Plus', '15 Pro Max', '16 Plus'], '402x874@3': ['16 Pro', '17', '17 Pro', '18 Pro'], '440x956@3': ['16 Pro Max', '17 Pro Max', '18 Pro Max'], '420x912@3': ['Air'],
};
const GONE = { 17: ['6', '6s', '7', '8', '6 Plus', '7 Plus', '8 Plus', 'X'], 26: ['XR', 'XS', 'XS Max'] };   // models that cannot run this iOS or a newer one
const PC = { windows: 'Windows computer', mac: 'Mac computer', linux: 'Linux computer', chromeos: 'Chromebook', other: 'Other device' };
const orList = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' or ' + L.at(-1);

export function phoneName(os, code = '', scr = '', ver = '') {
  if (os === 'ios') {
    if (code !== 'iPhone') return code || 'iPhone or iPad';
    const v = parseInt(ver, 10) || 0; let L = Object.hasOwn(IPHONE, scr) ? IPHONE[scr] : [];
    for (const k in GONE) if (v >= +k) { const M = L.filter(m => !GONE[k].includes(m)); if (M.length) L = M; }
    return L.length ? 'iPhone ' + orList(L) : 'iPhone';
  }
  if (os === 'android') {
    const c = code.trim(), k = c.toLowerCase(), s = /^(sm-[a-z]\d{3})/.exec(k);
    return (k !== 'k' && (names().get(k) || (s && names().get(s[1])))) || (s ? 'Samsung ' + c : k && k !== 'k' ? c : 'Android phone');   // (some browsers hide the phone behind the letter K)
  }
  return Object.hasOwn(PC, os) ? PC[os] : PC.other;
}
