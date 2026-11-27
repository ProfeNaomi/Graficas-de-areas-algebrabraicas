export type AxisMode = 'sum' | 'cut';

export interface AxisSegmentInput {
  id: string;
  expr: string;
}

export interface AxisConfig {
  mode: AxisMode;
  // Modo 'sum': lista de tramos que se suman (ej: ["x", "b"] -> total x + b; o ["x"] sin cortes)
  segments: AxisSegmentInput[];
  // Modo 'cut': medida total (ej: "x") y cortes conocidos (ej: ["b"]), calculando el resto automáticamente (x - b)
  totalExpr: string;
  cuts: AxisSegmentInput[];
  // Posición del tramo sobrante en modo 'cut': 'end' (abajo/derecha, como Fig. A) o 'start' (arriba/izquierda, como Fig. C)
  remainderPos: 'start' | 'end';
}

export interface PresetConfig {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  formulaHint: string;
  horiz: AxisConfig;
  vert: AxisConfig;
  // Claves "row-col" pintadas
  paintedCells: string[];
  defaultVars: Record<string, number>;
}

export const PRESETS: PresetConfig[] = [
  {
    id: 'fig-a-cuadrado-resta',
    badge: 'PAES Fig. A',
    title: 'Cuadrado de Binomio con Corte (x − b)²',
    subtitle: 'Lado total x con corte b; se pinta el cuadrado restante',
    formulaHint: '(x - b)^2 = x^2 - 2bx + b^2',
    horiz: {
      mode: 'cut',
      segments: [
        { id: 'h1', expr: 'b' },
        { id: 'h2', expr: 'x - b' },
      ],
      totalExpr: 'x',
      cuts: [{ id: 'hc1', expr: 'b' }],
      remainderPos: 'end',
    },
    vert: {
      mode: 'cut',
      segments: [
        { id: 'v1', expr: 'b' },
        { id: 'v2', expr: 'x - b' },
      ],
      totalExpr: 'x',
      cuts: [{ id: 'vc1', expr: 'b' }],
      remainderPos: 'end',
    },
    paintedCells: ['1-1'],
    defaultVars: { x: 10, b: 4, a: 6 },
  },
  {
    id: 'fig-b-l-shape',
    badge: 'PAES Fig. B',
    title: 'Cuadrado (x + b)² menos esquina b²',
    subtitle: 'Tres regiones pintadas y una esquina sin pintar',
    formulaHint: '(x + b)^2 - b^2 = x^2 + 2bx',
    horiz: {
      mode: 'sum',
      segments: [
        { id: 'h1', expr: 'x' },
        { id: 'h2', expr: 'b' },
      ],
      totalExpr: 'x + b',
      cuts: [{ id: 'hc1', expr: 'x' }],
      remainderPos: 'end',
    },
    vert: {
      mode: 'sum',
      segments: [
        { id: 'v1', expr: 'x' },
        { id: 'v2', expr: 'b' },
      ],
      totalExpr: 'x + b',
      cuts: [{ id: 'vc1', expr: 'x' }],
      remainderPos: 'end',
    },
    paintedCells: ['0-0', '0-1', '1-0'],
    defaultVars: { x: 7, b: 4, a: 5 },
  },
  {
    id: 'fig-c-suma-diferencia',
    badge: 'PAES Fig. C',
    title: 'Suma por su Diferencia (x + b)(x − b)',
    subtitle: 'Base (x + b) y altura total x con recorte inferior b',
    formulaHint: '(x + b)(x - b) = x^2 - b^2',
    horiz: {
      mode: 'sum',
      segments: [
        { id: 'h1', expr: 'x' },
        { id: 'h2', expr: 'b' },
      ],
      totalExpr: 'x + b',
      cuts: [{ id: 'hc1', expr: 'x' }],
      remainderPos: 'end',
    },
    vert: {
      mode: 'cut',
      segments: [
        { id: 'v1', expr: 'x - b' },
        { id: 'v2', expr: 'b' },
      ],
      totalExpr: 'x',
      cuts: [{ id: 'vc1', expr: 'b' }],
      remainderPos: 'start',
    },
    paintedCells: ['0-0', '0-1'],
    defaultVars: { x: 9, b: 4, a: 5 },
  },
  {
    id: 'fig-d-termino-comun',
    badge: 'PAES Fig. D',
    title: 'Binomios con Término Común (x + a)(x + b)',
    subtitle: 'Cuatro regiones pintadas: x², ax, bx y ab',
    formulaHint: 'x^2 + (a + b)x + ab',
    horiz: {
      mode: 'sum',
      segments: [
        { id: 'h1', expr: 'x' },
        { id: 'h2', expr: 'a' },
      ],
      totalExpr: 'x + a',
      cuts: [{ id: 'hc1', expr: 'x' }],
      remainderPos: 'end',
    },
    vert: {
      mode: 'sum',
      segments: [
        { id: 'v1', expr: 'x' },
        { id: 'v2', expr: 'b' },
      ],
      totalExpr: 'x + b',
      cuts: [{ id: 'vc1', expr: 'x' }],
      remainderPos: 'end',
    },
    paintedCells: ['0-0', '0-1', '1-0', '1-1'],
    defaultVars: { x: 6, a: 8, b: 4 },
  },
  {
    id: 'cuadrado-suma',
    badge: 'Clásico',
    title: 'Cuadrado de Binomio Suma (x + b)²',
    subtitle: 'Visualización completa de x² + 2bx + b²',
    formulaHint: '(x + b)^2 = x^2 + 2bx + b^2',
    horiz: {
      mode: 'sum',
      segments: [
        { id: 'h1', expr: 'x' },
        { id: 'h2', expr: 'b' },
      ],
      totalExpr: 'x + b',
      cuts: [{ id: 'hc1', expr: 'x' }],
      remainderPos: 'end',
    },
    vert: {
      mode: 'sum',
      segments: [
        { id: 'v1', expr: 'x' },
        { id: 'v2', expr: 'b' },
      ],
      totalExpr: 'x + b',
      cuts: [{ id: 'vc1', expr: 'x' }],
      remainderPos: 'end',
    },
    paintedCells: ['0-0', '0-1', '1-0', '1-1'],
    defaultVars: { x: 7, b: 4, a: 5 },
  },
  {
    id: 'esquinas-opuestas',
    badge: 'Pizarra',
    title: 'Regiones Cruzadas (Esquinas Opuestas)',
    subtitle: 'Ideal para comparar suma de esquinas vs. resta de rectángulos',
    formulaHint: 'x^2 + b^2 = (x + b)^2 - 2bx',
    horiz: {
      mode: 'sum',
      segments: [
        { id: 'h1', expr: 'x' },
        { id: 'h2', expr: 'b' },
      ],
      totalExpr: 'x + b',
      cuts: [{ id: 'hc1', expr: 'x' }],
      remainderPos: 'end',
    },
    vert: {
      mode: 'sum',
      segments: [
        { id: 'v1', expr: 'x' },
        { id: 'v2', expr: 'b' },
      ],
      totalExpr: 'x + b',
      cuts: [{ id: 'vc1', expr: 'x' }],
      remainderPos: 'end',
    },
    paintedCells: ['0-0', '1-1'],
    defaultVars: { x: 8, b: 4, a: 5 },
  },
  {
    id: 'rectangulo-simple',
    badge: 'Desde Cero',
    title: 'Rectángulo Simple (x · b)',
    subtitle: 'Empieza con un rectángulo base y agrega tus propios cortes',
    formulaHint: 'x \\cdot b = bx',
    horiz: {
      mode: 'sum',
      segments: [{ id: 'h1', expr: 'x' }],
      totalExpr: 'x',
      cuts: [{ id: 'hc1', expr: 'b' }],
      remainderPos: 'end',
    },
    vert: {
      mode: 'sum',
      segments: [{ id: 'v1', expr: 'b' }],
      totalExpr: 'b',
      cuts: [{ id: 'vc1', expr: 'a' }],
      remainderPos: 'end',
    },
    paintedCells: ['0-0'],
    defaultVars: { x: 9, b: 5, a: 3 },
  },
];
