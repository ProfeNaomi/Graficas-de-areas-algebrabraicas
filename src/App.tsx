import React, { useMemo, useState } from 'react';
import {
  Grid2x2,
  Sparkles,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { AxisConfig, PRESETS, PresetConfig } from './data/presets';
import { buildGeometryModel } from './utils/geometryModel';
import { AxisControls } from './components/AxisControls';
import {
  CellLabelMode,
  RectangleCanvas,
  VisualStyle,
} from './components/RectangleCanvas';
import { CalculationPanels } from './components/CalculationPanels';
import { MathTex } from './components/MathTex';

export default function App() {
  const initialPreset = PRESETS[0];

  const [activePresetId, setActivePresetId] = useState<string>(initialPreset.id);
  const [horizConfig, setHorizConfig] = useState<AxisConfig>(initialPreset.horiz);
  const [vertConfig, setVertConfig] = useState<AxisConfig>(initialPreset.vert);
  const [paintedSet, setPaintedSet] = useState<Set<string>>(
    () => new Set(initialPreset.paintedCells)
  );
  const [varValues, setVarValues] = useState<Record<string, number>>(
    initialPreset.defaultVars
  );

  // Opciones visuales e interactivas
  const [visualStyle, setVisualStyle] = useState<VisualStyle>('color');
  const [cellLabelMode, setCellLabelMode] = useState<CellLabelMode>('area');
  const [challengeHidden, setChallengeHidden] = useState<boolean>(false);
  const [hoveredCellKeys, setHoveredCellKeys] = useState<string[]>([]);
  const [hoverUnpaintedGroup, setHoverUnpaintedGroup] = useState<boolean>(false);
  const [hoverTotalFrame, setHoverTotalFrame] = useState<boolean>(false);
  const [showMobileControls, setShowMobileControls] = useState<boolean>(false);

  const model = useMemo(
    () => buildGeometryModel(horizConfig, vertConfig, paintedSet, varValues),
    [horizConfig, vertConfig, paintedSet, varValues]
  );

  const applyPreset = (preset: PresetConfig) => {
    setActivePresetId(preset.id);
    setHorizConfig(structuredClone(preset.horiz));
    setVertConfig(structuredClone(preset.vert));
    setPaintedSet(new Set(preset.paintedCells));
    setVarValues({ ...preset.defaultVars });
    setHoveredCellKeys([]);
    setHoverUnpaintedGroup(false);
    setHoverTotalFrame(false);
  };

  const handleToggleCell = (key: string) => {
    setPaintedSet((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSetCellPainted = (key: string, painted: boolean) => {
    setPaintedSet((prev) => {
      const next = new Set(prev);
      if (painted) next.add(key);
      else next.delete(key);
      return next;
    });
  };

  const handlePaintAll = () => {
    setPaintedSet(new Set(model.cells.map((c) => c.key)));
  };

  const handleClearAll = () => {
    setPaintedSet(new Set());
  };

  const handleInvertPaint = () => {
    setPaintedSet((prev) => {
      const next = new Set<string>();
      for (const cell of model.cells) {
        if (!prev.has(cell.key)) next.add(cell.key);
      }
      return next;
    });
  };

  const handleResetActivePreset = () => {
    const found = PRESETS.find((p) => p.id === activePresetId) || PRESETS[0];
    applyPreset(found);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Encabezado principal */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
              <Grid2x2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                Álgebra de Áreas
                <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <Sparkles className="w-3 h-3" />
                  Productos Notables Visuales
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Crea rectángulos con cortes, pinta o quita regiones y compara el cálculo por suma vs. por resta
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMobileControls((v) => !v)}
              className="lg:hidden px-3 py-1.5 text-xs font-bold rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {showMobileControls ? 'Ocultar medidas' : 'Editar medidas y cortes'}
            </button>
            <button
              type="button"
              onClick={handleResetActivePreset}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1.5"
              title="Restablecer figura actual"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar figura
            </button>
          </div>
        </div>

        {/* Barra de plantillas rápidas (PAES A, B, C, D + Clásicos + Desde Cero) */}
        <div className="border-t border-slate-100 bg-slate-50/70">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
              Ejemplos rápidos:
            </span>
            {PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-left transition-all border flex items-center gap-2 ${
                    isActive
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                  }`}
                >
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {preset.badge}
                  </span>
                  <span className="text-xs font-bold whitespace-nowrap">
                    <MathTex tex={preset.formulaHint.split('=')[0].trim()} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Cuerpo principal */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna izquierda: Configuración de Lados, Cortes y Escala */}
          <aside
            className={`lg:col-span-4 xl:col-span-3 ${
              showMobileControls ? 'block' : 'hidden lg:block'
            }`}
          >
            <AxisControls
              horizConfig={horizConfig}
              vertConfig={vertConfig}
              horizResolved={model.horiz}
              vertResolved={model.vert}
              variables={model.variables}
              varValues={varValues}
              hasGeometryWarning={model.hasGeometryWarning}
              onChangeHoriz={(next) => {
                setActivePresetId('custom');
                setHorizConfig(next);
              }}
              onChangeVert={(next) => {
                setActivePresetId('custom');
                setVertConfig(next);
              }}
              onChangeVarValue={(v, val) =>
                setVarValues((prev) => ({ ...prev, [v]: val }))
              }
            />
          </aside>

          {/* Columna central y derecha: Lienzo Gráfico + Cálculo por Suma y por Resta */}
          <section className="lg:col-span-8 xl:col-span-9 space-y-6">
            <RectangleCanvas
              model={model}
              visualStyle={visualStyle}
              cellLabelMode={cellLabelMode}
              highlightedCellKeys={new Set(hoveredCellKeys)}
              highlightUnpaintedMode={hoverUnpaintedGroup}
              highlightTotalFrame={hoverTotalFrame}
              onToggleCell={handleToggleCell}
              onSetCellPainted={handleSetCellPainted}
              onPaintAll={handlePaintAll}
              onClearAll={handleClearAll}
              onInvertPaint={handleInvertPaint}
              onChangeVisualStyle={setVisualStyle}
              onChangeCellLabelMode={setCellLabelMode}
            />

            <CalculationPanels
              model={model}
              varValues={varValues}
              challengeHidden={challengeHidden}
              onToggleChallengeHidden={() => setChallengeHidden((v) => !v)}
              onHoverCells={setHoveredCellKeys}
              onHoverUnpaintedGroup={setHoverUnpaintedGroup}
              onHoverTotalFrame={setHoverTotalFrame}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
