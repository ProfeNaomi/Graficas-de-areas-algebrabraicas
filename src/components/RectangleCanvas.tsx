import React, { useState } from 'react';
import {
  Paintbrush,
  Eraser,
  RefreshCw,
  Eye,
  EyeOff,
  Palette,
} from 'lucide-react';
import { CellData, GeometryModel } from '../utils/geometryModel';
import { MathTex } from './MathTex';

export type VisualStyle = 'paes' | 'color' | 'hatch';
export type CellLabelMode = 'area' | 'dims' | 'both' | 'none';

interface RectangleCanvasProps {
  model: GeometryModel;
  visualStyle: VisualStyle;
  cellLabelMode: CellLabelMode;
  highlightedCellKeys: Set<string>;
  highlightUnpaintedMode: boolean;
  highlightTotalFrame: boolean;
  onToggleCell: (key: string) => void;
  onSetCellPainted: (key: string, painted: boolean) => void;
  onPaintAll: () => void;
  onClearAll: () => void;
  onInvertPaint: () => void;
  onChangeVisualStyle: (style: VisualStyle) => void;
  onChangeCellLabelMode: (mode: CellLabelMode) => void;
}

const COLOR_PALETTE = [
  { fill: '#c7d2fe', stroke: '#4338ca', text: '#1e1b4b' }, // Indigo (x^2)
  { fill: '#bae6fd', stroke: '#0369a1', text: '#0c4a6e' }, // Sky (bx / ax)
  { fill: '#fde68a', stroke: '#b45309', text: '#451a03' }, // Amber (b^2 / ab)
  { fill: '#ddd6fe', stroke: '#6d28d9', text: '#2e1065' }, // Purple ((x-b)^2)
  { fill: '#bbf7d0', stroke: '#15803d', text: '#052e16' }, // Emerald
];

