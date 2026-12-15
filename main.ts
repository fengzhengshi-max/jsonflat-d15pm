import { readFileSync, readdirSync, openSync, writeSync, closeSync } from 'node:fs';

// Flatten a JSON array of objects into a dotted-column CSV table, fast.
//
// Nested plain objects become dotted column names; arrays stay as compact
// JSON text; null/missing become empty cells; an empty object names no
// column. Columns sort with JavaScript's default string order. A field
// is quoted exactly when it holds a comma, a double quote, LF or CR,
// with inner quotes doubled; every line ends with one LF.
//
// Speed notes: JSON.parse does the decoding. Column identity is found
// through a trie keyed by path segment, so the dotted name is built only
// the first time a column appears (a dotted key like "user.name" and a
// nested user.name still merge, via the name map below). Each row keeps
// a flat [columnIndex, cellText, ...] list. Dense rows scatter into a
// copied template array and join; sparse rows (far more columns than
// cells) sort their few cells by final position and concatenate comma
// runs instead of joining hundreds of empty strings. Output is written
// in pieces so no single huge string is built.

const SPECIAL = /[,"\n\r]/;

function field(s) {
  if (!SPECIAL.test(s)) return s;
  // Quote it; only pay for the replace scan when a quote is present.
  return s.indexOf('"') < 0 ? '"' + s + '"' : '"' + s.replaceAll('"', '""') + '"';
}

let inputPath = null;
let outputPath = null;
try {
  for (const n of readdirSync('/input')) {
    if (n.endsWith('.in')) {
      inputPath = '/input/' + n;
      outputPath = '/output/' + n.slice(0, -3) + '.out';
      break;
    }
  }
} catch {}

const rows = JSON.parse(readFileSync(inputPath === null ? 0 : inputPath, 'utf8'));

// Column registry: dotted name -> discovery index. Null-prototype maps
// keep keys like "__proto__" and "constructor" ordinary.
const colIndex = Object.create(null);
const names = [];
const flatRows = new Array(rows.length);

// Trie of path segments; a node's `i` is its column index once some row
// has a leaf there, else -1. `c` maps segment -> child node.
const root = { c: Object.create(null), i: -1 };
const path = [];

function walk(obj, node, out) {
  for (const key in obj) {
    const v = obj[key];
    let child = node.c[key];
    if (child === undefined) {
      child = { c: Object.create(null), i: -1 };
      node.c[key] = child;
    }
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      path.push(key);
      walk(v, child, out);
      path.pop();
    } else {
      let idx = child.i;
      if (idx < 0) {
        const name = path.length ? path.join('.') + '.' + key : key;
        idx = colIndex[name];
        if (idx === undefined) {
          idx = names.length;
          colIndex[name] = idx;
          names.push(name);
        }
        child.i = idx;
      }
      out.push(
        idx,
        typeof v === 'string'
          ? field(v)
          : v === null
            ? ''
            : typeof v === 'object'
              ? field(JSON.stringify(v)) // array, kept as compact JSON
              : String(v), // number or boolean, never quoted
      );
    }
  }
}

for (let i = 0; i < rows.length; i++) {
  const out = [];
  walk(rows[i], root, out);
  flatRows[i] = out;
}

// Final column order and the discovery-index -> position remap.
const sorted = names.slice().sort();
const ncol = sorted.length;
const remap = new Int32Array(ncol);
for (let j = 0; j < ncol; j++) remap[colIndex[sorted[j]]] = j;

const fd = outputPath === null ? 1 : openSync(outputPath, 'w');
let chunks = [sorted.map(field).join(',') + '\n'];
let chunkBytes = chunks[0].length;

function emit(line) {
  chunks.push(line);
  chunkBytes += line.length;
  if (chunkBytes >= 65536) {
    writeSync(fd, chunks.join(''));
    chunks = [];
    chunkBytes = 0;
  }
}

const template = new Array(ncol).fill('');
let commas = null; // comma runs, built lazily for sparse rows

for (let i = 0; i < rows.length; i++) {
  const o = flatRows[i];
  const k = o.length / 2;
  if (k === 0) {
    emit((ncol ? ','.repeat(ncol - 1) : '') + '\n');
    continue;
  }
  if (ncol <= k * 3 || k >= 1024 || ncol >= 2097152) {
    // Dense row: scatter into a template copy and join.
    const cells = template.slice();
    for (let j = 0; j < o.length; j += 2) cells[remap[o[j]]] = o[j + 1];
    emit(cells.join(',') + '\n');
    continue;
  }
  // Sparse row: encode (position, cell) pairs, sort numerically, then
  // concatenate comma runs and cells. k < 1024 keeps the encoding exact.
  if (commas === null && ncol <= 8192) {
    commas = new Array(ncol + 1);
    for (let j = 0; j <= ncol; j++) commas[j] = ','.repeat(j);
  }
  const enc = new Array(k);
  for (let j = 0; j < k; j++) enc[j] = (remap[o[j * 2]] << 10) + j;
  enc.sort((a, b) => a - b);
  let line = '';
  let prev = 0;
  for (let j = 0; j < k; j++) {
    const e = enc[j];
    const pos = e >> 10;
    const gap = pos - prev;
    line += (commas ? commas[gap] : ','.repeat(gap)) + o[(e & 1023) * 2 + 1];
    prev = pos;
  }
  const tail = ncol - 1 - prev;
  emit(line + (commas ? commas[tail] : ','.repeat(tail)) + '\n');
}

if (chunks.length) writeSync(fd, chunks.join(''));
if (outputPath !== null) closeSync(fd);
