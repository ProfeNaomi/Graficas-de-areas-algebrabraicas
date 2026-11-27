// Motor simbólico multivariable para Álgebra de Áreas y Productos Notables

export interface Monomial {
  coeff: number;
  vars: Record<string, number>; // ej: { b: 1, x: 1 } -> bx
}

export type Poly = Monomial[];

const PRIMARY_VARS = ['x', 'y', 'z'];

function cleanCoeff(n: number): number {
  const rounded = Math.round(n * 1e9) / 1e9;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function monomialKey(vars: Record<string, number>): string {
  const entries = Object.entries(vars)
    .filter(([, exp]) => exp !== 0)
    .sort(([a], [b]) => a.localeCompare(b));
  return entries.map(([v, e]) => `${v}^${e}`).join('*');
}

function compareMonomials(a: Monomial, b: Monomial): number {
  // 1. Mayor grado en variables principales (x, y, z) primero (ej: x^2 antes que bx antes que b^2)
  for (const pv of PRIMARY_VARS) {
    const da = a.vars[pv] || 0;
    const db = b.vars[pv] || 0;
    if (da !== db) return db - da;
  }

  // 2. Mayor grado total primero
  const degA = Object.values(a.vars).reduce((s, e) => s + e, 0);
  const degB = Object.values(b.vars).reduce((s, e) => s + e, 0);
  if (degA !== degB) return degB - degA;

  // 3. Orden alfabético de variables (ej: a^2 antes que ab antes que b^2)
  const keys = Array.from(new Set([...Object.keys(a.vars), ...Object.keys(b.vars)])).sort();
  for (const k of keys) {
    const ea = a.vars[k] || 0;
    const eb = b.vars[k] || 0;
    if (ea !== eb) return eb - ea;
  }
  return 0;
}

export function normalizePoly(terms: Monomial[]): Poly {
  const map = new Map<string, Monomial>();
  for (const t of terms) {
    const c = cleanCoeff(t.coeff);
    if (c === 0) continue;
    const cleanedVars: Record<string, number> = {};
    for (const [v, e] of Object.entries(t.vars)) {
      if (e !== 0) cleanedVars[v] = e;
    }
    const key = monomialKey(cleanedVars);
    const existing = map.get(key);
    if (existing) {
      existing.coeff = cleanCoeff(existing.coeff + c);
    } else {
      map.set(key, { coeff: c, vars: cleanedVars });
    }
  }
  return Array.from(map.values())
    .filter((m) => cleanCoeff(m.coeff) !== 0)
    .sort(compareMonomials);
}

export function zeroPoly(): Poly {
  return [];
}

export function constPoly(n: number): Poly {
  return normalizePoly([{ coeff: n, vars: {} }]);
}

export function varPoly(name: string): Poly {
  return normalizePoly([{ coeff: 1, vars: { [name]: 1 } }]);
}

export function addPoly(a: Poly, b: Poly): Poly {
  return normalizePoly([...a, ...b]);
}

export function negPoly(a: Poly): Poly {
  return a.map((m) => ({ coeff: -m.coeff, vars: { ...m.vars } }));
}

export function subPoly(a: Poly, b: Poly): Poly {
  return addPoly(a, negPoly(b));
}

export function mulPoly(a: Poly, b: Poly): Poly {
  const result: Monomial[] = [];
  for (const ma of a) {
    for (const mb of b) {
      const vars: Record<string, number> = { ...ma.vars };
      for (const [v, e] of Object.entries(mb.vars)) {
        vars[v] = (vars[v] || 0) + e;
      }
      result.push({ coeff: ma.coeff * mb.coeff, vars });
    }
  }
  return normalizePoly(result);
}

export function powPoly(base: Poly, exp: number): Poly {
  if (exp <= 0) return constPoly(1);
  let acc = constPoly(1);
  for (let i = 0; i < exp; i++) {
    acc = mulPoly(acc, base);
  }
  return acc;
}

export function equalPoly(a: Poly, b: Poly): boolean {
  return subPoly(a, b).length === 0;
}

// Parser recursivo descendente para expresiones como "x", "2x", "x - b", "2(x+a)", "x^2"
type Token =
  | { type: 'num'; val: number }
  | { type: 'var'; val: string }
  | { type: 'op'; val: '+' | '-' | '*' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenize(raw: string): Token[] {
  const s = raw
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/[·×]/g, '*')
    .replace(/−/g, '-')
    .trim();

  const tokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i++];
      }
      const val = parseFloat(numStr);
      if (!Number.isNaN(val)) tokens.push({ type: 'num', val });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      tokens.push({ type: 'var', val: ch.toLowerCase() });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '^') {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    i++;
  }
  return tokens;
}

