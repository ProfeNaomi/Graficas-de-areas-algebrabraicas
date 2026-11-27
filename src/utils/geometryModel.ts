import {
  Poly,
  addPoly,
  evalPoly,
  extractVariables,
  mulPoly,
  parsePoly,
  polyToPlain,
  polyToTex,
  productDisplayTex,
  subPoly,
} from './algebra';
import { AxisConfig } from '../data/presets';

export interface ResolvedSegment {
  id: string;
  rawExpr: string;
  poly: Poly;
  tex: string;
  plain: string;
  numericVal: number;
  visualSize: number; // Garantizado > 0 para renderizado SVG seguro
  isInvalidSize: boolean; // True si numericVal <= 0 (ej: corte mayor o igual al total)
  isRemainder: boolean; // True si fue deducido mediante Total - Cortes
}

export interface ResolvedAxis {
  mode: 'sum' | 'cut';
  segments: ResolvedSegment[];
  totalPoly: Poly;
  totalTex: string;
  totalPlain: string;
  totalNumeric: number;
  cutsSumPoly: Poly;
  hasInvalidSegment: boolean;
}

export interface CellData {
  key: string;
  row: number;
  col: number;
  wSeg: ResolvedSegment;
  hSeg: ResolvedSegment;
  productTex: string;
  areaPoly: Poly;
  areaTex: string;
  areaPlain: string;
  numericArea: number;
  painted: boolean;
  colorIndex: number;
}

export interface ContiguousBlock {
  basePoly: Poly;
  heightPoly: Poly;
  productTex: string;
}

export interface GeometryModel {
  horiz: ResolvedAxis;
  vert: ResolvedAxis;
  cells: CellData[];
  grid: CellData[][];
  paintedCells: CellData[];
  unpaintedCells: CellData[];
  totalAreaPoly: Poly;
  paintedSumPoly: Poly;
  unpaintedSumPoly: Poly;
  paintedSubPoly: Poly; // Total - unpaintedSum (siempre igual a paintedSumPoly)
  contiguousPaintedBlock: ContiguousBlock | null;
  variables: string[];
  hasGeometryWarning: boolean;
}

export function resolveAxis(config: AxisConfig, varValues: Record<string, number>): ResolvedAxis {
  if (config.mode === 'sum') {
    const safeInputs =
      config.segments.length > 0 ? config.segments : [{ id: 'fallback', expr: 'x' }];

    const segments: ResolvedSegment[] = safeInputs.map((seg) => {
      const poly = parsePoly(seg.expr || '0');
      const num = evalPoly(poly, varValues);
      return {
        id: seg.id,
        rawExpr: seg.expr,
        poly,
        tex: polyToTex(poly),
        plain: polyToPlain(poly),
        numericVal: num,
        visualSize: Math.max(num, 0.8),
        isInvalidSize: num <= 0,
        isRemainder: false,
      };
    });

    const totalPoly = segments.reduce((acc, s) => addPoly(acc, s.poly), [] as Poly);
    const totalNumeric = segments.reduce((acc, s) => acc + s.numericVal, 0);

    return {
      mode: 'sum',
      segments,
      totalPoly,
      totalTex: polyToTex(totalPoly),
      totalPlain: polyToPlain(totalPoly),
      totalNumeric: Math.round(totalNumeric * 1000) / 1000,
      cutsSumPoly: [],
      hasInvalidSegment: segments.some((s) => s.isInvalidSize),
    };
  }

  // Modo 'cut': Segmento completo con corte(s) -> el resto se deduce por resta
  const totalPoly = parsePoly(config.totalExpr || 'x');
  const cutSegments: ResolvedSegment[] = config.cuts.map((cut) => {
    const poly = parsePoly(cut.expr || '0');
    const num = evalPoly(poly, varValues);
    return {
      id: cut.id,
      rawExpr: cut.expr,
      poly,
      tex: polyToTex(poly),
      plain: polyToPlain(poly),
      numericVal: num,
      visualSize: Math.max(num, 0.8),
      isInvalidSize: num <= 0,
      isRemainder: false,
    };
  });

  const cutsSumPoly = cutSegments.reduce((acc, s) => addPoly(acc, s.poly), [] as Poly);
  const remPoly = subPoly(totalPoly, cutsSumPoly);
  const remNum = evalPoly(remPoly, varValues);

  const remainderSeg: ResolvedSegment = {
    id: 'remainder',
    rawExpr: polyToPlain(remPoly),
    poly: remPoly,
    tex: polyToTex(remPoly),
    plain: polyToPlain(remPoly),
    numericVal: remNum,
    visualSize: Math.max(remNum, 0.8),
    isInvalidSize: remNum <= 0,
    isRemainder: true,
  };

  const orderedSegments =
    config.cuts.length === 0
      ? [remainderSeg]
      : config.remainderPos === 'start'
      ? [remainderSeg, ...cutSegments]
      : [...cutSegments, remainderSeg];

  const totalNumeric = evalPoly(totalPoly, varValues);

  return {
    mode: 'cut',
    segments: orderedSegments,
    totalPoly,
    totalTex: polyToTex(totalPoly),
    totalPlain: polyToPlain(totalPoly),
    totalNumeric: Math.round(totalNumeric * 1000) / 1000,
    cutsSumPoly,
    hasInvalidSegment: orderedSegments.some((s) => s.isInvalidSize),
  };
}