export const RectangleCanvas: React.FC<RectangleCanvasProps> = ({
  model,
  visualStyle,
  cellLabelMode,
  highlightedCellKeys,
  highlightUnpaintedMode,
  highlightTotalFrame,
  onToggleCell,
  onSetCellPainted,
  onPaintAll,
  onClearAll,
  onInvertPaint,
  onChangeVisualStyle,
  onChangeCellLabelMode,
}) => {
  const [dragPaintTarget, setDragPaintTarget] = useState<boolean | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  // Dimensiones del dibujo dentro del SVG
  const hasOuterHoriz = model.horiz.mode === 'cut' || model.horiz.segments.length > 1;
  const hasOuterVert = model.vert.mode === 'cut' || model.vert.segments.length > 1;

  const padLeft = hasOuterVert ? 128 : 88;
  const padTop = hasOuterHoriz ? 112 : 76;
  const padRight = 44;
  const padBottom = 44;

  const totalWVisual = model.horiz.segments.reduce((s, seg) => s + seg.visualSize, 0) || 1;
  const totalHVisual = model.vert.segments.reduce((s, seg) => s + seg.visualSize, 0) || 1;

  // Escalamos manteniendo proporción agradable dentro de una caja máxima de 380x320
  const maxDrawW = 360;
  const maxDrawH = 310;
  const aspect = totalWVisual / totalHVisual;
  let drawW = maxDrawW;
  let drawH = maxDrawW / aspect;
  if (drawH > maxDrawH) {
    drawH = maxDrawH;
    drawW = maxDrawH * aspect;
  }
  // Garantizamos tamaño mínimo legible
  drawW = Math.max(200, Math.min(maxDrawW, drawW));
  drawH = Math.max(180, Math.min(maxDrawH, drawH));

  const svgWidth = padLeft + drawW + padRight;
  const svgHeight = padTop + drawH + padBottom;

  // Posiciones acumuladas X e Y para cada columna/fila
  const colPositions: { x: number; w: number }[] = [];
  let accX = padLeft;
  for (const seg of model.horiz.segments) {
    // Mínimo 48px para que siempre quepa el texto algebraico cómodamente
    const rawW = (seg.visualSize / totalWVisual) * drawW;
    colPositions.push({ x: accX, w: rawW });
    accX += rawW;
  }
  // Normalizamos si ajustamos mínimos para mantener ancho exacto drawW
  const minCellPx = 56;
  const adjustedWidths = colPositions.map((c) => Math.max(minCellPx, c.w));
  const sumAdjW = adjustedWidths.reduce((a, b) => a + b, 0);
  let curX = padLeft;
  const finalCols = adjustedWidths.map((w) => {
    const normW = (w / sumAdjW) * drawW;
    const item = { x: curX, w: normW };
    curX += normW;
    return item;
  });

  const rawHeights = model.vert.segments.map((seg) =>
    Math.max(minCellPx, (seg.visualSize / totalHVisual) * drawH)
  );
  const sumAdjH = rawHeights.reduce((a, b) => a + b, 0);
  let curY = padTop;
  const finalRows = rawHeights.map((h) => {
    const normH = (h / sumAdjH) * drawH;
    const item = { y: curY, h: normH };
    curY += normH;
    return item;
  });

  const handleMouseDownCell = (cell: CellData) => {
    const nextState = !cell.painted;
    setDragPaintTarget(nextState);
    onSetCellPainted(cell.key, nextState);
  };

  const handleMouseEnterCell = (cell: CellData) => {
    setHoveredKey(cell.key);
    if (dragPaintTarget !== null) {
      onSetCellPainted(cell.key, dragPaintTarget);
    }
  };

  const getCellFillAndStroke = (cell: CellData, isHighlighted: boolean, isHovered: boolean) => {
    if (!cell.painted) {
      if (highlightUnpaintedMode || isHighlighted) {
        return {
          fill: '#ffe4e6',
          stroke: '#e11d48',
          strokeWidth: 2.2,
          dash: '6 4',
        };
      }
      return {
        fill: isHovered ? '#f8fafc' : '#ffffff',
        stroke: '#64748b',
        strokeWidth: 1.6,
        dash: '6 5',
      };
    }

    if (visualStyle === 'paes') {
      return {
        fill: isHighlighted || isHovered ? '#94a3b8' : '#b4b9c6',
        stroke: '#0f172a',
        strokeWidth: isHighlighted ? 3 : 2,
        dash: undefined,
      };
    }

    if (visualStyle === 'hatch') {
      return {
        fill: 'url(#boardHatch)',
        stroke: '#ea580c',
        strokeWidth: isHighlighted ? 3 : 2.2,
        dash: undefined,
      };
    }

    const pal = COLOR_PALETTE[cell.colorIndex % COLOR_PALETTE.length];
    return {
      fill: pal.fill,
      stroke: pal.stroke,
      strokeWidth: isHighlighted ? 3.2 : 2,
      dash: undefined,
    };
  };

  return (
    <div
      className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col"
      onMouseUp={() => setDragPaintTarget(null)}
      onMouseLeave={() => {
        setDragPaintTarget(null);
        setHoveredKey(null);
      }}
    >
      {/* Barra de herramientas del lienzo */}
      <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onPaintAll}
            className="px-2.5 py-1.5 text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Paintbrush className="w-3.5 h-3.5" />
            Pintar todo
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="px-2.5 py-1.5 text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Eraser className="w-3.5 h-3.5" />
            Quitar todo
          </button>
          <button
            type="button"
            onClick={onInvertPaint}
            className="px-2.5 py-1.5 text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5"
            title="Intercambiar áreas pintadas y áreas blancas"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Invertir
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector de estilo visual */}
          <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => onChangeVisualStyle('color')}
              className={`px-2 py-1 rounded-md transition-all flex items-center gap-1 ${
                visualStyle === 'color'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Palette className="w-3 h-3" />
              Color
            </button>
            <button
              type="button"
              onClick={() => onChangeVisualStyle('paes')}
              className={`px-2 py-1 rounded-md transition-all ${
                visualStyle === 'paes'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              PAES
            </button>
            <button
              type="button"
              onClick={() => onChangeVisualStyle('hatch')}
              className={`px-2 py-1 rounded-md transition-all ${
                visualStyle === 'hatch'
                  ? 'bg-white text-orange-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rayado
            </button>
          </div>

          {/* Selector de etiquetas dentro de cada pedacito */}
          <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => onChangeCellLabelMode('area')}
              className={`px-2 py-1 rounded-md transition-all ${
                cellLabelMode === 'area'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600'
              }`}
              title="Mostrar el área algebraica en cada pedacito"
            >
              Área
            </button>
            <button
              type="button"
              onClick={() => onChangeCellLabelMode('dims')}
              className={`px-2 py-1 rounded-md transition-all ${
                cellLabelMode === 'dims'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600'
              }`}
              title="Mostrar base × altura en cada pedacito"
            >
              Lados
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeCellLabelMode(cellLabelMode === 'none' ? 'area' : 'none')
              }
              className={`px-2 py-1 rounded-md transition-all flex items-center gap-1 ${
                cellLabelMode === 'none'
                  ? 'bg-white text-rose-700 shadow-2xs'
                  : 'text-slate-600'
              }`}
              title="Ocultar etiquetas internas (ideal para preguntar en clases)"
            >
              {cellLabelMode === 'none' ? (
                <EyeOff className="w-3 h-3" />
              ) : (
                <Eye className="w-3 h-3" />
              )}
              Sin pistas
            </button>
          </div>
        </div>
      </div>

      {/* Instrucción rápida */}
      <div className="px-4 py-2 bg-indigo-50/50 border-b border-indigo-100/80 flex items-center justify-between text-xs text-indigo-900">
        <span>
          <strong>Haz clic o arrastra</strong> sobre cualquier pedacito del rectángulo para{' '}
          <span className="underline decoration-indigo-400 font-semibold">agregar (pintar)</span> o{' '}
          <span className="underline decoration-slate-400 font-semibold">quitar (dejar punteado)</span> su área.
        </span>
        <span className="hidden sm:inline-block text-[11px] font-semibold text-indigo-700 bg-white px-2 py-0.5 rounded-full border border-indigo-200">
          Pintados: {model.paintedCells.length} / {model.cells.length}
        </span>
      </div>

      {/* Lienzo SVG central */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:18px_18px] select-none overflow-x-auto">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="max-w-full h-auto overflow-visible"
        >
          <defs>
            {/* Patrón de achurado naranja estilo pizarra */}
            <pattern
              id="boardHatch"
              width="12"
              height="12"
              patternTransform="rotate(42 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <rect width="12" height="12" fill="#fff7ed" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="12"
                stroke="#f97316"
                strokeWidth="3.2"
              />
            </pattern>
          </defs>

          {/* COTAS HORIZONTALES (ARRIBA) */}
          {hasOuterHoriz && (
            <g>
              {/* Cota exterior total (estilo |-- x --| punteado en modo corte, o suave en suma) */}
              <line
                x1={padLeft}
                y1={28}
                x2={padLeft + drawW}
                y2={28}
                stroke={model.horiz.mode === 'cut' ? '#0f172a' : '#6366f1'}
                strokeWidth={1.6}
                strokeDasharray="5 4"
              />
              <line
                x1={padLeft}
                y1={20}
                x2={padLeft}
                y2={36}
                stroke={model.horiz.mode === 'cut' ? '#0f172a' : '#6366f1'}
                strokeWidth={1.8}
              />
              <line
                x1={padLeft + drawW}
                y1={20}
                x2={padLeft + drawW}
                y2={36}
                stroke={model.horiz.mode === 'cut' ? '#0f172a' : '#6366f1'}
                strokeWidth={1.8}
              />
              <foreignObject
                x={padLeft + drawW / 2 - 70}
                y={12}
                width={140}
                height={32}
              >
                <div className="w-full h-full flex items-center justify-center">
                  <span
                    className={`px-2 py-0.5 rounded-md text-sm font-bold ${
                      model.horiz.mode === 'cut'
                        ? 'bg-white text-slate-900 border border-slate-300 shadow-2xs'
                        : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                    }`}
                  >
                    <MathTex tex={model.horiz.totalTex} />
                  </span>
                </div>
              </foreignObject>
            </g>
          )}

          {/* Cotas de cada tramo horizontal */}
          {model.horiz.segments.map((seg, cIdx) => {
            const { x, w } = finalCols[cIdx];
            const yTick = padTop - 22;
            return (
              <g key={seg.id}>
                <line
                  x1={x + 2}
                  y1={yTick}
                  x2={x + w - 2}
                  y2={yTick}
                  stroke={seg.isRemainder ? '#7c3aed' : '#334155'}
                  strokeWidth={1.5}
                  strokeDasharray={model.horiz.mode === 'cut' ? '4 3' : undefined}
                />
                <line
                  x1={x}
                  y1={yTick - 6}
                  x2={x}
                  y2={padTop - 4}
                  stroke="#64748b"
                  strokeWidth={1.3}
                />
                <line
                  x1={x + w}
                  y1={yTick - 6}
                  x2={x + w}
                  y2={padTop - 4}
                  stroke="#64748b"
                  strokeWidth={1.3}
                />
                <foreignObject
                  x={x + w / 2 - Math.max(w / 2, 46)}
                  y={yTick - 16}
                  width={Math.max(w, 92)}
                  height={32}
                >
                  <div className="w-full h-full flex items-center justify-center">
                    <span
                      className={`px-2 py-0.5 rounded text-xs sm:text-sm font-bold ${
                        seg.isRemainder
                          ? 'bg-purple-100 text-purple-900 border border-purple-300'
                          : 'bg-white/95 text-slate-800 border border-slate-200'
                      }`}
                    >
                      <MathTex tex={seg.tex} />
                    </span>
                  </div>
                </foreignObject>
              </g>
            );
          })}

          {/* COTAS VERTICALES (IZQUIERDA) */}
          {hasOuterVert && (
            <g>
              <line
                x1={32}
                y1={padTop}
                x2={32}
                y2={padTop + drawH}
                stroke={model.vert.mode === 'cut' ? '#0f172a' : '#6366f1'}
                strokeWidth={1.6}
                strokeDasharray="5 4"
              />
              <line
                x1={24}
                y1={padTop}
                x2={40}
                y2={padTop}
                stroke={model.vert.mode === 'cut' ? '#0f172a' : '#6366f1'}
                strokeWidth={1.8}
              />
              <line
                x1={24}
                y1={padTop + drawH}
                x2={40}
                y2={padTop + drawH}
                stroke={model.vert.mode === 'cut' ? '#0f172a' : '#6366f1'}
                strokeWidth={1.8}
              />
              <foreignObject
                x={2}
                y={padTop + drawH / 2 - 18}
                width={64}
                height={36}
              >
                <div className="w-full h-full flex items-center justify-center">
                  <span
                    className={`px-2 py-0.5 rounded-md text-sm font-bold ${
                      model.vert.mode === 'cut'
                        ? 'bg-white text-slate-900 border border-slate-300 shadow-2xs'
                        : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                    }`}
                  >
                    <MathTex tex={model.vert.totalTex} />
                  </span>
                </div>
              </foreignObject>
            </g>
          )}

          {/* Cotas de cada tramo vertical */}
          {model.vert.segments.map((seg, rIdx) => {
            const { y, h } = finalRows[rIdx];
            const xTick = padLeft - 24;
            return (
              <g key={seg.id}>
                <line
                  x1={xTick}
                  y1={y + 2}
                  x2={xTick}
                  y2={y + h - 2}
                  stroke={seg.isRemainder ? '#7c3aed' : '#334155'}
                  strokeWidth={1.5}
                  strokeDasharray={model.vert.mode === 'cut' ? '4 3' : undefined}
                />
                <line
                  x1={xTick - 6}
                  y1={y}
                  x2={padLeft - 4}
                  y2={y}
                  stroke="#64748b"
                  strokeWidth={1.3}
                />
                <line
                  x1={xTick - 6}
                  y1={y + h}
                  x2={padLeft - 4}
                  y2={y + h}
                  stroke="#64748b"
                  strokeWidth={1.3}
                />
                <foreignObject
                  x={xTick - 48}
                  y={y + h / 2 - 18}
                  width={84}
                  height={36}
                >
                  <div className="w-full h-full flex items-center justify-center">
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs sm:text-sm font-bold ${
                        seg.isRemainder
                          ? 'bg-purple-100 text-purple-900 border border-purple-300'
                          : 'bg-white/95 text-slate-800 border border-slate-200'
                      }`}
                    >
                      <MathTex tex={seg.tex} />
                    </span>
                  </div>
                </foreignObject>
              </g>
            );
          })}

          {/* PRIMERO DIBUJAMOS LAS CELDAS NO PINTADAS (para que los bordes sólidos pintados queden siempre encima, igual que en PAES) */}
          {[
            ...model.cells.filter((c) => !c.painted),
            ...model.cells.filter((c) => c.painted),
          ].map((cell) => {
            const { x, w } = finalCols[cell.col];
            const { y, h } = finalRows[cell.row];
            const isHighlighted = highlightedCellKeys.has(cell.key);
            const isHovered = hoveredKey === cell.key;
            const style = getCellFillAndStroke(cell, isHighlighted, isHovered);

            return (
              <g
                key={cell.key}
                className="cursor-pointer transition-opacity"
                onMouseDown={() => handleMouseDownCell(cell)}
                onMouseEnter={() => handleMouseEnterCell(cell)}
                onClick={(e) => {
                  // Evitamos doble toggle pues onMouseDown ya actualiza el estado
                  e.stopPropagation();
                }}
              >
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  fill={style.fill}
                  stroke={style.stroke}
                  strokeWidth={style.strokeWidth}
                  strokeDasharray={style.dash}
                  rx={2}
                />

                {/* Etiqueta interna de cada pedacito */}
                {cellLabelMode !== 'none' && (
                  <foreignObject x={x + 2} y={y + 2} width={w - 4} height={h - 4}>
                    <div className="w-full h-full flex flex-col items-center justify-center text-center pointer-events-none p-1 overflow-hidden">
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-xs sm:text-sm font-bold leading-tight ${
                          cell.painted
                            ? 'bg-white/85 text-slate-900 shadow-2xs'
                            : 'text-slate-400 bg-white/75'
                        }`}
                      >
                        <MathTex
                          tex={
                            cellLabelMode === 'dims'
                              ? cell.productTex
                              : cell.areaTex
                          }
                        />
                      </span>
                      {h >= 68 && w >= 78 && cellLabelMode === 'area' && cell.productTex !== cell.areaTex && (
                        <span
                          className={`mt-0.5 text-[10px] px-1 rounded ${
                            cell.painted
                              ? 'text-slate-700 bg-white/70'
                              : 'text-slate-400'
                          }`}
                        >
                          <MathTex tex={cell.productTex} />
                        </span>
                      )}
                    </div>
                  </foreignObject>
                )}
              </g>
            );
          })}

          {/* Marco de resalte cuando el usuario pasa el mouse sobre "Área del Rectángulo Completo" */}
          {highlightTotalFrame && (
            <rect
              x={padLeft - 3}
              y={padTop - 3}
              width={drawW + 6}
              height={drawH + 6}
              fill="none"
              stroke="#4f46e5"
              strokeWidth={4}
              rx={6}
              className="pointer-events-none"
            />
          )}
        </svg>
      </div>

      {/* Puente visual de cortes de segmento (inspirado en el esquema naranja 6 + 4 = 10 de la Profe Naomi) */}
      {(model.horiz.mode === 'cut' || model.vert.mode === 'cut') && (
        <div className="px-4 py-3 bg-orange-50/70 border-t border-orange-200/80">
          <p className="text-[11px] font-bold uppercase tracking-wider text-orange-800 mb-2">
            ¿Cómo funciona el corte del segmento? (Idea gráfica con letras y números)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { title: 'Segmento Horizontal', axis: model.horiz },
              { title: 'Segmento Vertical', axis: model.vert },
            ]
              .filter((item) => item.axis.mode === 'cut')
              .map(({ title, axis }) => {
                const sumVisual =
                  axis.segments.reduce((s, seg) => s + seg.visualSize, 0) || 1;
                return (
                  <div
                    key={title}
                    className="bg-white rounded-xl p-2.5 border border-orange-200 shadow-2xs"
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-700">{title}</span>
                      <span className="text-[11px] text-orange-800 font-medium">
                        Total = <MathTex tex={axis.totalTex} /> ({axis.totalNumeric})
                      </span>
                    </div>
                    {/* Barra de segmentos */}
                    <div className="flex w-full h-7 rounded-lg overflow-hidden border border-orange-300">
                      {axis.segments.map((seg, i) => (
                        <div
                          key={seg.id}
                          style={{ width: `${(seg.visualSize / sumVisual) * 100}%` }}
                          className={`flex items-center justify-center text-xs font-bold px-1 truncate ${
                            seg.isRemainder
                              ? 'bg-purple-100 text-purple-900'
                              : 'bg-orange-100 text-orange-900'
                          } ${i > 0 ? 'border-l-2 border-orange-500' : ''}`}
                        >
                          <MathTex tex={seg.tex} />
                          <span className="ml-1 text-[10px] opacity-75">
                            ({seg.numericVal})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
