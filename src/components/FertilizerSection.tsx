import React, { useState } from 'react';
import { Fertilizer, Field } from '../types';
import { FERTILIZER_PRESETS } from '../data/presets';
import {
  calculateNutrientPer10a,
  calculateTotalNutrientsPer10a,
  convertToTan,
  calculateBags,
  formatNum,
} from '../utils/calculator';
import {
  BookmarkPlus,
  Sparkles,
  Plus,
  Trash2,
  Copy,
  Check,
  Layers,
  MapPin,
  RefreshCw,
  Info,
} from 'lucide-react';
import { saveDocument, deleteDocument } from '../lib/firebase';
import { findFertilizerPrice, masterUnitPrice } from '../data/fertilizerPrices';

export interface ResolvedPrice {
  price: number; // 円/袋（税別）
  bagKg: number; // 規格 kg/袋
  source: 'manual' | 'master' | 'self';
  provisional?: boolean; // 新値未定のため旧値で計算
  tentative?: boolean; // 仮当て
  productName?: string; // 価格表の商品名
}

/** 肥料の実効単価を解決する（手入力 > 2026年価格マスタ > 未設定） */
export function resolveFertilizerPrice(fert: Fertilizer): ResolvedPrice | null {
  if (typeof fert.pricePerBag === 'number' && fert.pricePerBag > 0) {
    return { price: fert.pricePerBag, bagKg: fert.bagKg || 20, source: 'manual' };
  }
  const entry = findFertilizerPrice(fert.name);
  if (!entry) return null;
  if (entry.selfMade) {
    return { price: 0, bagKg: fert.bagKg || entry.bagKg, source: 'self', productName: entry.productName };
  }
  const price = masterUnitPrice(entry);
  if (price == null) return null;
  return {
    price,
    bagKg: fert.bagKg || entry.bagKg,
    source: 'master',
    provisional: entry.provisional,
    tentative: entry.tentative,
    productName: entry.productName,
  };
}

/** 金額（税別）: 重量kg ÷ 規格kg × 単価 */
export function fertilizerCost(totalKg: number, resolved: ResolvedPrice | null): number | null {
  if (!resolved || resolved.bagKg <= 0) return null;
  return (totalKg / resolved.bagKg) * resolved.price;
}

interface FertilizerSectionProps {
  fertilizers: Fertilizer[];
  setFertilizers: React.Dispatch<React.SetStateAction<Fertilizer[]>>;
  fields: Field[];
  setFields: React.Dispatch<React.SetStateAction<Field[]>>;
  savedFertilizers: Fertilizer[];
  onSaveCustomPreset: (fert: Fertilizer) => void;
  onDeleteCustomPreset: (id: string) => void;
  isHighContrast: boolean;
  selectedFieldId?: string | null;
}