function classifyColorIndex(wSeg: ResolvedSegment, hSeg: ResolvedSegment, r: number, c: number): number {
  if (wSeg.isRemainder && hSeg.isRemainder) return 3; // Violeta especial para (x - b)^2
  if (wSeg.tex === hSeg.tex && r === 0 && c === 0) return 0; // Indigo principal (ej: x^2)
  if (wSeg.tex === hSeg.tex) return 2; // Ámbar/esmeralda para cuadrados secundarios (ej: b^2)
  if ((r + c) % 2 === 1) return 1; // Celeste/teal para rectángulos cruzados (ej: bx, ax)
  return 4;
}

export function buildGeometryModel(
  horizConfig: AxisConfig,
  vertConfig: AxisConfig,
  paintedSet: Set<string>,
  varValues: Record<string, number>
): GeometryModel {
  // Primero extraemos todas las variables presentes para asegurar valores por defecto
  const rawPolys: Poly[] = [];
  if (horizConfig.mode === 'sum') {
    horizConfig.segments.forEach((s) => rawPolys.push(parsePoly(s.expr)));
  } else {
    rawPolys.push(parsePoly(horizConfig.totalExpr));
    horizConfig.cuts.forEach((c) => rawPolys.push(parsePoly(c.expr)));
  }
  if (vertConfig.mode === 'sum') {
    vertConfig.segments.forEach((s) => rawPolys.push(parsePoly(s.expr)));
  } else {
    rawPolys.push(parsePoly(vertConfig.totalExpr));
    vertConfig.cuts.forEach((c) => rawPolys.push(parsePoly(c.expr)));
  }

  const variables = extractVariables(rawPolys);
  const mergedVars: Record<string, number> = { x: 9, y: 7, z: 6, a: 5, b: 3, c: 2, ...varValues };

  const horiz = resolveAxis(horizConfig, mergedVars);
  const vert = resolveAxis(vertConfig, mergedVars);

  const grid: CellData[][] = [];
  const cells: CellData[] = [];

  for (let r = 0; r < vert.segments.length; r++) {
    const rowArr: CellData[] = [];
    for (let c = 0; c < horiz.segments.length; c++) {
      const wSeg = horiz.segments[c];
      const hSeg = vert.segments[r];
      const key = `${r}-${c}`;
      const areaPoly = mulPoly(wSeg.poly, hSeg.poly);
      const cell: CellData = {
        key,
        row: r,
        col: c,
        wSeg,
        hSeg,
        productTex: productDisplayTex(wSeg.poly, hSeg.poly),
        areaPoly,
        areaTex: polyToTex(areaPoly),
        areaPlain: polyToPlain(areaPoly),
        numericArea: Math.round(wSeg.numericVal * hSeg.numericVal * 1000) / 1000,
        painted: paintedSet.has(key),
        colorIndex: classifyColorIndex(wSeg, hSeg, r, c),
      };
      rowArr.push(cell);
      cells.push(cell);
    }
    grid.push(rowArr);
  }

  const paintedCells = cells.filter((c) => c.painted);
  const unpaintedCells = cells.filter((c) => !c.painted);

  const totalAreaPoly = mulPoly(horiz.totalPoly, vert.totalPoly);
  const paintedSumPoly = paintedCells.reduce((acc, c) => addPoly(acc, c.areaPoly), [] as Poly);
  const unpaintedSumPoly = unpaintedCells.reduce((acc, c) => addPoly(acc, c.areaPoly), [] as Poly);
  const paintedSubPoly = subPoly(totalAreaPoly, unpaintedSumPoly);

  // Detectar si las celdas pintadas forman un único bloque rectangular contiguo
  let contiguousPaintedBlock: ContiguousBlock | null = null;
  if (paintedCells.length > 0) {
    const rows = Array.from(new Set(paintedCells.map((c) => c.row))).sort((a, b) => a - b);
    const cols = Array.from(new Set(paintedCells.map((c) => c.col))).sort((a, b) => a - b);
    const rowsContiguous = rows[rows.length - 1] - rows[0] + 1 === rows.length;
    const colsContiguous = cols[cols.length - 1] - cols[0] + 1 === cols.length;
    if (rowsContiguous && colsContiguous && paintedCells.length === rows.length * cols.length) {
      const basePoly = cols.reduce((acc, colIdx) => addPoly(acc, horiz.segments[colIdx].poly), [] as Poly);
      const heightPoly = rows.reduce((acc, rowIdx) => addPoly(acc, vert.segments[rowIdx].poly), [] as Poly);
      contiguousPaintedBlock = {
        basePoly,
        heightPoly,
        productTex: productDisplayTex(basePoly, heightPoly),
      };
    }
  }

  return {
    horiz,
    vert,
    cells,
    grid,
    paintedCells,
    unpaintedCells,
    totalAreaPoly,
    paintedSumPoly,
    unpaintedSumPoly,
    paintedSubPoly,
    contiguousPaintedBlock,
    variables,
    hasGeometryWarning: horiz.hasInvalidSegment || vert.hasInvalidSegment,
  };
}
