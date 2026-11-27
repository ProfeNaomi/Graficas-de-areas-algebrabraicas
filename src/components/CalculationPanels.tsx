import React, { useState } from 'react';
import {
  PlusCircle,
  MinusCircle,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  Eye,
  EyeOff,
  Calculator,
  Columns2,
} from 'lucide-react';
import { GeometryModel } from '../utils/geometryModel';
import {
  detectNotableProduct,
  evalPoly,
  negPoly,
  polyToTex,
  productDisplayTex,
} from '../utils/algebra';
import { MathTex } from './MathTex';

export type MethodTab = 'both' | 'sum' | 'sub';

interface CalculationPanelsProps {
  model: GeometryModel;
  varValues: Record<string, number>;
  challengeHidden: boolean;
  onToggleChallengeHidden: () => void;
  onHoverCells: (keys: string[]) => void;
  onHoverUnpaintedGroup: (active: boolean) => void;
  onHoverTotalFrame: (active: boolean) => void;
}

export const CalculationPanels: React.FC<CalculationPanelsProps> = ({
  model,
  varValues,
  challengeHidden,
  onToggleChallengeHidden,
  onHoverCells,
  onHoverUnpaintedGroup,
  onHoverTotalFrame,
}) => {
  const [methodTab, setMethodTab] = useState<MethodTab>('both');
  const [showNumericCheck, setShowNumericCheck] = useState<boolean>(true);

  const mergedVars: Record<string, number> = {
    x: 9,
    y: 7,
    z: 6,
    a: 5,
    b: 3,
    c: 2,
    ...varValues,
  };

  // Expresiones para Método 1: SUMA DE PEDACITOS PINTADOS
  const paintedProductsTex =
    model.paintedCells.length === 0
      ? '0'
      : model.paintedCells.map((c) => c.productTex).join(' + ');

  const paintedExpandedEachTex =
    model.paintedCells.length === 0
      ? '0'
      : model.paintedCells
          .map((c) => (c.areaPoly.length > 1 ? `(${c.areaTex})` : c.areaTex))
          .join(' + ');

  const finalPaintedTex = polyToTex(model.paintedSumPoly);

  // Expresiones para Método 2: RESTA (RECTÁNGULO COMPLETO - SOBRANTES)
  const totalProductTex = productDisplayTex(
    model.horiz.totalPoly,
    model.vert.totalPoly
  );
  const totalExpandedTex = polyToTex(model.totalAreaPoly);

  const unpaintedProductsTex =
    model.unpaintedCells.length === 0
      ? '0'
      : model.unpaintedCells.map((c) => c.productTex).join(' + ');

  const unpaintedSumTex = polyToTex(model.unpaintedSumPoly);
  const negatedUnpaintedPoly = negPoly(model.unpaintedSumPoly);
  const negatedUnpaintedTex = polyToTex(negatedUnpaintedPoly);

  const needsSignWarning =
    model.unpaintedSumPoly.length > 1 ||
    model.unpaintedSumPoly.some((m) => m.coeff < 0);

  // Valores numéricos para comprobación intuitiva
  const numTotal = evalPoly(model.totalAreaPoly, mergedVars);
  const numUnpainted = evalPoly(model.unpaintedSumPoly, mergedVars);
  const numPaintedBySum = model.paintedCells.reduce((s, c) => s + c.numericArea, 0);
  const numPaintedBySub = Math.round((numTotal - numUnpainted) * 1000) / 1000;
  const numAlgebraEval = evalPoly(model.paintedSumPoly, mergedVars);

  // Detectar nombre de producto notable si aplica
  const notableBadge = model.contiguousPaintedBlock
    ? detectNotableProduct(
        model.contiguousPaintedBlock.basePoly,
        model.contiguousPaintedBlock.heightPoly,
        model.paintedSumPoly
      )
    : null;

  return (
    <div className="space-y-4">
      {/* Banner superior con resultado final o Modo Desafío */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 text-white rounded-3xl p-5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider bg-white/15 px-2.5 py-1 rounded-full">
              Área Pintada Resultante
            </span>
            {notableBadge && !challengeHidden && (
              <span className="text-xs font-semibold bg-amber-300/20 text-amber-100 border border-amber-300/30 px-2.5 py-1 rounded-full flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {notableBadge}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleChallengeHidden}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              challengeHidden
                ? 'bg-amber-400 text-slate-900 hover:bg-amber-300 shadow-sm'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {challengeHidden ? (
              <>
                <Eye className="w-4 h-4" />
                Revelar Desarrollo y Respuesta
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4" />
                Ocultar para Preguntar en Clases
              </>
            )}
          </button>
        </div>

        {challengeHidden ? (
          <div className="py-4 text-center bg-white/10 rounded-2xl border border-white/15">
            <p className="text-base sm:text-lg font-bold">
              ¿Qué expresión algebraica representa el área pintada?
            </p>
            <p className="text-xs text-indigo-100 mt-1">
              Intenta calcularla <strong>sumando cada pedacito pintado</strong> y luego{' '}
              <strong>restando al rectángulo completo los pedacitos blancos</strong>.
            </p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/10 rounded-2xl px-4 py-3.5 border border-white/15">
            <div>
              <div className="text-2xl sm:text-3xl font-bold tracking-wide">
                <MathTex tex={`A_{\\text{pintada}} = ${finalPaintedTex}`} />
              </div>
              {model.contiguousPaintedBlock &&
                model.contiguousPaintedBlock.productTex !== finalPaintedTex && (
                  <div className="text-xs sm:text-sm text-indigo-100 mt-1 flex items-center gap-2">
                    <span>Forma factorizada (como un solo bloque):</span>
                    <span className="bg-white/20 px-2 py-0.5 rounded font-semibold">
                      <MathTex tex={model.contiguousPaintedBlock.productTex} />
                    </span>
                  </div>
                )}
            </div>

            {model.variables.length > 0 && (
              <div className="bg-slate-900/35 px-3.5 py-2 rounded-xl text-right shrink-0 border border-white/10">
                <div className="text-[11px] text-indigo-200">
                  Valor con{' '}
                  {model.variables
                    .map((v) => `${v}=${mergedVars[v]}`)
                    .join(', ')}
                </div>
                <div className="text-lg font-extrabold text-emerald-300">
                  {numAlgebraEval} u²
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controles de vista de métodos */}
      {!challengeHidden && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center bg-slate-200/80 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setMethodTab('both')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  methodTab === 'both'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Ambos Métodos
              </button>
              <button
                type="button"
                onClick={() => setMethodTab('sum')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  methodTab === 'sum'
                    ? 'bg-white text-emerald-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Por Suma
              </button>
              <button
                type="button"
                onClick={() => setMethodTab('sub')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  methodTab === 'sub'
                    ? 'bg-white text-rose-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MinusCircle className="w-3.5 h-3.5" />
                Por Resta
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowNumericCheck((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                showNumericCheck
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              {showNumericCheck ? 'Ocultar comprobación numérica' : 'Ver comprobación numérica'}
            </button>
          </div>

          {/* Grilla de los dos métodos */}
          <div
            className={`grid gap-4 ${
              methodTab === 'both' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* MÉTODO 1: POR SUMA DE CADA PEDACITO PINTADO */}
            {(methodTab === 'both' || methodTab === 'sum') && (
              <div className="bg-white rounded-3xl border border-emerald-200 shadow-xs overflow-hidden flex flex-col">
                <div className="px-5 py-3.5 bg-emerald-50/90 border-b border-emerald-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PlusCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <h3 className="text-sm font-extrabold text-emerald-950">
                        Camino 1: Por Suma de Pedacitos
                      </h3>
                      <p className="text-[11px] text-emerald-700">
                        Sumamos el área de cada región pintada por separado
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-white text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {model.paintedCells.length}{' '}
                    {model.paintedCells.length === 1 ? 'pieza' : 'piezas'}
                  </span>
                </div>

                <div className="p-5 space-y-4 flex-1">
                  {model.paintedCells.length === 0 ? (
                    <div className="p-4 text-center rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                      No hay pedacitos pintados. Haz clic en alguna región del rectángulo para pintarla.
                    </div>
                  ) : (
                    <>
                      {/* Chips interactivos de cada pedacito pintado */}
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                          1. Identificamos cada pedacito pintado (pasa el mouse para iluminar):
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {model.paintedCells.map((cell, idx) => (
                            <div
                              key={cell.key}
                              onMouseEnter={() => onHoverCells([cell.key])}
                              onMouseLeave={() => onHoverCells([])}
                              className="cursor-pointer px-3 py-1.5 rounded-xl bg-emerald-50/80 hover:bg-emerald-100 border border-emerald-200 transition-all text-xs flex items-center gap-1.5"
                            >
                              <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <MathTex tex={`${cell.productTex} = ${cell.areaTex}`} />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Paso 2: Suma planteada */}
                      <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 space-y-2">
                        <span className="text-[11px] font-bold text-slate-500 block">
                          2. Planteamos la suma de los pedacitos:
                        </span>
                        <div className="text-sm overflow-x-auto py-1">
                          <MathTex tex={`A = ${paintedProductsTex}`} />
                        </div>

                        {paintedExpandedEachTex !== paintedProductsTex && (
                          <>
                            <span className="text-[11px] font-bold text-slate-500 block pt-1">
                              3. Desarrollamos cada multiplicación:
                            </span>
                            <div className="text-sm overflow-x-auto py-1">
                              <MathTex tex={`A = ${paintedExpandedEachTex}`} />
                            </div>
                          </>
                        )}
                      </div>

                      {/* Resultado reducido por suma */}
                      <div className="bg-emerald-50/80 rounded-2xl p-3.5 border border-emerald-200 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold text-emerald-800 block">
                            Reduciendo términos semejantes:
                          </span>
                          <div className="text-base sm:text-lg font-extrabold text-emerald-950 mt-0.5">
                            <MathTex tex={`A = ${finalPaintedTex}`} />
                          </div>
                        </div>
                        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                      </div>

                      {/* Si además forman un único rectángulo contiguo */}
                      {model.contiguousPaintedBlock && model.paintedCells.length > 1 && (
                        <div
                          onMouseEnter={() =>
                            onHoverCells(model.paintedCells.map((c) => c.key))
                          }
                          onMouseLeave={() => onHoverCells([])}
                          className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950 cursor-pointer"
                        >
                          <span className="font-bold block mb-0.5">
                            💡 Atajo geométrico (un solo bloque rectangular):
                          </span>
                          Juntando las piezas pintadas se forma un único rectángulo de base{' '}
                          <MathTex tex={polyToTex(model.contiguousPaintedBlock.basePoly)} /> y
                          altura{' '}
                          <MathTex tex={polyToTex(model.contiguousPaintedBlock.heightPoly)} />:
                          <div className="mt-1 font-bold">
                            <MathTex
                              tex={`${model.contiguousPaintedBlock.productTex} = ${finalPaintedTex}`}
                            />
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* MÉTODO 2: POR RESTA (TOTAL MENOS LO QUE SOBRA) */}
            {(methodTab === 'both' || methodTab === 'sub') && (
              <div className="bg-white rounded-3xl border border-rose-200 shadow-xs overflow-hidden flex flex-col">
                <div className="px-5 py-3.5 bg-rose-50/90 border-b border-rose-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MinusCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <h3 className="text-sm font-extrabold text-rose-950">
                        Camino 2: Por Resta (Total − Sobrantes)
                      </h3>
                      <p className="text-[11px] text-rose-700">
                        Al rectángulo completo le quitamos los pedacitos sin pintar
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-white text-rose-800 px-2.5 py-0.5 rounded-full border border-rose-200">
                    Quitamos {model.unpaintedCells.length}
                  </span>
                </div>

                <div className="p-5 space-y-4 flex-1">
                  {/* Paso 1: Área del rectángulo completo */}
                  <div
                    onMouseEnter={() => onHoverTotalFrame(true)}
                    onMouseLeave={() => onHoverTotalFrame(false)}
                    className="p-3.5 rounded-2xl bg-indigo-50/60 hover:bg-indigo-50 border border-indigo-200 transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 block mb-1">
                      1. Área del rectángulo completo (pasa el mouse):
                    </span>
                    <div className="text-sm font-semibold text-slate-900 overflow-x-auto">
                      <MathTex
                        tex={`A_{\\text{total}} = ${totalProductTex} = ${totalExpandedTex}`}
                      />
                    </div>
                  </div>

                  {/* Paso 2: Pedacitos que sobran (blancos / punteados) */}
                  <div
                    onMouseEnter={() => onHoverUnpaintedGroup(true)}
                    onMouseLeave={() => onHoverUnpaintedGroup(false)}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-rose-50/40 border border-slate-200 transition-colors cursor-pointer space-y-2"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      2. Sumamos los pedacitos blancos que sobran:
                    </span>

                    {model.unpaintedCells.length === 0 ? (
                      <p className="text-xs text-slate-600">
                        No sobra ningún pedacito blanco (<MathTex tex="A_{\text{sobrante}} = 0" />).
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {model.unpaintedCells.map((cell) => (
                            <span
                              key={cell.key}
                              onMouseEnter={(e) => {
                                e.stopPropagation();
                                onHoverUnpaintedGroup(false);
                                onHoverCells([cell.key]);
                              }}
                              onMouseLeave={() => {
                                onHoverCells([]);
                                onHoverUnpaintedGroup(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white border border-dashed border-rose-300 text-xs font-medium text-rose-900 hover:bg-rose-100"
                            >
                              <MathTex tex={`${cell.productTex} = ${cell.areaTex}`} />
                            </span>
                          ))}
                        </div>
                        <div className="text-sm pt-1 border-t border-slate-200/80 overflow-x-auto">
                          <MathTex
                            tex={`A_{\\text{sobrante}} = ${unpaintedProductsTex} = ${unpaintedSumTex}`}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {/* Paso 3: Resta con alerta de cambio de signos */}
                  <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 space-y-2">
                    <span className="text-[11px] font-bold text-slate-500 block">
                      3. Restamos (Área Total − Área Sobrante):
                    </span>
                    <div className="text-sm overflow-x-auto py-0.5">
                      <MathTex
                        tex={`A = (${totalExpandedTex}) - (${unpaintedSumTex})`}
                      />
                    </div>

                    {needsSignWarning && (
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <strong>¡Cuidado con el paréntesis al restar!</strong> El signo menos delante del paréntesis cambia todos los signos interiores:
                          <div className="mt-1 font-semibold">
                            <MathTex
                              tex={`- (${unpaintedSumTex}) = ${
                                negatedUnpaintedTex.startsWith('-')
                                  ? negatedUnpaintedTex
                                  : `+ ${negatedUnpaintedTex}`
                              }`}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Resultado final por resta */}
                  <div className="bg-rose-50/80 rounded-2xl p-3.5 border border-rose-200 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-rose-800 block">
                        Simplificando la resta llegamos a lo mismo:
                      </span>
                      <div className="text-base sm:text-lg font-extrabold text-rose-950 mt-0.5">
                        <MathTex tex={`A = ${ polyToTex(model.paintedSubPoly) }`} />
                      </div>
                    </div>
                    <CheckCircle2 className="w-6 h-6 text-rose-600 shrink-0" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Tarjeta de equivalencia con números concretos */}
          {showNumericCheck && model.variables.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-indigo-600" />
                  Comprobación con Números ({model.variables.map((v) => `${v} = ${mergedVars[v]}`).join(', ')})
                </h4>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  ¡Ambos caminos dan exactamente {numAlgebraEval} u²!
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                  <span className="font-bold text-emerald-900 block">Por Suma de piezas:</span>
                  <span className="text-slate-700 font-mono">
                    {model.paintedCells.length === 0
                      ? '0'
                      : model.paintedCells.map((c) => c.numericArea).join(' + ')}{' '}
                    = <strong>{Math.round(numPaintedBySum * 1000) / 1000}</strong>
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-rose-50/60 border border-rose-100">
                  <span className="font-bold text-rose-900 block">Por Resta (Total − Blancos):</span>
                  <span className="text-slate-700 font-mono">
                    {numTotal} − ({numUnpainted}) = <strong>{numPaintedBySub}</strong>
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                  <span className="font-bold text-indigo-900 block">Evaluando la fórmula final:</span>
                  <span className="text-slate-700">
                    <MathTex tex={finalPaintedTex} /> → <strong>{numAlgebraEval}</strong>
                  </span>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
