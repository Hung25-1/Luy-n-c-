/* Luật chơi + máy đánh cờ. Hàm Engine() tự chứa mọi thứ để có thể chạy trong Web Worker.
   Quân bên đi trước (đỏ / trắng) là số dương, bên kia là số âm.
   Nước đi là một số nguyên: từ | đến<<7 | phong cấp<<14. */
function Engine() {
  const MATE = 30000;
  let sd = 987654321;
  const r32 = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return sd | 0; };
  const keys = n => { const a = new Int32Array(n); for (let i = 0; i < n; i++) a[i] = r32(); return a; };
  const Z1 = keys(90 * 19), Z2 = keys(90 * 19), S1 = r32(), S2 = r32(), C1 = keys(16), C2 = keys(16), E1 = keys(64), E2 = keys(64);

  /* ---------- Cờ tướng và cờ úp ---------- */
  // 1 Tướng, 2 Sĩ, 3 Tượng, 4 Mã, 5 Xe, 6 Pháo, 7 Tốt, 8 quân úp, 9 quân vừa lật mà máy chưa biết là gì
  const X = i => i % 9, Y = i => i / 9 | 0, at = (x, y) => x >= 0 && x < 9 && y >= 0 && y < 10 ? y * 9 + x : -1;
  const pal = (x, y) => x > 2 && x < 6 && (y < 3 || y > 6);
  const HT = new Int8Array(90); // loại quân theo ô xuất phát
  [5, 4, 3, 2, 1, 2, 3, 4, 5].forEach((t, x) => { HT[x] = t; HT[81 + x] = t; });
  for (const y of [2, 7]) for (const x of [1, 7]) HT[y * 9 + x] = 6;
  for (const y of [3, 6]) for (let x = 0; x < 9; x += 2) HT[y * 9 + x] = 7;
  const D4 = [[0, -1], [0, 1], [-1, 0], [1, 0]], DG = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const mk = f => Array.from({ length: 90 }, (_, i) => f(X(i), Y(i), i));
  const XR = mk((x, y) => D4.map(([a, b]) => { const r = []; for (let k = 1, t; (t = at(x + a * k, y + b * k)) >= 0; k++) r.push(t); return r; }));
  const XK = mk((x, y) => D4.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => at(a, b) >= 0 && pal(a, b)).map(([a, b]) => at(a, b)));
  const AF = mk((x, y) => DG.map(([a, b]) => at(x + a, y + b)).filter(t => t >= 0));
  const AP = mk((x, y, i) => AF[i].filter(t => pal(X(t), Y(t))));
  const EF = mk((x, y) => DG.map(([a, b]) => [at(x + 2 * a, y + 2 * b), at(x + a, y + b)]).filter(e => e[0] >= 0));
  const EP = mk((x, y, i) => EF[i].filter(e => (Y(e[0]) < 5) === (y < 5)));
  const XN = mk((x, y) => { const r = []; for (const [a, b] of D4) for (const s of [-1, 1]) { const t = at(x + 2 * a + s * b, y + 2 * b + s * a); if (t >= 0) r.push([t, at(x + a, y + b)]); } return r; });
  const XNR = mk(() => []); XN.forEach((l, f) => l.forEach(([t, g]) => XNR[t].push([f, g])));
  const XP = [1, -1].map(s => mk((x, y) => { const r = [at(x, y - s)]; if (s > 0 ? y < 5 : y > 4) r.push(at(x - 1, y), at(x + 1, y)); return r.filter(t => t >= 0); }));
  const XPR = XP.map(l => { const r = mk(() => []); l.forEach((a, f) => a.forEach(t => r[t].push(f))); return r; });
  const half = s => { const v = s.trim().split(/\s+/).map(Number), o = []; for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) o.push(v[y * 5 + Math.min(x, 8 - x)]); return o; };
  const PT = {
    5: half('206 208 207 213 214 206 212 209 216 233 206 208 207 214 216 206 213 213 216 216 208 211 211 214 215 208 212 212 214 215 204 209 204 212 214 198 208 204 212 212 200 208 206 212 200 194 206 204 212 200'),
    4: half('90 90 90 96 90 90 96 103 97 94 92 98 99 103 99 93 108 100 107 100 90 100 99 103 104 90 98 101 102 103 92 94 98 95 98 93 92 94 95 92 85 90 92 93 78 88 85 90 88 90'),
    6: half('100 100 96 91 90 98 98 96 92 89 97 97 96 91 92 96 99 99 98 100 96 96 96 96 100 95 96 99 96 100 96 96 96 96 96 97 96 100 99 101 96 97 98 98 98 96 96 97 99 99'),
    7: half('9 9 9 11 13 19 24 34 42 44 19 24 32 37 37 19 23 27 29 30 14 18 20 27 29 7 7 13 10 16 7 7 7 8 15 7 7 7 7 7 7 7 7 7 7 7 7 7 7 7')
  };
  const UPV = [0, 0, 42, 48, 0, 0, 0, 0];
  class Xq {
    constructor(up) {
      this.up = !!up; this.W = 9; this.H = 10; this.N = 90; this.b = new Int8Array(90); this.k = [85, 4];
      for (let i = 0; i < 90; i++) if (HT[i]) this.b[i] = (up && HT[i] !== 1 ? 8 : HT[i]) * (i > 44 ? 1 : -1);
      this.side = 1; this.maxR = 120; this.values(82, 82); this.sync();
    }
    values(red, blk) { // giá trị trung bình của quân chưa lật mỗi bên
      const T = this.T = new Int16Array(19 * 90);
      for (let p = 1; p < 10; p++) for (let i = 0; i < 90; i++) for (const s of [1, -1]) {
        const j = s > 0 ? i : 89 - i, x = X(j), y = Y(j), av = s > 0 ? red : blk; let v = 0;
        if (p === 1) v = y === 9 ? (x === 4 ? 8 : 3) : y === 8 ? -4 : -12;
        else if (p === 2) v = this.up ? UPV[2] + (y < 5 ? 8 : 0) : 20 + (x === 4 ? 3 : 0);
        else if (p === 3) v = this.up ? UPV[3] + (x > 1 && x < 7 && y < 7 ? 5 : 0) : 20 + (x === 4 ? 3 : 0);
        else if (p === 8) v = av;
        else if (p === 9) v = av + 6;
        else v = PT[p][j] + (this.up && p === 7 ? 14 : 0);
        T[(s * p + 9) * 90 + i] = s * v;
      }
    }
    sync() {
      this.sc = this.h1 = this.h2 = this.r = 0; this.st = [];
      for (let i = 0; i < 90; i++) { const p = this.b[i]; if (!p) continue; const z = i * 19 + p + 9; this.h1 ^= Z1[z]; this.h2 ^= Z2[z]; this.sc += this.T[(p + 9) * 90 + i]; if (p === 1) this.k[0] = i; if (p === -1) this.k[1] = i; }
      if (this.side < 0) { this.h1 ^= S1; this.h2 ^= S2; }
    }
    make(m, rv) {
      const b = this.b, T = this.T, f = m & 127, t = m >> 7 & 127, p = b[f], c = b[t], s = this.side;
      const q = p === 8 || p === -8 ? (rv || 9) * s : p;
      this.st.push({ m, p, c, h1: this.h1, h2: this.h2, sc: this.sc, r: this.r });
      let z = f * 19 + p + 9; this.h1 ^= Z1[z]; this.h2 ^= Z2[z]; this.sc -= T[(p + 9) * 90 + f];
      if (c) { z = t * 19 + c + 9; this.h1 ^= Z1[z]; this.h2 ^= Z2[z]; this.sc -= T[(c + 9) * 90 + t]; }
      z = t * 19 + q + 9; this.h1 ^= Z1[z] ^ S1; this.h2 ^= Z2[z] ^ S2; this.sc += T[(q + 9) * 90 + t];
      this.r = c || q !== p ? 0 : this.r + 1;
      b[f] = 0; b[t] = q; if (p === 1) this.k[0] = t; else if (p === -1) this.k[1] = t;
      this.side = -s;
    }
    undo() {
      const u = this.st.pop(), f = u.m & 127, t = u.m >> 7 & 127; this.side = -this.side;
      this.h1 = u.h1; this.h2 = u.h2; this.sc = u.sc; this.r = u.r;
      if (u.m) { this.b[f] = u.p; this.b[t] = u.c; if (u.p === 1) this.k[0] = f; else if (u.p === -1) this.k[1] = f; }
    }
    pass() { this.st.push({ m: 0, h1: this.h1, h2: this.h2, sc: this.sc, r: this.r }); this.h1 ^= S1; this.h2 ^= S2; this.side = -this.side; this.r = 0; }
    canPass() { return true; }
    ev() { return this.sc * this.side + 3; }
    gen(caps) {
      const b = this.b, s = this.side, si = s > 0 ? 0 : 1, o = [];
      const add = (f, t) => { const c = b[t]; if (c ? c * s < 0 : !caps) o.push(f | t << 7); };
      for (let f = 0; f < 90; f++) {
        let p = b[f] * s; if (p <= 0) continue; const hid = p === 8; if (hid) p = HT[f];
        if (p === 5) { for (const r of XR[f]) for (const t of r) { const c = b[t]; if (!c) { if (!caps) o.push(f | t << 7); } else { if (c * s < 0) o.push(f | t << 7); break; } } }
        else if (p === 6) { for (const r of XR[f]) { let j = 0; for (const t of r) { const c = b[t]; if (!j) { if (c) j = 1; else if (!caps) o.push(f | t << 7); } else if (c) { if (c * s < 0) o.push(f | t << 7); break; } } } }
        else if (p === 4) { for (const e of XN[f]) if (!b[e[1]]) add(f, e[0]); }
        else if (p === 7) { for (const t of XP[si][f]) add(f, t); }
        else if (p === 1) { for (const t of XK[f]) add(f, t); }
        else if (p === 2) { for (const t of (this.up && !hid ? AF : AP)[f]) add(f, t); }
        else if (p === 3) { for (const e of (this.up && !hid ? EF : EP)[f]) if (!b[e[1]]) add(f, e[0]); }
      }
      return o;
    }
    checked(s) {
      const b = this.b, k = this.k[s > 0 ? 0 : 1], e = -s;
      for (const r of XR[k]) {
        let j = 0;
        for (const t of r) {
          const c = b[t]; if (!c) continue; let q = c * e; if (q === 8) q = HT[t];
          if (!j) { if (q === 5 || (q === 1 && X(t) === X(k))) return true; j = 1; } else { if (q === 6) return true; break; }
        }
      }
      for (const n of XNR[k]) { const q = b[n[0]] * e; if ((q === 4 || (q === 8 && HT[n[0]] === 4)) && !b[n[1]]) return true; }
      for (const f of XPR[e > 0 ? 0 : 1][k]) if (b[f] * e === 7) return true;
      if (this.up) {
        for (const f of AF[k]) if (b[f] * e === 2) return true;
        for (const n of EF[k]) if (b[n[0]] * e === 3 && !b[n[1]]) return true;
      }
      return false;
    }
    val(p) { p = Math.abs(p); return [0, 900, 20, 20, 90, 200, 96, 15, 80, 80][p]; }
  }

  /* ---------- Cờ vua ---------- */
  // 1 Tốt, 2 Mã, 3 Tượng, 4 Xe, 5 Hậu, 6 Vua. Ô 0 là a8, ô 63 là h1.
  const c8 = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8 ? y * 8 + x : -1;
  const m8 = f => Array.from({ length: 64 }, (_, i) => f(i & 7, i >> 3));
  const D8 = [...D4, ...DG];
  const CR = m8((x, y) => D8.map(([a, b]) => { const r = []; for (let k = 1, t; (t = c8(x + a * k, y + b * k)) >= 0; k++) r.push(t); return r; }));
  const CK = m8((x, y) => D8.map(([a, b]) => c8(x + a, y + b)).filter(t => t >= 0));
  const CN = m8((x, y) => [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].map(([a, b]) => c8(x + a, y + b)).filter(t => t >= 0));
  const CPA = [1, -1].map(s => m8((x, y) => [c8(x - 1, y - s), c8(x + 1, y - s)].filter(t => t >= 0)));
  const CM = new Int8Array(64).fill(15); CM[56] = 13; CM[60] = 12; CM[63] = 14; CM[0] = 7; CM[4] = 3; CM[7] = 11;
  const N = s => s.trim().split(/\s+/).map(Number);
  const CT = [null,
    N('0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 22 22 0 0 0 5 -5 -8 2 2 -10 -5 5 5 10 10 -22 -22 12 10 5 0 0 0 0 0 0 0 0'),
    N('-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50'),
    N('-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 8 0 0 0 0 8 -10 -20 -10 -14 -10 -10 -14 -10 -20'),
    N('0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 4 9 9 5 0 0'),
    N('-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20'),
    N('-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 15 15 -5 -8 -8 -5 15 15 20 32 12 0 0 8 36 20')];
  const KEG = N('-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50');
  const PEG = [0, 130, 80, 50, 28, 14, 10, 0], CV = [0, 100, 320, 332, 500, 950, 0], PH = [0, 0, 1, 1, 2, 4, 0];
  const MG = new Int16Array(13 * 64), EG = new Int16Array(13 * 64);
  for (let p = 1; p < 7; p++) for (let i = 0; i < 64; i++) {
    const g = CV[p] + CT[p][i], e = p === 1 ? 105 + PEG[i >> 3] : p === 6 ? KEG[i] : CV[p] + CT[p][i];
    MG[(p + 6) * 64 + i] = g; EG[(p + 6) * 64 + i] = e; const j = i ^ 56; MG[(6 - p) * 64 + j] = -g; EG[(6 - p) * 64 + j] = -e;
  }
  class Ch {
    constructor() {
      this.W = this.H = 8; this.N = 64; this.b = new Int8Array(64); this.k = [60, 4]; this.maxR = 100;
      [4, 2, 3, 5, 6, 3, 2, 4].forEach((t, x) => { this.b[x] = -t; this.b[8 + x] = -1; this.b[48 + x] = 1; this.b[56 + x] = t; });
      this.side = 1; this.ca = 15; this.ep = -1; this.sync();
    }
    sync() {
      this.mg = this.eg = this.ph = this.h1 = this.h2 = this.r = 0; this.st = [];
      for (let i = 0; i < 64; i++) { const p = this.b[i]; if (p) { this.put(i, p, 1); if (p === 6) this.k[0] = i; if (p === -6) this.k[1] = i; } }
      this.h1 ^= C1[this.ca]; this.h2 ^= C2[this.ca];
      if (this.ep >= 0) { this.h1 ^= E1[this.ep]; this.h2 ^= E2[this.ep]; }
      if (this.side < 0) { this.h1 ^= S1; this.h2 ^= S2; }
    }
    put(i, p, d) { // d = 1 đặt quân, -1 nhấc quân
      const z = i * 19 + p + 9, j = (p + 6) * 64 + i; this.h1 ^= Z1[z]; this.h2 ^= Z2[z];
      this.mg += d * MG[j]; this.eg += d * EG[j]; this.ph += d * PH[p < 0 ? -p : p]; this.b[i] = d > 0 ? p : 0;
    }
    save(m, p, c) { this.st.push({ m, p, c, h1: this.h1, h2: this.h2, mg: this.mg, eg: this.eg, ph: this.ph, r: this.r, ca: this.ca, ep: this.ep }); }
    make(m) {
      const b = this.b, f = m & 127, t = m >> 7 & 127, pr = m >> 14, p = b[f], s = this.side, a = p * s;
      let c = b[t], cs = t; if (a === 1 && t === this.ep) { cs = t + 8 * s; c = b[cs]; }
      this.save(m, p, c);
      this.put(f, p, -1); if (c) this.put(cs, c, -1); this.put(t, pr ? pr * s : p, 1);
      if (a === 6) { this.k[s > 0 ? 0 : 1] = t; if (t - f === 2) { this.put(t + 1, 4 * s, -1); this.put(t - 1, 4 * s, 1); } else if (f - t === 2) { this.put(t - 2, 4 * s, -1); this.put(t + 1, 4 * s, 1); } }
      if (this.ep >= 0) { this.h1 ^= E1[this.ep]; this.h2 ^= E2[this.ep]; this.ep = -1; }
      const ca = this.ca & CM[f] & CM[t]; if (ca !== this.ca) { this.h1 ^= C1[ca] ^ C1[this.ca]; this.h2 ^= C2[ca] ^ C2[this.ca]; this.ca = ca; }
      if (a === 1 && Math.abs(t - f) === 16) { const e = (t + f) / 2; if (CPA[s > 0 ? 0 : 1][e].some(q => b[q] === -s)) { this.ep = e; this.h1 ^= E1[e]; this.h2 ^= E2[e]; } }
      this.r = c || a === 1 ? 0 : this.r + 1; this.side = -s; this.h1 ^= S1; this.h2 ^= S2;
    }
    undo() {
      const u = this.st.pop(), b = this.b, f = u.m & 127, t = u.m >> 7 & 127; this.side = -this.side; const s = this.side;
      this.h1 = u.h1; this.h2 = u.h2; this.mg = u.mg; this.eg = u.eg; this.ph = u.ph; this.r = u.r; this.ca = u.ca; this.ep = u.ep;
      if (!u.m) return; b[f] = u.p; b[t] = u.c;
      if (u.p * s === 1 && t === u.ep) { b[t] = 0; b[t + 8 * s] = u.c; }
      if (u.p * s === 6) { this.k[s > 0 ? 0 : 1] = f; if (t - f === 2) { b[t - 1] = 0; b[t + 1] = 4 * s; } else if (f - t === 2) { b[t + 1] = 0; b[t - 2] = 4 * s; } }
    }
    pass() { this.save(0, 0, 0); if (this.ep >= 0) { this.h1 ^= E1[this.ep]; this.h2 ^= E2[this.ep]; this.ep = -1; } this.side = -this.side; this.h1 ^= S1; this.h2 ^= S2; this.r = 0; }
    canPass() { for (let i = 0; i < 64; i++) { const a = this.b[i] * this.side; if (a > 1 && a < 6) return true; } return false; }
    ev() {
      const ph = Math.min(24, this.ph); let v = (this.mg * ph + this.eg * (24 - ph)) / 24;
      if (ph < 10 && Math.abs(v) > 250) { // tàn cuộc thắng: ép vua đối phương ra góc
        const w = v > 0 ? 1 : -1, [a, d] = w > 0 ? this.k : [this.k[1], this.k[0]], x = d & 7, y = d >> 3;
        v += w * (10 * (Math.max(3 - x, x - 4) + Math.max(3 - y, y - 4)) + 5 * (14 - Math.abs((a & 7) - x) - Math.abs((a >> 3) - y)));
      }
      return (v * this.side + 8) | 0;
    }
    att(k, e) { // bên e có đánh vào ô k không
      const b = this.b;
      for (const f of CPA[e > 0 ? 1 : 0][k]) if (b[f] === e) return true;
      for (const f of CN[k]) if (b[f] === 2 * e) return true;
      for (const f of CK[k]) if (b[f] === 6 * e) return true;
      const R = CR[k]; for (let d = 0; d < 8; d++) for (const t of R[d]) { const c = b[t] * e; if (!c) continue; if (c === 5 || c === (d < 4 ? 4 : 3)) return true; break; }
      return false;
    }
    checked(s) { return this.att(this.k[s > 0 ? 0 : 1], -s); }
    gen(caps) {
      const b = this.b, s = this.side, o = [], pa = CPA[s > 0 ? 0 : 1];
      for (let f = 0; f < 64; f++) {
        const p = b[f] * s; if (p <= 0) continue;
        if (p === 1) {
          const last = s > 0 ? 1 : 6, y = f >> 3, P = t => { if (y === last) o.push(f | t << 7 | 5 << 14, f | t << 7 | 2 << 14, f | t << 7 | 4 << 14, f | t << 7 | 3 << 14); else o.push(f | t << 7); };
          for (const t of pa[f]) if (b[t] * s < 0 || t === this.ep) P(t);
          const t = f - 8 * s; if (!b[t] && (!caps || y === last)) { P(t); if (!caps && y === (s > 0 ? 6 : 1) && !b[t - 8 * s]) o.push(f | (t - 8 * s) << 7); }
        } else if (p === 2 || p === 6) {
          for (const t of (p === 2 ? CN : CK)[f]) { const c = b[t] * s; if (c < 0 || (!c && !caps)) o.push(f | t << 7); }
          if (p === 6 && !caps) {
            const q = s > 0 ? 1 : 4;
            if (this.ca & q && !b[f + 1] && !b[f + 2] && !this.att(f, -s) && !this.att(f + 1, -s)) o.push(f | (f + 2) << 7);
            if (this.ca & 2 * q && !b[f - 1] && !b[f - 2] && !b[f - 3] && !this.att(f, -s) && !this.att(f - 1, -s)) o.push(f | (f - 2) << 7);
          }
        } else for (let d = p === 3 ? 4 : 0, e = p === 4 ? 4 : 8; d < e; d++) for (const t of CR[f][d]) { const c = b[t] * s; if (!c) { if (!caps) o.push(f | t << 7); } else { if (c < 0) o.push(f | t << 7); break; } }
      }
      return o;
    }
    val(p) { return CV[Math.abs(p)] || 5000; }
  }

  const make = g => g === 'vua' ? new Ch() : new Xq(g === 'up');
  const legal = pos => pos.gen().filter(m => { const s = pos.side; pos.make(m); const ok = !pos.checked(s); pos.undo(); return ok; });

  /* ---------- Tìm nước ---------- */
  const TB = 1 << 20, TK = new Int32Array(TB), TM = new Int32Array(TB), TS = new Int16Array(TB), TD = new Int8Array(TB), TF = new Int8Array(TB);
  function search(pos, opt) {
    const chess = pos.N === 64, U = chess ? 100 : 22, end = Date.now() + opt.t, kil = [], hist = new Int32Array(2 * 128 * 128), cks = [];
    let nodes = 0; TK.fill(0); TF.fill(0);
    const tick = () => { if (!(++nodes & 1023) && Date.now() > end) throw tick; };
    const order = (l, tm, ply) => {
      const b = pos.b, k = kil[ply] || [], si = pos.side > 0 ? 0 : 16384;
      const w = l.map(m => { const c = b[m >> 7 & 127]; return m === tm ? 1e9 : c ? 1e8 + pos.val(c) * 64 - pos.val(b[m & 127]) : m >> 14 ? 9e7 + (m >> 14) : m === k[0] ? 8e7 : m === k[1] ? 7e7 : hist[si + (m & 16383)]; });
      return l.map((m, i) => i).sort((a, c) => w[c] - w[a]).map(i => l[i]);
    };
    const qs = (a, b, ply) => {
      tick(); let v = pos.ev(); if (v >= b || ply > 60) return v; if (v > a) a = v;
      const s = pos.side;
      for (const m of order(pos.gen(true), 0, 99)) {
        const c = pos.b[m >> 7 & 127]; if (c && !(m >> 14) && v + pos.val(c) + 2 * U < a) continue;
        pos.make(m); if (pos.checked(s)) { pos.undo(); continue; }
        const x = -qs(-b, -a, ply + 1); pos.undo();
        if (x >= b) return x; if (x > v) v = x; if (x > a) a = x;
      }
      return v;
    };
    const ab = (d, a, b, ply, nul) => {
      tick(); const s = pos.side, ck = cks[ply] = pos.checked(s), st = pos.st;
      if (ply) {
        if (pos.r >= pos.maxR) return 0;
        for (let i = st.length - 2, e = st.length - pos.r; i >= e && i >= 0; i -= 2) if (st[i].h1 === pos.h1 && st[i].h2 === pos.h2) return chess ? 0 : ck ? 150 : cks[ply - 1] ? -150 : 0;
      }
      if (ck && ply < 40) d++;
      if (d <= 0) return opt.noq ? pos.ev() : qs(a, b, ply);
      const ix = pos.h1 & TB - 1; let tm = 0;
      if (TF[ix] && TK[ix] === pos.h2) {
        tm = TM[ix]; let v = TS[ix]; if (v > MATE - 200) v -= ply; else if (v < 200 - MATE) v += ply;
        if (ply && TD[ix] >= d && (TF[ix] === 1 || (TF[ix] === 2 ? v >= b : v <= a))) return v;
      }
      if (nul && !ck && d >= 3 && ply && pos.ev() >= b && b < MATE - 200 && pos.canPass()) {
        pos.pass(); const v = -ab(d - 3, -b, -b + 1, ply + 1, false); pos.undo(); if (v >= b) return v > MATE - 200 ? b : v;
      }
      let best = -MATE * 2, bm = 0, n = 0; const a0 = a;
      for (const m of order(pos.gen(), tm, ply)) {
        const quiet = !pos.b[m >> 7 & 127] && !(m >> 14);
        pos.make(m); if (pos.checked(s)) { pos.undo(); continue; } n++;
        let v;
        {
          if (n === 1) v = -ab(d - 1, -b, -a, ply + 1, true);
          else {
            const rd = d >= 3 && n > 4 && quiet && !ck ? (n > 14 && d > 4 ? 2 : 1) : 0;
            v = -ab(d - 1 - rd, -a - 1, -a, ply + 1, true);
            if (v > a && rd) v = -ab(d - 1, -a - 1, -a, ply + 1, true);
            if (v > a && v < b) v = -ab(d - 1, -b, -a, ply + 1, true);
          }
        }
        pos.undo();
        if (v > best) { best = v; bm = m; } if (v > a) a = v;
        if (a >= b) { if (quiet) { const k = kil[ply] || (kil[ply] = [0, 0]); if (k[0] !== m) { k[1] = k[0]; k[0] = m; } hist[(s > 0 ? 0 : 16384) + (m & 16383)] += d * d; } break; }
      }
      if (!n) return ck || !chess ? ply - MATE : 0;
      TK[ix] = pos.h2; TM[ix] = bm; TD[ix] = d; TF[ix] = best >= b ? 2 : best > a0 ? 1 : 3;
      TS[ix] = best > MATE - 200 ? best + ply : best < 200 - MATE ? best - ply : best;
      return best;
    };
    let root = legal(pos), best = root[0], score = 0, depth = 0, len = pos.st.length;
    if (root.length < 2) return { m: best || 0, score, depth };
    if (opt.noise) for (let i = root.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [root[i], root[j]] = [root[j], root[i]]; }
    const nz = new Map(root.map(m => [m, (opt.noise || 0) * U * Math.random()]));
    try {
      for (let d = 1; d <= opt.d; d++) {
        const sc = new Map(); let a = -MATE * 2, bm = 0, bv = -MATE * 2;
        for (const m of root) {
          pos.make(m); let v;
          if (opt.noise) v = -ab(d - 1, -MATE * 2, MATE * 2, 1, true) + nz.get(m);
          else if (!bm) v = -ab(d - 1, -MATE * 2, -a, 1, true);
          else { v = -ab(d - 1, -a - 1, -a, 1, true); if (v > a) v = -ab(d - 1, -MATE * 2, -a, 1, true); }
          pos.undo(); sc.set(m, v);
          if (v > bv) { bv = v; bm = m; if (!opt.noise) { best = m; score = v; } } if (v > a) a = v;
        }
        best = bm; score = bv; depth = d;
        root = opt.noise ? root.sort((x, y) => sc.get(y) - sc.get(x)) : [bm, ...root.filter(m => m !== bm)];
        if (Math.abs(bv) > MATE - 200) break;
        if (!opt.noise && Date.now() > end - opt.t * .5) break;
      }
    } catch (e) { if (e !== tick) throw e; while (pos.st.length > len) pos.undo(); }
    return { m: best, score, depth, nodes };
  }
  const LV = [null, { d: 1, t: 1000, noise: 2.6, noq: true }, { d: 2, t: 1500, noise: .7 }, { d: 3, t: 2000, noise: .2 }, { d: 7, t: 1300 }, { d: 40, t: 4000 }];
  // job: {game, moves:[[nước, quân lật ra]], avg:[đỏ, đen], level}. Không bao giờ gửi danh tính quân úp cho máy.
  function think(job) {
    const pos = make(job.game); if (job.avg) { pos.values(job.avg[0], job.avg[1]); pos.sync(); }
    for (const [m, rv] of job.moves) pos.make(m, rv);
    const early = job.level > 3 && job.moves.length < 4;
    return search(pos, early ? { d: 4, t: 2000, noise: .15 } : LV[job.level]);
  }
  return { make, legal, think, search, HT, MATE };
}
