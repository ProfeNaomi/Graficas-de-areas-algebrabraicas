import React from 'react';
import {
  Plus,
  Scissors,
  Trash2,
  ArrowLeftRight,
  ArrowUpDown,
  MoveHorizontal,
  MoveVertical,
} from 'lucide-react';
import { AxisConfig } from '../data/presets';
import { ResolvedAxis } from '../utils/geometryModel';
import { MathTex } from './MathTex';

interface SingleAxisEditorProps {
  label: string;
  orientation: 'horiz' | 'vert';
  config: AxisConfig;
  resolved: ResolvedAxis;
  onChange: (next: AxisConfig) => void;
}

const QUICK_CHIPS = ['x', 'b', 'a', 'y', '2x', '3'];

const SingleAxisEditor: React.FC<SingleAxisEditorProps> = ({
  label,
  orientation,
  config,
  resolved,
  onChange,
}) => {
  const isHoriz = orientation === 'horiz';

  const switchMode = (mode: 'sum' | 'cut') => {
    if (mode === config.mode) return;
    if (mode === 'cut') {
      // Si viene de un rectángulo simple o suma, sugerimos un corte intuitivo
      const suggestedTotal = config.segments.length === 1 ? config.segments[0].expr : 'x';
      const suggestedCut = suggestedTotal.trim() === 'b' ? 'a' : 'b';
      onChange({
        ...config,
        mode: 'cut',
        totalExpr: config.totalExpr || suggestedTotal,
        cuts: config.cuts.length > 0 ? config.cuts : [{ id: `${orientation}-c1`, expr: suggestedCut }],
      });
    } else {
      onChange({
        ...config,
        mode: 'sum',
      });
    }
  };

  const updateSegment = (idx: number, expr: string) => {
    const next = [...config.segments];
    next[idx] = { ...next[idx], expr };
    onChange({ ...config, segments: next });
  };

  const addSegment = () => {
    if (config.segments.length >= 4) return;
    const defaults = ['x', 'b', 'a', 'c'];
    const expr = defaults[config.segments.length] || '1';
    onChange({
      ...config,
      segments: [...config.segments, { id: `${orientation}-s-${Date.now()}`, expr }],
    });
  };

  const removeSegment = (idx: number) => {
    if (config.segments.length <= 1) return;
    const next = config.segments.filter((_, i) => i !== idx);
    onChange({ ...config, segments: next });
  };

  const updateCut = (idx: number, expr: string) => {
    const next = [...config.cuts];
    next[idx] = { ...next[idx], expr };
    onChange({ ...config, cuts: next });
  };

  const addCut = () => {
    if (config.cuts.length >= 3) return;
    const defaults = ['b', 'a', '1'];
    const expr = defaults[config.cuts.length] || '1';
    onChange({
      ...config,
      cuts: [...config.cuts, { id: `${orientation}-c-${Date.now()}`, expr }],
    });
  };

  const removeCut = (idx: number) => {
    const next = config.cuts.filter((_, i) => i !== idx);
    if (next.length === 0) {
      // Si quita todos los cortes, pasa a un segmento único limpio
      onChange({
        ...config,
        mode: 'sum',
        segments: [{ id: `${orientation}-s-base`, expr: config.totalExpr || 'x' }],
      });
      return;
    }
    onChange({ ...config, cuts: next });
  };

  const toggleRemainderPos = () => {
    onChange({
      ...config,
      remainderPos: config.remainderPos === 'end' ? 'start' : 'end',
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
      {/* Cabecera del eje */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              isHoriz ? 'bg-indigo-50 text-indigo-600' : 'bg-violet-50 text-violet-600'
            }`}
          >
            {isHoriz ? <MoveHorizontal className="w-4 h-4" /> : <MoveVertical className="w-4 h-4" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">{label}</h3>
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              Total actual:{' '}
              <span className="font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                <MathTex tex={resolved.totalTex} />
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Selector de modo: Suma de tramos vs. Total con corte */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-3 text-xs font-semibold">
        <button
          type="button"
          onClick={() => switchMode('sum')}
          className={`py-1.5 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            config.mode === 'sum'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          Sumar tramos
        </button>
        <button
          type="button"
          onClick={() => switchMode('cut')}
          className={`py-1.5 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            config.mode === 'cut'
              ? 'bg-white text-purple-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Scissors className="w-3.5 h-3.5" />
          Total con corte
        </button>
      </div>

      {config.mode === 'sum' ? (
        <div className="space-y-2.5">
          <p className="text-[11px] text-slate-500 leading-snug">
            {config.segments.length === 1
              ? 'Lado simple sin cortes. Agrega otro tramo para dividir el rectángulo.'
              : 'Cada tramo se suma para formar la medida total del lado.'}
          </p>

          <div className="space-y-2">
            {config.segments.map((seg, idx) => (
              <div key={seg.id} className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-400 w-14 shrink-0">
                  Tramo {idx + 1}
                </span>
                <input
                  type="text"
                  value={seg.expr}
                  onChange={(e) => updateSegment(idx, e.target.value)}
                  placeholder="Ej: x, b, 2x, 4"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-mono font-semibold bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                />
                {config.segments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSegment(idx)}
                    title="Quitar tramo"
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Chips rápidos para el último tramo */}
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            <span className="text-[10px] text-slate-400 mr-1">Rápido:</span>
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  updateSegment(config.segments.length - 1, chip)
                }
                className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 rounded-md transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          {config.segments.length < 4 && (
            <button
              type="button"
              onClick={addSegment}
              className="w-full py-1.5 px-3 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Agregar corte / tramo (+)
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <p className="text-[11px] text-slate-500 leading-snug">
            Indica cuánto mide el segmento completo y el valor del corte; el pedacito sobrante se calcula restando.
          </p>

          {/* Medida total */}
          <div className="flex items-center gap-2 bg-purple-50/70 p-2 rounded-xl border border-purple-100">
            <span className="text-[11px] font-bold text-purple-800 w-20 shrink-0">
              Total lado:
            </span>
            <input
              type="text"
              value={config.totalExpr}
              onChange={(e) => onChange({ ...config, totalExpr: e.target.value })}
              placeholder="Ej: x, 2x, 10"
              className="flex-1 min-w-0 px-2.5 py-1 text-sm font-mono font-bold bg-white border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Lista de cortes conocidos */}
          <div className="space-y-2">
            {config.cuts.map((cut, idx) => (
              <div key={cut.id} className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500 w-20 shrink-0 flex items-center gap-1">
                  <Scissors className="w-3 h-3 text-purple-500" />
                  Corte {idx + 1}:
                </span>
                <input
                  type="text"
                  value={cut.expr}
                  onChange={(e) => updateCut(idx, e.target.value)}
                  placeholder="Ej: b, a, 4"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-mono font-semibold bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => removeCut(idx)}
                  title="Quitar corte"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Vista previa del tramo restante calculado */}
          {resolved.segments
            .filter((s) => s.isRemainder)
            .map((rem) => (
              <div
                key={rem.id}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                  rem.isInvalidSize
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-indigo-50/70 border-indigo-200 text-indigo-900'
                }`}
              >
                <span className="font-medium">Pedacito restante:</span>
                <span className="font-bold text-sm">
                  <MathTex tex={rem.tex} />
                </span>
              </div>
            ))}

          <div className="flex gap-1.5 pt-0.5">
            {config.cuts.length < 3 && (
              <button
                type="button"
                onClick={addCut}
                className="flex-1 py-1.5 px-2 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors flex items-center justify-center gap-1"
              >
                <Scissors className="w-3.5 h-3.5" />
                Otro corte
              </button>
            )}
            <button
              type="button"
              onClick={toggleRemainderPos}
              title="Cambiar de qué lado queda el corte vs. el resto"
              className="flex-1 py-1.5 px-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center justify-center gap-1"
            >
              {isHoriz ? (
                <ArrowLeftRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowUpDown className="w-3.5 h-3.5" />
              )}
              Invertir orden
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface AxisControlsProps {
  horizConfig: AxisConfig;
  vertConfig: AxisConfig;
  horizResolved: ResolvedAxis;
  vertResolved: ResolvedAxis;
  variables: string[];
  varValues: Record<string, number>;
  hasGeometryWarning: boolean;
  onChangeHoriz: (next: AxisConfig) => void;
  onChangeVert: (next: AxisConfig) => void;
  onChangeVarValue: (v: string, val: number) => void;
}

export const AxisControls: React.FC<AxisControlsProps> = ({
  horizConfig,
  vertConfig,
  horizResolved,
  vertResolved,
  variables,
  varValues,
  hasGeometryWarning,
  onChangeHoriz,
  onChangeVert,
  onChangeVarValue,
}) => {
  return (
    <div className="space-y-4">
      <SingleAxisEditor
        label="Ancho / Base (Horizontal)"
        orientation="horiz"
        config={horizConfig}
        resolved={horizResolved}
        onChange={onChangeHoriz}
      />

      <SingleAxisEditor
        label="Altura / Lado (Vertical)"
        orientation="vert"
        config={vertConfig}
        resolved={vertResolved}
        onChange={onChangeVert}
      />

      {/* Sliders de proporción visual y verificación numérica */}
      {variables.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Valores Numéricos de Prueba
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Ajusta el tamaño visual de cada letra y comprueba con números reales (ej. segmento 10 con corte 4 → sobra 6).
            </p>
          </div>

          <div className="space-y-2.5">
            {variables.map((v) => {
              const current = varValues[v] ?? (v === 'x' ? 9 : 4);
              return (
                <div key={v} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                      {v} = {current}
                    </span>
                    <div className="flex gap-1">
                      {[3, 4, 6, 10].map((presetNum) => (
                        <button
                          key={presetNum}
                          type="button"
                          onClick={() => onChangeVarValue(v, presetNum)}
                          className={`px-1.5 py-0.5 text-[10px] rounded font-semibold transition-colors ${
                            current === presetNum
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {presetNum}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={15}
                    step={1}
                    value={current}
                    onChange={(e) => onChangeVarValue(v, Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                  />
                </div>
              );
            })}
          </div>

          {hasGeometryWarning && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
              <strong>¡Ojo con la medida del corte!</strong> Con los números actuales, al menos un corte es mayor o igual al segmento completo (dando un tramo ≤ 0). Sube el valor de la variable mayor (ej. <code className="font-bold">x</code>) o baja el corte (ej. <code className="font-bold">b</code>).
            </div>
          )}
        </div>
      )}
    </div>
  );
};