export function parsePoly(raw: string): Poly {
  if (!raw || !raw.trim()) return zeroPoly();
  const tokens = tokenize(raw);
  if (tokens.length === 0) return zeroPoly();

  let pos = 0;

  function peek(): Token | undefined {
    return tokens[pos];
  }

  function parseExpr(): Poly {
    let left = parseTerm();
    while (pos < tokens.length) {
      const t = peek();
      if (t?.type === 'op' && (t.val === '+' || t.val === '-')) {
        pos++;
        // Si el usuario está a mitad de escribir "x - ", ignoramos el operador colgante
        if (pos >= tokens.length || peek()?.type === 'rparen') break;
        const right = parseTerm();
        left = t.val === '+' ? addPoly(left, right) : subPoly(left, right);
      } else {
        break;
      }
    }
    return left;
  }

  function canStartImplicitFactor(t: Token | undefined): boolean {
    if (!t) return false;
    return t.type === 'var' || t.type === 'lparen' || t.type === 'num';
  }

  function parseTerm(): Poly {
    let left = parseFactor();
    while (pos < tokens.length) {
      const t = peek();
      if (t?.type === 'op' && t.val === '*') {
        pos++;
        if (pos >= tokens.length) break;
        left = mulPoly(left, parseFactor());
      } else if (canStartImplicitFactor(t)) {
        left = mulPoly(left, parseFactor());
      } else {
        break;
      }
    }
    return left;
  }

  function parseFactor(): Poly {
    const t = peek();
    if (t?.type === 'op' && (t.val === '+' || t.val === '-')) {
      pos++;
      const inner = parseFactor();
      return t.val === '-' ? negPoly(inner) : inner;
    }
    let base = parsePrimary();
    const next = peek();
    if (next?.type === 'op' && next.val === '^') {
      pos++;
      const expTok = peek();
      if (expTok?.type === 'num') {
        pos++;
        const exp = Math.max(0, Math.min(6, Math.round(expTok.val)));
        base = powPoly(base, exp);
      }
    }
    return base;
  }

  function parsePrimary(): Poly {
    const t = peek();
    if (!t) return constPoly(0);
    if (t.type === 'num') {
      pos++;
      return constPoly(t.val);
    }
    if (t.type === 'var') {
      pos++;
      return varPoly(t.val);
    }
    if (t.type === 'lparen') {
      pos++;
      const inner = parseExpr();
      if (peek()?.type === 'rparen') pos++;
      return inner;
    }
    pos++;
    return constPoly(0);
  }

  return parseExpr();
}

export function extractVariables(polys: Poly[]): string[] {
  const set = new Set<string>();
  for (const p of polys) {
    for (const m of p) {
      for (const [v, e] of Object.entries(m.vars)) {
        if (e !== 0) set.add(v);
      }
    }
  }
  return Array.from(set).sort((a, b) => {
    const ia = PRIMARY_VARS.indexOf(a);
    const ib = PRIMARY_VARS.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });
}

export function evalPoly(p: Poly, values: Record<string, number>): number {
  let sum = 0;
  for (const m of p) {
    let prod = m.coeff;
    for (const [v, e] of Object.entries(m.vars)) {
      const val = values[v] ?? 1;
      prod *= Math.pow(val, e);
    }
    sum += prod;
  }
  return Math.round(sum * 1e6) / 1e6;
}

