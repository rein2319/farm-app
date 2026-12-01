import React, { useState } from 'react';
import { Field, Fertilizer } from '../types';
import {
  convertToTan,
  convertFromTan,
  calculateNutrientPer10a,
  calculateBags,
  formatNum,
  exportToCSV,
} from '../utils/calculator';
import { Download, ChevronUp, ChevronDown } from 'lucide-react';

interface SummaryBarProps {
  fields: Field[];
  fertilizers: Fertilizer[];
  isHighContrast: boolean;
}

export const SummaryBar: React.FC<SummaryBarProps> = ({
  fields,
  fertilizers,
  isHighContrast,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // 全圃場総面積 (反)
  const totalTan = fields.reduce((sum, f) => sum + convertToTan(f.areaValue, f.unit), 0);
  const totalHa = convertFromTan(totalTan, 'ha');

  // 各圃場ごとの施肥設計（個別または共通）を考慮して合算
  let totalAllKg = 0;
  let totalAllN = 0, totalAllP = 0, totalAllK = 0, totalAllMg = 0, totalAllCa = 0;
  const fertTotalsByName: Record<string, { name: string; totalKg: number; amountPer10aSample: number }> = {};

  fields.forEach((field) => {
    const tan = convertToTan(field.areaValue, field.unit);
    const effFertilizers = field.fertilizers && field.fertilizers.length > 0 ? field.fertilizers : fertilizers;

    effFertilizers.forEach((fert) => {
      const fKg = tan * fert.amountPer10a;
      totalAllKg += fKg;

      totalAllN += tan * calculateNutrientPer10a(fert.amountPer10a, fert.n);
      totalAllP += tan * calculateNutrientPer10a(fert.amountPer10a, fert.p);
      totalAllK += tan * calculateNutrientPer10a(fert.amountPer10a, fert.k);
      totalAllMg += tan * calculateNutrientPer10a(fert.amountPer10a, fert.mg);
      totalAllCa += tan * calculateNutrientPer10a(fert.amountPer10a, fert.ca);

      const key = fert.name.trim();
      if (!fertTotalsByName[key]) {
        fertTotalsByName[key] = {
          name: fert.name,
          totalKg: 0,
          amountPer10aSample: fert.amountPer10a,
        };
      }
      fertTotalsByName[key].totalKg += fKg;
    });
  });

  const fertSummaries = Object.values(fertTotalsByName).map((item) => ({
    name: item.name,
    fKg: item.totalKg,
    fBags: calculateBags(item.totalKg),
    amountPer10a: item.amountPer10aSample,
  }));

  const totalAllBags = fertSummaries.reduce((sum, item) => sum + item.fBags, 0);

  return (
    <footer
      className={`fixed bottom-0 left-0 right-0 z-40 transition-all border-t-4 shadow-2xl ${
        isHighContrast
          ? 'bg-black text-yellow-300 border-yellow-400'
          : 'bg-slate-900 text-white border-amber-500'
      }`}
    >
      <div className="max-w-5xl mx-auto px-4 py-3">
        {/* Expanded Nutrient & Fertilizer Details */}
        {isExpanded && (
          <div className="mb-3 pt-2 pb-3 border-b border-gray-700/80 space-y-3">
            {/* 各肥料内訳 */}
            <div>
              <span className="text-xs font-black text-amber-400 block mb-1">
                【各肥料別 必要総重量 ＆ 20kg袋数】
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                {fertSummaries.map(({ name, fKg, fBags, amountPer10a }, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-800 p-2 rounded-lg border border-slate-700 flex justify-between items-center"
                  >
                    <div className="truncate pr-2">
                      <span className="font-extrabold text-white block truncate">{name}</span>
                      <span className="text-[10px] text-slate-400">10a参照 {amountPer10a}kg</span>
                    </div>
                    <div className="text-right shrink-0 font-black">
                      <span className="text-emerald-300 block">{formatNum(fKg, 1)} kg</span>
                      <span className="text-amber-400 bg-amber-900/50 px-1.5 py-0.5 rounded border border-amber-500/50 text-[11px]">
                        {fBags} 袋
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 成分総量内訳 */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs pt-2 border-t border-slate-800">
              <div className="bg-slate-800/90 p-2 rounded-lg border border-emerald-500/40">
                <span className="text-emerald-400 font-bold block">全肥料 総窒素 (N)</span>
                <span className="text-base font-black">{formatNum(totalAllN, 2)} kg</span>
              </div>
              <div className="bg-slate-800/90 p-2 rounded-lg border border-red-500/40">
                <span className="text-red-400 font-bold block">全肥料 総リン酸 (P)</span>
                <span className="text-base font-black">{formatNum(totalAllP, 2)} kg</span>
              </div>
              <div className="bg-slate-800/90 p-2 rounded-lg border border-amber-500/40">
                <span className="text-amber-400 font-bold block">全肥料 総カリ (K)</span>
                <span className="text-base font-black">{formatNum(totalAllK, 2)} kg</span>
              </div>
              <div className="bg-slate-800/90 p-2 rounded-lg border border-indigo-500/40">
                <span className="text-indigo-300 font-bold block">全肥料 総苦土 (Mg)</span>
                <span className="text-base font-black">{formatNum(totalAllMg, 2)} kg</span>
              </div>
              <div className="bg-slate-800/90 p-2 rounded-lg border border-purple-500/40 col-span-2 sm:col-span-1">
                <span className="text-purple-300 font-bold block">全肥料 総石灰 (Ca)</span>
                <span className="text-base font-black">{formatNum(totalAllCa, 2)} kg</span>
              </div>
            </div>
          </div>
        )}

        {/* Main Grand Total Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Expand Toggle */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            type="button"
            className="text-xs text-slate-400 hover:text-white font-bold flex items-center gap-1 shrink-0"
          >
            <span>肥料・成分別詳細</span>
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>

          {/* 3 Main Summary Pillars */}
          <div className="grid grid-cols-3 gap-2 sm:gap-6 flex-1 text-center max-w-2xl mx-auto">
            {/* Total Area */}
            <div>
              <span className="text-2xs sm:text-xs font-bold text-slate-400 block">
                ① 全圃場 総面積
              </span>
              <div className="flex items-baseline justify-center gap-0.5">
                <span
                  className={`text-xl sm:text-3xl font-black ${
                    isHighContrast ? 'text-yellow-300' : 'text-amber-400'
                  }`}
                >
                  {formatNum(totalTan, 2)}
                </span>
                <span className="text-xs font-bold text-slate-300">反</span>
              </div>
              <span className="hidden sm:inline text-2xs text-slate-400">
                ({formatNum(totalHa, 2)} ha)
              </span>
            </div>

            {/* Total Weight Required */}
            <div>
              <span className="text-2xs sm:text-xs font-bold text-slate-400 block">
                ② 全肥料 総必要量
              </span>
              <div className="flex items-baseline justify-center gap-0.5">
                <span
                  className={`text-xl sm:text-3xl font-black ${
                    isHighContrast ? 'text-yellow-300' : 'text-emerald-400'
                  }`}
                >
                  {formatNum(totalAllKg, 1)}
                </span>
                <span className="text-xs font-bold text-slate-300">kg</span>
              </div>
            </div>

            {/* Total Bags (20kg) */}
            <div>
              <span className="text-2xs sm:text-xs font-bold text-slate-400 block">
                ③ 全肥料 総20kg袋数
              </span>
              <div className="flex items-baseline justify-center gap-1">
                <span
                  className={`text-2xl sm:text-4xl font-black px-2.5 py-0.5 rounded-xl shadow-lg inline-block ${
                    isHighContrast
                      ? 'bg-yellow-400 text-black'
                      : 'bg-amber-500 text-slate-950 ring-2 ring-amber-300'
                  }`}
                >
                  {totalAllBags}
                </span>
                <span className="text-xs font-bold text-slate-300">袋</span>
              </div>
            </div>
          </div>

          {/* Action CSV button */}
          <button
            onClick={() => exportToCSV(fields, fertilizers)}
            type="button"
            className="hidden sm:flex bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-4 py-2.5 rounded-xl text-sm shadow-lg items-center gap-1.5 active:scale-95 transition shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>CSV保存</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