export const FertilizerSection: React.FC<FertilizerSectionProps> = ({
  fertilizers,
  setFertilizers,
  fields,
  setFields,
  savedFertilizers,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  isHighContrast,
  selectedFieldId: initialSelectedFieldId,
}) => {
  // 選択中の対象: 'common' (全圃場共通デフォルト) または 圃場ID ('1', '2'...)
  const [targetMode, setTargetMode] = useState<string>(initialSelectedFieldId || 'common');
  const [showSavedNotification, setShowSavedNotification] = useState<string | null>(null);

  // 選択中圃場の取得
  const selectedField = targetMode !== 'common' ? fields.find((f) => f.id === targetMode) : null;
  const isFieldMode = Boolean(selectedField);

  // 現在編集対象の肥料リスト
  // 圃場個別設計があればそれを使い、なければ共通設計(またはそのコピー)を表示
  const activeFertilizers: Fertilizer[] = isFieldMode
    ? selectedField?.fertilizers || fertilizers
    : fertilizers;

  // 圃場固有施肥設計の更新ヘルパー関数
  const updateActiveFertilizers = (updater: (prev: Fertilizer[]) => Fertilizer[]) => {
    if (isFieldMode && selectedField) {
      const nextList = updater(activeFertilizers);
      const updatedField = { ...selectedField, fertilizers: nextList };
      setFields((prev) => prev.map((f) => (f.id === selectedField.id ? updatedField : f)));
      saveDocument('fields', updatedField);
    } else {
      setFertilizers((prev) => {
        const nextList = updater(prev);
        // 各共通肥料を保存
        nextList.forEach((item) => saveDocument('fertilizers', item));
        return nextList;
      });
    }
  };

  // 共通設計から現在圃場へコピー
  const handleCopyFromCommon = () => {
    if (!selectedField) return;
    if (confirm(`共通基本設計を「${selectedField.name}」にコピーして適用しますか？`)) {
      const copiedList = fertilizers.map((f) => ({ ...f, id: 'fert_f_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4) }));
      const updatedField = { ...selectedField, fertilizers: copiedList };
      setFields((prev) => prev.map((f) => (f.id === selectedField.id ? updatedField : f)));
      saveDocument('fields', updatedField);
    }
  };

  // 個別設定の解除 (共通設計の参照に戻す)
  const handleResetToCommon = () => {
    if (!selectedField) return;
    if (confirm(`「${selectedField.name}」の個別設計を解除し、共通設計に戻しますか？`)) {
      const updatedField = { ...selectedField, fertilizers: undefined };
      setFields((prev) => prev.map((f) => (f.id === selectedField.id ? updatedField : f)));
      saveDocument('fields', updatedField);
    }
  };

  // 10aあたりの成分合計
  const totals = calculateTotalNutrientsPer10a(activeFertilizers);

  // 圃場選択モード時の実際の面積・必要総重量・袋数計算
  const currentTan = selectedField ? convertToTan(selectedField.areaValue, selectedField.unit) : 0;

  // 肥料費の合算（税別）。単価は手入力 > 2026年価格マスタの順で解決する
  const per10aCost = activeFertilizers.reduce((s, f) => {
    const c = fertilizerCost(f.amountPer10a, resolveFertilizerPrice(f));
    return s + (c ?? 0);
  }, 0);
  const unpricedNames = activeFertilizers
    .filter((f) => !resolveFertilizerPrice(f))
    .map((f) => f.name);
  const fieldTotalCost = per10aCost * currentTan;

  // プリセット追加
  const handleAddPreset = (preset: Omit<Fertilizer, 'id' | 'amountPer10a'>) => {
    const newFertilizer: Fertilizer = {
      id: 'fert_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      name: preset.name,
      n: preset.n,
      p: preset.p,
      k: preset.k,
      mg: preset.mg,
      ca: preset.ca,
      amountPer10a: 20,
    };
    updateActiveFertilizers((prev) => [...prev, newFertilizer]);
  };

  // 新規空肥料追加
  const handleAddNewEmpty = () => {
    const newFertilizer: Fertilizer = {
      id: 'fert_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      name: `新規肥料 ${activeFertilizers.length + 1}`,
      n: 10,
      p: 10,
      k: 10,
      mg: 0,
      ca: 0,
      amountPer10a: 20,
    };
    updateActiveFertilizers((prev) => [...prev, newFertilizer]);
  };

  // 複製
  const handleDuplicate = (fert: Fertilizer) => {
    const dup: Fertilizer = {
      ...fert,
      id: 'fert_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      name: `${fert.name} (コピー)`,
    };
    updateActiveFertilizers((prev) => [...prev, dup]);
  };

  // 削除
  const handleRemove = (id: string) => {
    if (activeFertilizers.length <= 1) {
      alert('最低1種類の肥料が必要です。');
      return;
    }
    updateActiveFertilizers((prev) => prev.filter((f) => f.id !== id));
    if (!isFieldMode) {
      deleteDocument('fertilizers', id);
    }
  };

  // フィールド更新
  const handleUpdate = (id: string, key: keyof Fertilizer, val: any) => {
    updateActiveFertilizers((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [key]: val } : f))
    );
  };

  // 施肥量微調整
  const handleAdjustAmount = (id: string, delta: number) => {
    updateActiveFertilizers((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const next = Math.max(0, Math.round((f.amountPer10a + delta) * 10) / 10);
        return { ...f, amountPer10a: next };
      })
    );
  };

  // マイ保存
  const handleSavePreset = (fert: Fertilizer) => {
    if (!fert.name.trim()) return;
    onSaveCustomPreset(fert);
    setShowSavedNotification(fert.id);
    setTimeout(() => setShowSavedNotification(null), 2000);
  };

  return (
    <section
      className={`rounded-2xl p-4 sm:p-6 shadow-md transition-all ${
        isHighContrast
          ? 'bg-black text-white border-4 border-yellow-400'
          : 'bg-white text-gray-900 border-2 border-emerald-200'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-lg text-sm font-black ${
              isHighContrast ? 'bg-yellow-400 text-black' : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            施肥設計
          </span>
          <h2 className="text-xl sm:text-2xl font-black flex items-center gap-2">
            <Layers className="w-6 h-6 text-emerald-600" />
            圃場別 施肥設計 ＆ 併用成分計算
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
            登録数: {activeFertilizers.length}種類
          </span>
        </div>
      </div>

      {/* ★ 圃場選択タブ（全圃場共通 or 特定の圃場を選択） ★ */}
      <div className="mb-6 p-3 bg-slate-100 rounded-xl border border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-black text-gray-700 flex items-center gap-1">
            <MapPin className="w-4 h-4 text-emerald-600" />
            設計対象の圃場を選択:
          </span>
          {isFieldMode && (
            <div className="flex items-center gap-2">
              {selectedField?.fertilizers ? (
                <span className="text-2xs font-extrabold px-2 py-0.5 rounded bg-emerald-600 text-white">
                  個別カスタム設計適用中
                </span>
              ) : (
                <span className="text-2xs font-extrabold px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                  共通設計適用中
                </span>
              )}
            </div>
          )}
        </div>

        {/* 圃場切り替えボタンの横スクロールリスト */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {/* 全圃場共通ボタン */}
          <button
            type="button"
            onClick={() => setTargetMode('common')}
            className={`shrink-0 px-3 py-2 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer border ${
              targetMode === 'common'
                ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-emerald-50'
            }`}
          >
            <span>🌐 全圃場 共通デフォルト設計</span>
          </button>

          <span className="text-gray-300 font-bold shrink-0">|</span>

          {/* 各圃場ボタン */}
          {fields.map((field) => {
            const hasCustom = Boolean(field.fertilizers && field.fertilizers.length > 0);
            const tan = convertToTan(field.areaValue, field.unit);
            const isSelected = targetMode === field.id;

            return (
              <button
                key={field.id}
                type="button"
                onClick={() => setTargetMode(field.id)}
                className={`shrink-0 px-3 py-2 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer border ${
                  isSelected
                    ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                    : hasCustom
                    ? 'bg-emerald-50 text-emerald-950 border-emerald-300 hover:bg-emerald-100'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-emerald-50'
                }`}
              >
                <span>🌱 {field.name}</span>
                <span className="text-2xs font-normal opacity-80">
                  ({tan > 0 ? `${formatNum(tan, 1)}反` : '面積未設定'})
                </span>
                {hasCustom && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" title="個別設計あり" />
                )}
              </button>
            );
          })}
        </div>

        {/* 選択対象の案内・操作アクション */}
        {isFieldMode && selectedField && (
          <div className="mt-3 pt-2 border-t border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <span>
                対象: <strong className="text-emerald-900">{selectedField.name}</strong>{' '}
                ({currentTan > 0 ? `面積: ${formatNum(currentTan, 2)}反` : '面積未登録'})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyFromCommon}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-lg font-bold shadow-2xs flex items-center gap-1"
                title="共通の基本施肥設計をコピーして、この圃場用に個別編集します"
              >
                <Copy className="w-3.5 h-3.5 text-emerald-600" />
                <span>共通設計をコピーして個別編集</span>
              </button>
              {selectedField.fertilizers && (
                <button
                  type="button"
                  onClick={handleResetToCommon}
                  className="px-2.5 py-1 bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 rounded-lg font-bold shadow-2xs flex items-center gap-1"
                  title="個別設計を消去し、共通設計に戻します"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                  <span>共通設計に戻す</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Preset Quick Loader Buttons */}
      <div className="mb-5">
        <div className="flex items-center gap-1.5 mb-2 text-xs font-bold text-gray-600">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>ワンタップで肥料を追加（定番銘柄プリセット）:</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FERTILIZER_PRESETS.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAddPreset(p)}
              className={`text-xs font-extrabold px-2.5 py-1.5 rounded-lg border transition active:scale-95 flex items-center gap-1 cursor-pointer ${
                isHighContrast
                  ? 'bg-gray-800 border-yellow-400 text-yellow-300 hover:bg-gray-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Fertilizer List */}
      <div className="space-y-4 mb-6">
        {activeFertilizers.map((fert, index) => {
          const fnKg = calculateNutrientPer10a(fert.amountPer10a, fert.n);
          const fpKg = calculateNutrientPer10a(fert.amountPer10a, fert.p);
          const fkKg = calculateNutrientPer10a(fert.amountPer10a, fert.k);
          const fmgKg = calculateNutrientPer10a(fert.amountPer10a, fert.mg);
          const fcaKg = calculateNutrientPer10a(fert.amountPer10a, fert.ca);

          // 圃場選択時は、その圃場での実際の必要重量と袋数を提示
          const fieldFertKg = isFieldMode ? currentTan * fert.amountPer10a : 0;
          const fieldFertBags = isFieldMode ? calculateBags(fieldFertKg) : 0;

          // 単価（2026年価格マスタ or 手入力）と金額
          const resolved = resolveFertilizerPrice(fert);
          const per10aFertCost = fertilizerCost(fert.amountPer10a, resolved);
          const fieldFertCost = isFieldMode ? fertilizerCost(fieldFertKg, resolved) : null;

          return (
            <div
              key={fert.id}
              className={`p-4 rounded-xl border-2 transition-all ${
                isHighContrast
                  ? 'bg-gray-900 border-yellow-400 text-yellow-300'
                  : 'bg-slate-50 border-emerald-200 hover:border-emerald-300'
              }`}
            >
              {/* Card Title & Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    value={fert.name}
                    onChange={(e) => handleUpdate(fert.id, 'name', e.target.value)}
                    placeholder="肥料名 (例: 元肥 オール8)"
                    className={`font-black text-base sm:text-lg px-2.5 py-1 rounded-lg border focus:outline-none ${
                      isHighContrast
                        ? 'bg-black text-yellow-300 border-yellow-400'
                        : 'bg-white text-gray-900 border-gray-300 focus:border-emerald-600'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => handleSavePreset(fert)}
                    className="px-2 py-1 rounded bg-white text-emerald-700 border border-emerald-300 font-bold hover:bg-emerald-50 transition flex items-center gap-1"
                  >
                    {showSavedNotification === fert.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <BookmarkPlus className="w-3.5 h-3.5" />
                    )}
                    <span>保存</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(fert)}
                    className="px-2 py-1 rounded bg-white text-gray-700 border border-gray-300 font-bold hover:bg-gray-100 transition flex items-center gap-1"
                    title="この肥料を複製"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>複製</span>
                  </button>
                  {activeFertilizers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemove(fert.id)}
                      className="px-2 py-1 rounded bg-red-50 text-red-600 border border-red-200 font-bold hover:bg-red-100 transition flex items-center gap-1"
                      title="この肥料を削除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>削除</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Amount & Percentages Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-3">
                {/* 10a Amount */}
                <div className="sm:col-span-4 bg-white p-2.5 rounded-lg border border-gray-200">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    反当り(10a)施肥量 (kg)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={fert.amountPer10a || ''}
                      onChange={(e) =>
                        handleUpdate(fert.id, 'amountPer10a', parseFloat(e.target.value) || 0)
                      }
                      className="w-full text-xl font-black p-1 text-right rounded border border-emerald-500 bg-emerald-50/50 text-emerald-950 focus:outline-none"
                    />
                    <span className="text-xs font-bold shrink-0">kg</span>
                  </div>
                  <div className="flex gap-1 mt-1.5">
                    {[-10, -1, 1, 10].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleAdjustAmount(fert.id, val)}
                        className="flex-1 text-[11px] font-black py-0.5 rounded bg-gray-100 hover:bg-emerald-100 text-gray-800 border border-gray-300 cursor-pointer"
                      >
                        {val > 0 ? `+${val}` : val}
                      </button>
                    ))}
                  </div>
                </div>

                {/* % Ingredients Grid */}
                <div className="sm:col-span-8 grid grid-cols-5 gap-1.5 bg-white p-2.5 rounded-lg border border-gray-200">
                  {/* N */}
                  <div className="text-center">
                    <span className="block text-[11px] font-black text-emerald-700">N (窒素)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={fert.n || ''}
                      onChange={(e) => handleUpdate(fert.id, 'n', parseFloat(e.target.value) || 0)}
                      className="w-full text-center font-black p-1 rounded border border-emerald-300 bg-emerald-50 text-xs mt-1"
                    />
                    <span className="text-[10px] text-gray-500 font-bold">%</span>
                  </div>

                  {/* P */}
                  <div className="text-center">
                    <span className="block text-[11px] font-black text-red-700">P (リン酸)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={fert.p || ''}
                      onChange={(e) => handleUpdate(fert.id, 'p', parseFloat(e.target.value) || 0)}
                      className="w-full text-center font-black p-1 rounded border border-red-300 bg-red-50 text-xs mt-1"
                    />
                    <span className="text-[10px] text-gray-500 font-bold">%</span>
                  </div>

                  {/* K */}
                  <div className="text-center">
                    <span className="block text-[11px] font-black text-amber-700">K (カリ)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={fert.k || ''}
                      onChange={(e) => handleUpdate(fert.id, 'k', parseFloat(e.target.value) || 0)}
                      className="w-full text-center font-black p-1 rounded border border-amber-300 bg-amber-50 text-xs mt-1"
                    />
                    <span className="text-[10px] text-gray-500 font-bold">%</span>
                  </div>

                  {/* Mg */}
                  <div className="text-center">
                    <span className="block text-[11px] font-black text-indigo-700">Mg (苦土)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={fert.mg || ''}
                      onChange={(e) => handleUpdate(fert.id, 'mg', parseFloat(e.target.value) || 0)}
                      className="w-full text-center font-black p-1 rounded border border-indigo-300 bg-indigo-50 text-xs mt-1"
                    />
                    <span className="text-[10px] text-gray-500 font-bold">%</span>
                  </div>

                  {/* Ca */}
                  <div className="text-center">
                    <span className="block text-[11px] font-black text-purple-700">Ca (石灰)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={fert.ca || ''}
                      onChange={(e) => handleUpdate(fert.id, 'ca', parseFloat(e.target.value) || 0)}
                      className="w-full text-center font-black p-1 rounded border border-purple-300 bg-purple-50 text-xs mt-1"
                    />
                    <span className="text-[10px] text-gray-500 font-bold">%</span>
                  </div>
                </div>
              </div>

              {/* Price Row (2026年価格マスタ連携) */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-3">
                <div className="sm:col-span-8 bg-white p-2.5 rounded-lg border border-gray-200 flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">単価 (円/袋・税別)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={fert.pricePerBag ?? ''}
                      placeholder={resolved ? String(resolved.price) : '未設定'}
                      onChange={(e) =>
                        handleUpdate(fert.id, 'pricePerBag', e.target.value === '' ? undefined : parseFloat(e.target.value) || 0)
                      }
                      className="w-32 text-base font-black p-1 text-right rounded border border-gray-300 bg-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">規格 (kg/袋)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={fert.bagKg ?? ''}
                      placeholder={resolved ? String(resolved.bagKg) : '20'}
                      onChange={(e) =>
                        handleUpdate(fert.id, 'bagKg', e.target.value === '' ? undefined : parseFloat(e.target.value) || 0)
                      }
                      className="w-24 text-base font-black p-1 text-right rounded border border-gray-300 bg-white focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div className="text-xs font-bold pb-1">
                    {resolved ? (
                      resolved.source === 'self' ? (
                        <span className="px-2 py-1 rounded bg-slate-200 text-slate-700">自作（単価0円）</span>
                      ) : (
                        <span className="flex flex-wrap items-center gap-1">
                          <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                            {resolved.source === 'manual' ? '手入力の単価' : `2026価格表: ${resolved.productName}`}
                          </span>
                          {resolved.provisional && (
                            <span className="px-2 py-1 rounded bg-amber-100 text-amber-800 border border-amber-300">新値未定・旧値で計算</span>
                          )}
                          {resolved.tentative && (
                            <span className="px-2 py-1 rounded bg-amber-100 text-amber-800 border border-amber-300">仮当て</span>
                          )}
                        </span>
                      )
                    ) : (
                      <span className="px-2 py-1 rounded bg-red-50 text-red-600 border border-red-200">価格未設定（金額に含まれません）</span>
                    )}
                  </div>
                </div>
                <div className="sm:col-span-4 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                  <label className="block text-xs font-bold text-gray-700 mb-1">反当り金額 (税別)</label>
                  <div className="text-xl font-black text-amber-800 text-right">
                    {per10aFertCost != null ? `¥${formatNum(Math.round(per10aFertCost), 0)}` : '―'}
                  </div>
                  <span className="text-[10px] text-gray-500 font-bold block text-right">/ 10a（税込 ¥{per10aFertCost != null ? formatNum(Math.round(per10aFertCost * 1.1), 0) : '―'}）</span>
                </div>
              </div>

              {/* Single Fertilizer Breakdown */}
              <div className="bg-emerald-900/10 p-2.5 rounded-lg text-xs flex flex-wrap justify-between items-center gap-2 font-bold text-gray-800">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-900 font-extrabold">10aあたり成分:</span>
                  <div className="flex gap-2">
                    <span>N: <strong className="text-emerald-700">{formatNum(fnKg, 2)}</strong>kg</span>
                    <span>P: <strong className="text-red-700">{formatNum(fpKg, 2)}</strong>kg</span>
                    <span>K: <strong className="text-amber-700">{formatNum(fkKg, 2)}</strong>kg</span>
                    <span>Mg: <strong className="text-indigo-700">{formatNum(fmgKg, 2)}</strong>kg</span>
                    <span>Ca: <strong className="text-purple-700">{formatNum(fcaKg, 2)}</strong>kg</span>
                  </div>
                </div>

                {isFieldMode && selectedField && (
                  <div className="bg-emerald-800 text-white px-2.5 py-1 rounded-md font-black flex items-center gap-2">
                    <span>【{selectedField.name} ({formatNum(currentTan, 1)}反) 必要量】:</span>
                    <span className="text-amber-300">{formatNum(fieldFertKg, 1)} kg</span>
                    <span className="bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded text-2xs font-black">
                      {fieldFertBags} 袋
                    </span>
                    {fieldFertCost != null && (
                      <span className="text-amber-300">約 ¥{formatNum(Math.round(fieldFertCost), 0)} (税別)</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add New Fertilizer Button */}
      <button
        type="button"
        onClick={handleAddNewEmpty}
        className="w-full py-3 rounded-xl border-2 border-dashed border-emerald-400 text-emerald-800 font-black text-sm bg-emerald-50 hover:bg-emerald-100 transition flex items-center justify-center gap-2 mb-6 shadow-sm active:scale-98 cursor-pointer"
      >
        <Plus className="w-5 h-5 text-emerald-600" />
        <span>+ 併用する肥料を追加する</span>
      </button>

      {/* 【合算結果】反当り ＆ 圃場必要量結果 */}
      <div
        className={`rounded-2xl p-4 sm:p-5 shadow-inner transition-colors ${
          isHighContrast
            ? 'bg-yellow-400 text-black border-4 border-yellow-500'
            : 'bg-slate-900 text-white border-2 border-slate-700'
        }`}
      >
        <div className="flex flex-wrap justify-between items-center mb-3 pb-2 border-b border-gray-700/50">
          <span className="text-sm sm:text-base font-black tracking-wide flex items-center gap-1.5">
            <span className="text-amber-400">⚡</span>
            {isFieldMode && selectedField ? (
              <span>【{selectedField.name} ({formatNum(currentTan, 2)}反)】 施肥計算結果</span>
            ) : (
              <span>【全{activeFertilizers.length}肥料 合算】反当り(10a) 総投入成分量</span>
            )}
          </span>
          {isFieldMode && selectedField ? (
            <div className="text-xs font-bold text-amber-300 bg-amber-950/80 border border-amber-500/50 px-2.5 py-1 rounded-lg">
              総必要量: {formatNum(activeFertilizers.reduce((s, f) => s + currentTan * f.amountPer10a, 0), 1)}kg ({calculateBags(activeFertilizers.reduce((s, f) => s + currentTan * f.amountPer10a, 0))}袋)
            </div>
          ) : (
            <span className="text-xs font-semibold opacity-80">
              登録肥料の投入量を10aあたりで合算
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3 text-center">
          {/* N Result */}
          <div
            className={`p-3 rounded-xl border flex flex-col justify-center ${
              isHighContrast
                ? 'bg-black text-yellow-300 border-yellow-500'
                : 'bg-slate-800/90 border-emerald-500/50'
            }`}
          >
            <span className="text-xs font-black text-emerald-400 block mb-0.5">窒素 N</span>
            <div>
              <span className="text-2xl sm:text-3xl font-black leading-none text-emerald-300">
                {formatNum(isFieldMode ? totals.n * currentTan : totals.n, 2)}
              </span>
              <span className="text-xs ml-1 opacity-80">kg</span>
            </div>
            {isFieldMode && (
              <span className="text-2xs text-slate-400 block mt-1">10aあたり {formatNum(totals.n, 2)}kg</span>
            )}
          </div>

          {/* P Result */}
          <div
            className={`p-3 rounded-xl border flex flex-col justify-center ${
              isHighContrast
                ? 'bg-black text-yellow-300 border-yellow-500'
                : 'bg-slate-800/90 border-red-500/50'
            }`}
          >
            <span className="text-xs font-black text-red-400 block mb-0.5">リン酸 P</span>
            <div>
              <span className="text-2xl sm:text-3xl font-black leading-none text-red-300">
                {formatNum(isFieldMode ? totals.p * currentTan : totals.p, 2)}
              </span>
              <span className="text-xs ml-1 opacity-80">kg</span>
            </div>
            {isFieldMode && (
              <span className="text-2xs text-slate-400 block mt-1">10aあたり {formatNum(totals.p, 2)}kg</span>
            )}
          </div>

          {/* K Result */}
          <div
            className={`p-3 rounded-xl border flex flex-col justify-center ${
              isHighContrast
                ? 'bg-black text-yellow-300 border-yellow-500'
                : 'bg-slate-800/90 border-amber-500/50'
            }`}
          >
            <span className="text-xs font-black text-amber-400 block mb-0.5">カリ K</span>
            <div>
              <span className="text-2xl sm:text-3xl font-black leading-none text-amber-300">
                {formatNum(isFieldMode ? totals.k * currentTan : totals.k, 2)}
              </span>
              <span className="text-xs ml-1 opacity-80">kg</span>
            </div>
            {isFieldMode && (
              <span className="text-2xs text-slate-400 block mt-1">10aあたり {formatNum(totals.k, 2)}kg</span>
            )}
          </div>

          {/* Mg Result */}
          <div
            className={`p-3 rounded-xl border flex flex-col justify-center ${
              isHighContrast
                ? 'bg-black text-yellow-300 border-yellow-500'
                : 'bg-slate-800/90 border-indigo-500/50'
            }`}
          >
            <span className="text-xs font-black text-indigo-300 block mb-0.5">マグネシウム Mg</span>
            <div>
              <span className="text-2xl sm:text-3xl font-black leading-none text-indigo-200">
                {formatNum(isFieldMode ? totals.mg * currentTan : totals.mg, 2)}
              </span>
              <span className="text-xs ml-1 opacity-80">kg</span>
            </div>
            {isFieldMode && (
              <span className="text-2xs text-slate-400 block mt-1">10aあたり {formatNum(totals.mg, 2)}kg</span>
            )}
          </div>

          {/* Ca Result */}
          <div
            className={`p-3 rounded-xl border flex flex-col justify-center col-span-2 sm:col-span-1 ${
              isHighContrast
                ? 'bg-black text-yellow-300 border-yellow-500'
                : 'bg-slate-800/90 border-purple-500/50'
            }`}
          >
            <span className="text-xs font-black text-purple-300 block mb-0.5">カルシウム Ca</span>
            <div>
              <span className="text-2xl sm:text-3xl font-black leading-none text-purple-200">
                {formatNum(isFieldMode ? totals.ca * currentTan : totals.ca, 2)}
              </span>
              <span className="text-xs ml-1 opacity-80">kg</span>
            </div>
            {isFieldMode && (
              <span className="text-2xs text-slate-400 block mt-1">10aあたり {formatNum(totals.ca, 2)}kg</span>
            )}
          </div>
        </div>

        {/* 肥料費合計（2026年価格マスタ連携） */}
        <div className="mt-3 pt-3 border-t border-gray-700/50 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-black flex items-center gap-1.5">
            <span>💰</span>
            {isFieldMode && selectedField ? (
              <span>【{selectedField.name}】肥料費合計</span>
            ) : (
              <span>反当り(10a) 肥料費合計</span>
            )}
          </span>
          <div className="text-right">
            <span className="text-xl sm:text-2xl font-black text-amber-300">
              ¥{formatNum(Math.round(isFieldMode ? fieldTotalCost : per10aCost), 0)}
            </span>
            <span className="text-xs ml-1 opacity-80">(税別)</span>
            <span className="text-xs ml-2 opacity-80">
              税込 ¥{formatNum(Math.round((isFieldMode ? fieldTotalCost : per10aCost) * 1.1), 0)}
            </span>
            {isFieldMode && (
              <span className="text-2xs text-slate-400 block">反当り ¥{formatNum(Math.round(per10aCost), 0)} (税別)</span>
            )}
          </div>
        </div>
        {unpricedNames.length > 0 && (
          <p className="text-2xs mt-1.5 text-amber-200/90 font-bold">
            ※ 価格未設定のため金額に含まれていない肥料: {unpricedNames.join('、')}
          </p>
        )}
      </div>

      {/* Saved Custom Fertilizer List */}
      {savedFertilizers.length > 0 && (
        <div className="mt-4 pt-3 border-t border-gray-200 text-xs">
          <span className="text-gray-500 font-bold block mb-1.5">保存済みMy肥料（クリックで追加）:</span>
          <div className="flex flex-wrap gap-1.5">
            {savedFertilizers.map((sf) => (
              <span
                key={sf.id}
                className="inline-flex items-center gap-1 bg-gray-100 hover:bg-emerald-50 px-2.5 py-1 rounded-lg text-gray-800 border border-gray-300 font-bold transition"
              >
                <button
                  type="button"
                  onClick={() => handleAddPreset(sf)}
                  className="hover:underline flex items-center gap-1 text-emerald-900 cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-emerald-600" />
                  <span>{sf.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomPreset(sf.id)}
                  className="text-red-500 hover:text-red-700 ml-1 font-black cursor-pointer"
                  title="My肥料を削除"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