function formatNumber(n: number): string {
  const abs = Math.abs(n);
  return Number.isInteger(abs) ? String(abs) : abs.toFixed(2).replace(/\.?0+$/, '');
}

export function monomialToTex(m: Monomial, includeLeadingPlus = false): string {
  const isNeg = m.coeff < 0;
  const absCoeff = Math.abs(m.coeff);
  const varEntries = Object.entries(m.vars)
    .filter(([, e]) => e !== 0)
    .sort(([a], [b]) => {
      // Orden agradable: parámetros (a, b, c) antes de x, y, z -> ej: 2bx, ax, bx, ab
      const pa = PRIMARY_VARS.includes(a) ? 1 : 0;
      const pb = PRIMARY_VARS.includes(b) ? 1 : 0;
      if (pa !== pb) return pa - pb;
      return a.localeCompare(b);
    });

  const hasVars = varEntries.length > 0;
  const coeffStr = !hasVars || absCoeff !== 1 ? formatNumber(absCoeff) : '';
  const varsStr = varEntries
    .map(([v, e]) => (e === 1 ? v : `${v}^{${e}}`))
    .join('');

  const sign = isNeg ? '- ' : includeLeadingPlus ? '+ ' : '';
  return `${sign}${coeffStr}${varsStr}`;
}

export function polyToTex(p: Poly): string {
  if (p.length === 0) return '0';
  return p.map((m, idx) => monomialToTex(m, idx > 0)).join(' ');
}

export function polyToPlain(p: Poly): string {
  if (p.length === 0) return '0';
  return p
    .map((m, idx) => {
      const tex = monomialToTex(m, idx > 0);
      return tex
        .replace(/\^\{2\}/g, '²')
        .replace(/\^\{3\}/g, '³')
        .replace(/\^\{(\d+)\}/g, '^$1');
    })
    .join(' ');
}

// Envuelve en paréntesis si tiene más de 1 término o es negativo al multiplicar
export function factorToTex(p: Poly): string {
  if (p.length === 0) return '0';
  if (p.length > 1 || p[0].coeff < 0) {
    return `(${polyToTex(p)})`;
  }
  return polyToTex(p);
}

export function productDisplayTex(w: Poly, h: Poly): string {
  if (equalPoly(w, h)) {
    // Ej: x^2, b^2, o (x - b)^2
    if (w.length === 1 && w[0].coeff === 1 && Object.keys(w[0].vars).length === 1) {
      return polyToTex(mulPoly(w, h));
    }
    return `${factorToTex(w)}^{2}`;
  }
  const wSimple = w.length === 1 && w[0].coeff > 0;
  const hSimple = h.length === 1 && h[0].coeff > 0;
  if (wSimple && hSimple) {
    return `${polyToTex(w)} \\cdot ${polyToTex(h)}`;
  }
  return `${factorToTex(w)}${factorToTex(h)}`;
}

// Identifica si el resultado corresponde a un Producto Notable clásico para mostrar una insignia pedagógica
export function detectNotableProduct(wTotal: Poly, hTotal: Poly, area: Poly): string | null {
  if (area.length === 0) return null;
  if (equalPoly(wTotal, hTotal) && wTotal.length === 2) {
    const hasNeg = wTotal.some((m) => m.coeff < 0);
    return hasNeg ? 'Cuadrado de binomio (resta)' : 'Cuadrado de binomio (suma)';
  }
  if (wTotal.length === 2 && hTotal.length === 2) {
    // Suma por su diferencia: (A + B)(A - B) = A^2 - B^2
    const sum = addPoly(wTotal, hTotal);
    const diff = subPoly(wTotal, hTotal);
    if ((sum.length === 1 && diff.length === 1) && area.length === 2) {
      return 'Suma por su diferencia';
    }
    return 'Producto de dos binomios';
  }
  return null;
}
