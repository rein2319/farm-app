import React, { useState } from 'react';
import { Field, AreaUnit, Fertilizer } from '../types';
import { FieldMapPicker } from './FieldMapPicker';
import { saveDocument, deleteDocument } from '../lib/firebase';
import { PDF_FIELD_DATA, extractPdfFieldNum, sortFieldsByNumber } from '../data/pdfFieldData';
import {
  convertToTan,
  convertFromTan,
  calculateNutrientPer10a,
  calculateBags,
  formatNum,
  getUnitLabel,
} from '../utils/calculator';
import { Plus, Trash2, Edit2, Copy, Layers, AlertCircle, MapPin, Map, X, FileText, CheckCircle2, StickyNote, Save } from 'lucide-react';

interface FieldSectionProps {
  fields: Field[];
  setFields: React.Dispatch<React.SetStateAction<Field[]>>;
  fertilizers: Fertilizer[];
  isHighContrast: boolean;
}

export const FieldSection: React.FC<FieldSectionProps> = ({
  fields,
  setFields,
  fertilizers,
  isHighContrast,
}) => {
  const [name, setName] = useState('');
  const [areaValue, setAreaValue] = useState<string>('');
  const [unit, setUnit] = useState<AreaUnit>('tan');
  const [note, setNote] = useState<string>('');
  const [lat, setLat] = useState<number | undefined>(undefined);
  const [lng, setLng] = useState<number | undefined>(undefined);
  const [address, setAddress] = useState<string | undefined>(undefined);
  const [editingId, setEditingId] = useState<string | null>(null);

  // 各カードでのメモ直接編集用の状態 (fieldId -> editing text)
  const [editingNotes, setEditingNotes] = useState<{ [fieldId: string]: string }>({});

  // 地図ピッカーモーダルの開閉
  const [showMapPicker, setShowMapPicker] = useState(false);

  // 一括生成用 state
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchPrefix, setBatchPrefix] = useState('田んぼ');
  const [batchCount, setBatchCount] = useState<number>(3);
  const [batchArea, setBatchArea] = useState<number>(3);

  // PDF施肥計画データからの面積一括自動反映モーダル
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [autoAppliedNotice, setAutoAppliedNotice] = useState<string | null>(null);

  // 既存登録圃場へのPDF面積自動セット
  const handleApplyPdfDataToFields = () => {
    if (fields.length === 0) {
      handleImportAllPdfFields();
      return;
    }

    let updatedCount = 0;
    const updatedFields = fields.map((f, idx) => {
      // 精密スマートマッチングで号区番号を取得
      const targetNum = extractPdfFieldNum(f.name, idx, f.id);
      const pdfRecord = PDF_FIELD_DATA[targetNum];
      if (pdfRecord) {
        updatedCount++;
        const updated: Field = {
          ...f,
          // 名前は変更せずそのまま維持
          areaValue: pdfRecord.area,
          unit: 'tan' as AreaUnit,
        };
        saveDocument('fields', updated);
        return updated;
      }
      return f;
    });

    setFields(updatedFields);
    setAutoAppliedNotice(`全${updatedCount}件の圃場にPDF記載の正確な面積（反）を自動反映・保存しました！`);
    setShowPdfModal(false);
    setTimeout(() => setAutoAppliedNotice(null), 6000);
  };

  // 全57区画を一括新規登録・完全同期
  const handleImportAllPdfFields = () => {
    const newFields: Field[] = [];
    Object.entries(PDF_FIELD_DATA).forEach(([numStr, record]) => {
      const num = parseInt(numStr, 10);
      const f: Field = {
        id: 'pdf_field_' + num,
        name: `${num}号区`,
        areaValue: record.area,
        unit: 'tan',
      };
      newFields.push(f);
      saveDocument('fields', f);
    });

    setFields(newFields);
    setAutoAppliedNotice('施肥計画PDF（1号区〜57号区）の全57圃場を一括同期登録し、各面積を正確に適用しました！');
    setShowPdfModal(false);
    setTimeout(() => setAutoAppliedNotice(null), 6000);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    // 新規登録時のみ、名前の中の数字に合わせてPDFの面積を自動セット
    if (!editingId && (!areaValue || areaValue === '0')) {
      const num = extractPdfFieldNum(val, -1);
      if (PDF_FIELD_DATA[num]) {
        setAreaValue(PDF_FIELD_DATA[num].area.toString());
        setUnit('tan');
      }
    }
  };

  // 単一の圃場にPDFの面積をセット
  const handleApplyPdfToSingleField = (field: Field, idx: number, overrideNum?: number) => {
    const targetNum = overrideNum ?? extractPdfFieldNum(field.name, idx, field.id);
    const pdfRecord = PDF_FIELD_DATA[targetNum];
    if (pdfRecord) {
      const updated: Field = {
        ...field,
        areaValue: pdfRecord.area,
        unit: 'tan',
      };
      saveDocument('fields', updated);
      setFields((prev) => prev.map((f) => (f.id === field.id ? updated : f)));
      setAutoAppliedNotice(`「${field.name}」に ${pdfRecord.number}号区のPDF面積 (${pdfRecord.area}反) を反映・保存しました！`);
      setTimeout(() => setAutoAppliedNotice(null), 5000);
    } else {
      alert(`指定された${targetNum}号区のPDFデータが見つかりませんでした。`);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const parsedArea = parseFloat(areaValue);
    const areaNum = isNaN(parsedArea) || parsedArea < 0 ? 0 : parsedArea;

    if (editingId) {
      const updated: Field = {
        id: editingId,
        name: name.trim(),
        areaValue: areaNum,
        unit,
        note: note.trim(),
        lat,
        lng,
        address,
      };
      setFields((prev) => prev.map((f) => (f.id === editingId ? updated : f)));
      saveDocument('fields', updated);
      setEditingId(null);
    } else {
      const newField: Field = {
        id: Date.now().toString(),
        name: name.trim(),
        areaValue: areaNum,
        unit,
        note: note.trim(),
        lat,
        lng,
        address,
      };
      setFields((prev) => [...prev, newField]);
      saveDocument('fields', newField);
    }

    setName('');
    setAreaValue('');
    setNote('');
    setLat(undefined);
    setLng(undefined);
    setAddress(undefined);
  };

  const handleEdit = (field: Field) => {
    setEditingId(field.id);
    setName(field.name);
    setAreaValue(field.areaValue && field.areaValue > 0 ? field.areaValue.toString() : '');
    setUnit(field.unit);
    setNote(field.note || field.memo || '');
    setLat(field.lat);
    setLng(field.lng);
    setAddress(field.address);
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const handleSaveCardNote = (field: Field, newNoteText: string) => {
    const updated: Field = {
      ...field,
      note: newNoteText.trim(),
    };
    setFields((prev) => prev.map((f) => (f.id === field.id ? updated : f)));
    saveDocument('fields', updated);
    setAutoAppliedNotice(`「${field.name}」のメモを更新・保存しました！`);
    setTimeout(() => setAutoAppliedNotice(null), 4000);
  };

  const handleDelete = (id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
    deleteDocument('fields', id);
  };

  const handleDuplicate = (field: Field) => {
    const dup: Field = {
      ...field,
      id: Date.now().toString(),
      name: `${field.name} (コピー)`,
    };
    setFields((prev) => [...prev, dup]);
    saveDocument('fields', dup);
  };

  const handleQuickAddArea = (addVal: number) => {
    const current = parseFloat(areaValue) || 0;
    setAreaValue((current + addVal).toFixed(2));
  };

  const handleGenerateBatch = () => {
    if (!batchPrefix || batchCount <= 0) return;
    const areaNum = isNaN(batchArea) || batchArea < 0 ? 0 : batchArea;
    const newFields: Field[] = [];
    for (let i = 1; i <= batchCount; i++) {
      const f: Field = {
        id: (Date.now() + i).toString(),
        name: `${batchPrefix}${i}号区`,
        areaValue: areaNum,
        unit: 'tan',
      };
      newFields.push(f);
      saveDocument('fields', f);
    }
    setFields((prev) => [...prev, ...newFields]);
    setShowBatchModal(false);
  };

  const handleSelectMapLocation = (loc: { lat: number; lng: number; address?: string }) => {
    setLat(loc.lat);
    setLng(loc.lng);
    if (loc.address) setAddress(loc.address);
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
            仕様2
          </span>
          <h2 className="text-xl sm:text-2xl font-black">
            2. 圃場一覧・面積管理 ＆ 肥料必要量計算
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleApplyPdfDataToFields}
            type="button"
            className="text-xs font-black px-3.5 py-2 rounded-xl border border-amber-500 bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center gap-1.5 active:scale-95 transition shadow-sm cursor-pointer"
            title="添付施肥計画PDFの全57圃場の面積をワンタップで一括直接反映"
          >
            <FileText className="w-4 h-4 text-amber-900" />
            <span>⚡ PDF全57圃場の面積を一括反映</span>
          </button>

          <button
            onClick={() => setShowPdfModal(true)}
            type="button"
            className="text-xs font-bold px-2.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 flex items-center gap-1 active:scale-95 transition cursor-pointer"
            title="PDFデータの内訳確認"
          >
            <span>📄 PDF一覧確認</span>
          </button>

          <button
            onClick={() => setShowMapPicker(true)}
            type="button"
            className="text-xs font-black px-3 py-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 flex items-center gap-1 active:scale-95 transition"
          >
            <Map className="w-4 h-4 text-sky-600" />
            <span>Googleマップで全圃場を表示/位置登録</span>
          </button>

          <button
            onClick={() => setShowBatchModal(!showBatchModal)}
            type="button"
            className="text-xs font-bold px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 flex items-center gap-1 active:scale-95 transition"
          >
            <Layers className="w-4 h-4" />
            <span>一括自動生成</span>
          </button>
        </div>
      </div>

      {/* 自動反映完了通知バナー */}
      {autoAppliedNotice && (
        <div className="mb-4 p-3.5 bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-between gap-2 border-2 border-emerald-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
            <span>{autoAppliedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setAutoAppliedNotice(null)}
            className="p-1 hover:bg-emerald-600 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 全圃場の合計面積サマリーカード */}
      {fields.length > 0 && (() => {
        const totalTan = fields.reduce((sum, f) => sum + convertToTan(f.areaValue, f.unit), 0);
        const totalHa = convertFromTan(totalTan, 'ha');
        const totalSqm = convertFromTan(totalTan, 'sqm');

        return (
          <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-emerald-800 to-teal-900 text-white shadow-md flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-2xs font-extrabold text-emerald-200 uppercase tracking-wider block mb-1">
                🌾 全登録圃場 （{fields.length}筆/区画） の合計面積
              </span>
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl sm:text-3xl font-black text-amber-300">
                  {formatNum(totalTan, 2)} <span className="text-base text-white">反 (10a)</span>
                </span>
                <span className="text-lg font-bold text-emerald-100">
                  / {formatNum(totalHa, 3)} ha
                </span>
                <span className="text-sm font-medium text-emerald-200">
                  ({formatNum(totalSqm, 1)} ㎡)
                </span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-2xs font-bold text-emerald-200 block">作業記録フォーム連動:</span>
              <span className="text-xs font-bold bg-emerald-700/80 px-3 py-1 rounded-lg border border-emerald-500 inline-block mt-1">
                作業日誌の「対象圃場」プルダウンに即時自動反映されます
              </span>
            </div>
          </div>
        );
      })()}

      {/* PDF 面積一括自動読み込みモーダル */}
      {showPdfModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border-2 border-emerald-300 overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 bg-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-300" />
                <h3 className="font-black text-base">施肥計画PDFからの全57圃場 面積一括自動セット</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPdfModal(false)}
                className="p-1 text-white/80 hover:text-white rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs text-gray-800">
              <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-300 text-amber-950 font-bold space-y-1">
                <p className="flex items-center gap-1.5 text-sm font-black text-amber-900">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                  PDFデータ解析完了（1号区〜57号区 / 全57筆）
                </p>
                <p className="text-2xs leading-relaxed text-amber-900/90 font-normal">
                  添付いただいた「施肥計画書PDF」から全57圃場の番号および面積(反数)を正確に読み取りました。下のボタンを押すだけで一括自動反映・新規自動作成ができます。
                </p>
              </div>

              {/* 操作選択アクション */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleApplyPdfDataToFields}
                  className="p-3.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-black text-xs text-left shadow-md transition active:scale-98 flex flex-col gap-1 cursor-pointer"
                >
                  <span className="text-sm font-black text-amber-300">
                    ① 登録済み圃場にPDFの面積を更新 ({fields.length}件対象)
                  </span>
                  <span className="text-2xs opacity-90 font-normal">
                    「1号区」「2区」等の名前の番号順に合わせて、PDFの面積(反)を自動適用します。
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleImportAllPdfFields}
                  className="p-3.5 bg-slate-900 hover:bg-black text-white rounded-xl font-black text-xs text-left shadow-md transition active:scale-98 flex flex-col gap-1 cursor-pointer"
                >
                  <span className="text-sm font-black text-emerald-300">
                    ② PDFの1〜57号区を新規一括登録
                  </span>
                  <span className="text-2xs opacity-90 font-normal">
                    PDF記載の全57圃場（1号区〜57号区）を一括生成し、それぞれの正確な面積を自動入力します。
                  </span>
                </button>
              </div>

              {/* PDFデータ一覧テーブルプレビュー */}
              <div className="mt-4 pt-3 border-t border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-extrabold text-gray-700 text-xs">
                    📄 施肥計画PDFから検出された圃場・面積データ一覧 ({Object.keys(PDF_FIELD_DATA).length}件):
                  </span>
                </div>
                <div className="border border-gray-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto bg-slate-50">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-200 text-gray-700 sticky top-0 font-bold">
                      <tr>
                        <th className="p-2 w-16">圃場番号</th>
                        <th className="p-2">圃場名</th>
                        <th className="p-2 text-right">PDF記載面積</th>
                        <th className="p-2">作付品種 / 栽培区分</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                      {Object.values(PDF_FIELD_DATA).map((rec) => (
                        <tr key={rec.number} className="hover:bg-emerald-50/60">
                          <td className="p-2 font-black text-emerald-800">{rec.number}号</td>
                          <td className="p-2 font-bold">{rec.number}号区</td>
                          <td className="p-2 text-right font-black text-emerald-700">
                            {rec.area > 0 ? `${rec.area} 反` : '未設定 (0)'}
                          </td>
                          <td className="p-2 text-gray-600">
                            {rec.variety || '-'} <span className="text-2xs text-gray-400">({rec.type || '-'})</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-gray-100 border-t border-gray-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPdfModal(false)}
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold rounded-xl text-xs cursor-pointer"
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Generator Modal / Drawer */}
      {showBatchModal && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-950 space-y-3">
          <div className="flex justify-between items-center font-black text-sm text-amber-900">
            <span>⚡ 複数圃場の一括自動生成（連続入力の手間削減）</span>
            <button
              onClick={() => setShowBatchModal(false)}
              className="text-xs bg-amber-200 px-2 py-0.5 rounded font-bold"
            >
              閉じる
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold mb-1">圃場名プレフィックス</label>
              <input
                type="text"
                value={batchPrefix}
                onChange={(e) => setBatchPrefix(e.target.value)}
                className="w-full p-2 border border-amber-300 rounded bg-white font-bold text-sm"
                placeholder="例: 西田"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">作成数 (枚/筆)</label>
              <input
                type="number"
                min="1"
                max="20"
                value={batchCount}
                onChange={(e) => setBatchCount(parseInt(e.target.value) || 1)}
                className="w-full p-2 border border-amber-300 rounded bg-white font-bold text-sm"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">各面積 (反)</label>
              <input
                type="number"
                step="0.1"
                value={batchArea}
                onChange={(e) => setBatchArea(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-amber-300 rounded bg-white font-bold text-sm"
              />
            </div>
          </div>
          <button
            onClick={handleGenerateBatch}
            type="button"
            className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black py-2 rounded-lg text-sm shadow transition"
          >
            「{batchPrefix}1号区」〜「{batchPrefix}{batchCount}号区」 ({batchArea}反) をまとめて追加
          </button>
        </div>
      )}

      {/* Field Input Form */}
      <form
        onSubmit={handleFormSubmit}
        className={`p-4 rounded-2xl border-2 mb-6 ${
          isHighContrast
            ? 'bg-gray-900 border-yellow-400'
            : 'bg-emerald-50/70 border-emerald-300'
        }`}
      >
        {/* PDF Quick Select Option inside Form */}
        <div className="mb-3 p-2.5 bg-amber-50 rounded-xl border border-amber-300 flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-black text-amber-950 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-amber-700" />
            <span>📄 PDF施肥計画から号区を選んで面積(反)を自動入力:</span>
          </label>
          <select
            defaultValue=""
            onChange={(e) => {
              const selectedNum = parseInt(e.target.value, 10);
              if (!isNaN(selectedNum)) {
                const pdfRec = PDF_FIELD_DATA[selectedNum];
                if (pdfRec) {
                  setAreaValue(pdfRec.area.toString());
                  setUnit('tan');
                }
              }
            }}
            className="text-xs font-black py-1.5 px-3 rounded-lg border-2 border-amber-400 bg-white text-amber-950 hover:bg-amber-100/60 focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer"
          >
            <option value="" disabled>
              -- 号区を選択して反数をセット --
            </option>
            {Object.entries(PDF_FIELD_DATA).map(([nStr, rec]) => (
              <option key={nStr} value={nStr}>
                {rec.number}号区 ({rec.area}反)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          {/* Field Name */}
          <div className="sm:col-span-5">
            <label className="block text-xs font-black mb-1">
              圃場名 (田・畑・ハウスの名前) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="例: 1号区, 川西1号田, 東ハウスA"
              className={`w-full p-3 text-base font-bold rounded-xl border-2 transition focus:outline-none ${
                isHighContrast
                  ? 'bg-black border-yellow-400 text-yellow-300'
                  : 'bg-white border-gray-300 text-gray-900 focus:border-emerald-600'
              }`}
            />
          </div>

          {/* Area & Unit */}
          <div className="sm:col-span-4 flex gap-1.5">
            <div className="w-2/3">
              <label className="block text-xs font-black mb-1 flex items-center justify-between">
                <span>面積数字 <span className="text-gray-500 font-normal text-2xs">(任意)</span></span>
                <span className="text-2xs font-normal text-emerald-800 font-bold">未入力登録可</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9.]*"
                  value={areaValue}
                  onChange={(e) => {
                    // 数字と小数点のみ入力許可（自由入力）
                    const val = e.target.value.replace(/[^0-9.]/g, '');
                    setAreaValue(val);
                  }}
                  placeholder="未入力可 (例: 3.5)"
                  className={`w-full p-2.5 pr-8 text-xl font-black rounded-xl border-2 text-right transition focus:outline-none ${
                    isHighContrast
                      ? 'bg-black border-yellow-400 text-yellow-300'
                      : 'bg-white border-gray-300 text-gray-900 focus:border-emerald-600'
                  }`}
                />
                {areaValue && (
                  <button
                    type="button"
                    onClick={() => setAreaValue('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-full"
                    title="面積数字を消去"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="w-1/3">
              <label className="block text-xs font-black mb-1">単位</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as AreaUnit)}
                className={`w-full p-3 text-sm font-black rounded-xl border-2 transition ${
                  isHighContrast
                    ? 'bg-black border-yellow-400 text-yellow-300'
                    : 'bg-white border-gray-300 text-gray-900'
                }`}
              >
                <option value="tan">反 (10a)</option>
                <option value="ha">ha</option>
                <option value="sqm">㎡</option>
                <option value="a">a</option>
              </select>
            </div>
          </div>

          {/* Submit Button */}
          <div className="sm:col-span-3">
            <button
              type="submit"
              className={`w-full py-3.5 px-4 rounded-xl font-black text-base shadow-md active:scale-95 transition flex items-center justify-center gap-1.5 ${
                editingId
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                  : isHighContrast
                  ? 'bg-yellow-400 hover:bg-yellow-300 text-black'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <Plus className="w-5 h-5 stroke-[3]" />
              <span>{editingId ? '圃場を更新' : '圃場を追加'}</span>
            </button>
          </div>
        </div>

        {/* Memo Input Field */}
        <div className="mt-3">
          <label className="block text-xs font-black mb-1 flex items-center gap-1.5 text-gray-800">
            <StickyNote className="w-4 h-4 text-amber-600" />
            <span>圃場メモ・特記事項 <span className="text-gray-500 font-normal text-2xs">(複数行入力可: 品種、前作、作業記録、注意点など)</span></span>
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={"例:\n・コシヒカリ栽培区\n・水持ち良好\n・入口幅が狭いため大型機械進入時注意"}
            className={`w-full p-2.5 text-sm font-bold rounded-xl border-2 transition focus:outline-none leading-relaxed ${
              isHighContrast
                ? 'bg-black border-yellow-400 text-yellow-300'
                : 'bg-white border-gray-300 text-gray-900 focus:border-emerald-600'
            }`}
          />
        </div>

        {/* Map Location Selector Bar & Embedded Preview */}
        <div className="mt-3 p-3 bg-white rounded-xl border border-emerald-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="text-xs">
                <span className="font-extrabold text-gray-800">位置情報 (Google Map 連携): </span>
                {lat && lng ? (
                  <span className="font-mono text-emerald-700 font-bold ml-1">
                    緯度: {lat.toFixed(5)}, 経度: {lng.toFixed(5)}
                  </span>
                ) : (
                  <span className="text-gray-400 ml-1">未指定（ピン位置・圃場名から地図を表示します）</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowMapPicker(true)}
              className="bg-sky-600 hover:bg-sky-700 text-white font-extrabold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 active:scale-95 transition shadow-2xs cursor-pointer"
            >
              <Map className="w-3.5 h-3.5" />
              <span>{lat && lng ? 'ピン位置を画面上で変更' : '📍 ピンを刺して位置を登録'}</span>
            </button>
          </div>

          {/* フォーム入力中のリアルタイム地図表示 */}
          <div className="w-full h-48 sm:h-56 rounded-xl overflow-hidden border border-emerald-300 shadow-inner bg-gray-100">
            <iframe
              title="Current Form Map Preview"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              src={
                lat && lng
                  ? `https://maps.google.com/maps?q=${lat},${lng}&t=k&z=16&output=embed`
                  : `https://maps.google.com/maps?q=${encodeURIComponent(name || '日本')}&t=k&z=14&output=embed`
              }
            />
          </div>
        </div>

        {/* Quick Area Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2 border-t border-emerald-200/50 text-xs">
          <span className="font-bold text-gray-700">ワンタップ入力:</span>
          {[0.5, 1.0, 1.5, 2.0, 3.0, 5.0, 10.0].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setAreaValue(val.toString())}
              className="px-2.5 py-1 bg-white hover:bg-emerald-100 border border-emerald-300 rounded-lg font-black text-emerald-900 shadow-2xs cursor-pointer active:scale-95 transition"
              title={`${val}に数字を直接セット`}
            >
              {val}{unit === 'tan' ? '反' : unit === 'ha' ? 'ha' : 'a'}
            </button>
          ))}
          <span className="text-gray-300 font-bold mx-1">|</span>
          <span className="font-bold text-gray-500">加算:</span>
          {[0.5, 1.0].map((val) => (
            <button
              key={`add-${val}`}
              type="button"
              onClick={() => handleQuickAddArea(val)}
              className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 rounded-lg font-bold text-emerald-950 shadow-2xs cursor-pointer active:scale-95 transition"
              title={`${val}を加算`}
            >
              +{val}
            </button>
          ))}
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
                setAreaValue('');
                setLat(undefined);
                setLng(undefined);
              }}
              className="ml-auto text-red-600 hover:underline font-bold"
            >
              編集キャンセル
            </button>
          )}
        </div>
      </form>

      {/* Registered Field List */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-base font-black flex items-center gap-2">
            <span>登録済み圃場一覧</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                isHighContrast
                  ? 'bg-yellow-400 text-black'
                  : 'bg-emerald-600 text-white'
              }`}
            >
              {fields.length} 件
            </span>
          </h3>

          {fields.length > 0 && (
            <button
              onClick={() => {
                if (confirm('登録済みのすべての圃場を削除しますか？')) {
                  setFields([]);
                }
              }}
              className="text-xs text-red-600 hover:text-red-800 font-bold hover:underline"
            >
              全圃場をクリア
            </button>
          )}
        </div>

        {fields.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/50">
            <AlertCircle className="w-10 h-10 mx-auto text-gray-400 mb-2" />
            <p className="text-base font-bold text-gray-600">
              圃場がまだ登録されていません
            </p>
            <p className="text-xs text-gray-400 mt-1">
              上のフォームに圃場名と面積（反・ha・㎡）を入力するか、Googleマップから直接位置を選択して登録できます。
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {fields.map((field, idx) => {
              const tan = convertToTan(field.areaValue, field.unit);
              const ha = convertFromTan(tan, 'ha');
              const sqm = convertFromTan(tan, 'sqm');

              // この圃場固有の施肥設計があればそれを使い、無ければ共通設計を使用
              const effectiveFertilizers =
                field.fertilizers && field.fertilizers.length > 0 ? field.fertilizers : fertilizers;
              const hasCustomFertilizers = Boolean(field.fertilizers && field.fertilizers.length > 0);

              // 各肥料ごとの必要量と成分量
              let totalFieldKg = 0;
              let totalN = 0, totalP = 0, totalK = 0, totalMg = 0, totalCa = 0;

              const fertBreakdowns = effectiveFertilizers.map((fert) => {
                const reqKg = tan * fert.amountPer10a;
                const bags = calculateBags(reqKg);
                totalFieldKg += reqKg;

                const fn = tan * calculateNutrientPer10a(fert.amountPer10a, fert.n);
                const fp = tan * calculateNutrientPer10a(fert.amountPer10a, fert.p);
                const fk = tan * calculateNutrientPer10a(fert.amountPer10a, fert.k);
                const fmg = tan * calculateNutrientPer10a(fert.amountPer10a, fert.mg);
                const fca = tan * calculateNutrientPer10a(fert.amountPer10a, fert.ca);

                totalN += fn;
                totalP += fp;
                totalK += fk;
                totalMg += fmg;
                totalCa += fca;

                return {
                  fert,
                  reqKg,
                  bags,
                };
              });

              return (
                <div
                  key={field.id}
                  className={`rounded-2xl p-4 border-2 shadow-sm transition-all ${
                    editingId === field.id
                      ? 'border-amber-400 bg-amber-50/80 ring-2 ring-amber-300'
                      : isHighContrast
                      ? 'bg-gray-900 border-yellow-400 text-white'
                      : 'bg-gray-50 border-gray-200 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pb-3 border-b border-gray-200">
                    {/* Left: Name & Area & Location */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black px-2 py-0.5 rounded bg-gray-200 text-gray-800">
                          #{idx + 1}
                        </span>
                        <h4 className="text-lg sm:text-xl font-black tracking-tight">
                          {field.name}
                        </h4>
                        <span
                          className={`text-xs font-black px-2.5 py-1 rounded-lg ${
                            field.areaValue && field.areaValue > 0
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {field.areaValue && field.areaValue > 0
                            ? `入力: ${field.areaValue} ${getUnitLabel(field.unit)}`
                            : '面積数字未登録'}
                        </span>
                        {(() => {
                          const matchingPdfKey = Object.entries(PDF_FIELD_DATA).find(
                            ([_, rec]) => rec.area > 0 && rec.area === field.areaValue
                          )?.[0];

                          const activePdfNum = matchingPdfKey
                            ? parseInt(matchingPdfKey, 10)
                            : extractPdfFieldNum(field.name, idx, field.id);

                          const matchedPdfRec = PDF_FIELD_DATA[activePdfNum];

                          return (
                            <div className="flex items-center gap-1.5 flex-wrap bg-amber-50/90 p-2 rounded-xl border border-amber-300 shadow-2xs">
                              <label className="text-2xs font-extrabold text-amber-950 flex items-center gap-1">
                                <FileText className="w-3.5 h-3.5 text-amber-700" />
                                <span>PDF号区を選択して面積修正:</span>
                              </label>
                              <select
                                value={activePdfNum ? activePdfNum.toString() : ""}
                                onChange={(e) => {
                                  const selectedNum = parseInt(e.target.value, 10);
                                  if (!isNaN(selectedNum)) {
                                    handleApplyPdfToSingleField(field, idx, selectedNum);
                                  }
                                }}
                                className="text-xs font-black py-1 px-2.5 rounded-lg border-2 border-amber-400 bg-white text-amber-950 hover:bg-amber-100/60 focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer shadow-2xs"
                              >
                                <option value="" disabled>
                                  -- 号区を選んで面積を修正 --
                                </option>
                                {Object.entries(PDF_FIELD_DATA).map(([nStr, rec]) => (
                                  <option key={nStr} value={nStr}>
                                    {rec.number}号区 ({rec.area}反) の面積を反映
                                  </option>
                                ))}
                              </select>

                              {matchedPdfRec && field.areaValue !== matchedPdfRec.area && (
                                <button
                                  type="button"
                                  onClick={() => handleApplyPdfToSingleField(field, idx, activePdfNum)}
                                  className="text-xs font-black px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1 cursor-pointer active:scale-95 transition shadow-2xs"
                                  title={`PDF記載の ${activePdfNum}号区 面積 (${matchedPdfRec.area}反) をこの圃場に反映・保存`}
                                >
                                  <span>PDF面積 ({matchedPdfRec.area}反) を即反映</span>
                                </button>
                              )}
                            </div>
                          );
                        })()}
                        {field.lat && field.lng ? (
                          <span className="text-2xs font-extrabold px-2.5 py-1 rounded-lg bg-sky-100 text-sky-900 border border-sky-300 flex items-center gap-1 shadow-2xs">
                            <MapPin className="w-3.5 h-3.5 text-sky-600" />
                            <span>📍 緯度:{field.lat.toFixed(4)}, 経度:{field.lng.toFixed(4)}</span>
                          </span>
                        ) : (
                          <span className="text-2xs font-bold text-gray-500">
                            （座標未登録）
                          </span>
                        )}
                      </div>

                      {/* Area Conversions */}
                      {tan > 0 ? (
                        <div className="text-xs font-bold text-gray-600 flex flex-wrap gap-x-3 gap-y-1">
                          <span>
                            面積換算: <strong className="text-emerald-700">{formatNum(tan, 2)} 反</strong>
                          </span>
                          <span>({formatNum(ha, 3)} ha)</span>
                          <span>({formatNum(sqm, 1)} ㎡)</span>
                        </div>
                      ) : (
                        <div className="text-xs font-bold text-gray-400">
                          （面積数字未登録 / いつでも編集で面積を追加できます）
                        </div>
                      )}

                      {/* Field Memo Box */}
                      <div className="mt-2.5 p-2.5 bg-amber-50/90 rounded-xl border border-amber-300/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-2xs font-black text-amber-950 flex items-center gap-1.5">
                            <StickyNote className="w-3.5 h-3.5 text-amber-700" />
                            <span>圃場メモ・特記事項 (複数行可):</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const currentText =
                                editingNotes[field.id] !== undefined
                                  ? editingNotes[field.id]
                                  : (field.note || field.memo || '');
                              handleSaveCardNote(field, currentText);
                              setEditingNotes((prev) => {
                                const next = { ...prev };
                                delete next[field.id];
                                return next;
                              });
                            }}
                            className="text-2xs font-black px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1 shadow-2xs active:scale-95 transition cursor-pointer"
                          >
                            <Save className="w-3 h-3" />
                            <span>メモを保存</span>
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          value={
                            editingNotes[field.id] !== undefined
                              ? editingNotes[field.id]
                              : (field.note || field.memo || '')
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingNotes((prev) => ({ ...prev, [field.id]: val }));
                          }}
                          placeholder={"メモを入力 (複数行可)...\n例:\n・前作: デントコーン\n・排水性良好"}
                          className="w-full p-2 text-xs font-bold rounded-lg border border-amber-300 bg-white text-gray-900 focus:ring-2 focus:ring-amber-500 focus:outline-none placeholder:text-amber-800/40 leading-relaxed"
                        />
                      </div>

                      {/* 画面内Googleマップ埋め込み表示（ボタンなしでその場に表示） */}
                      <div className="mt-2 pt-2 border-t border-gray-200/80">
                        <div className="w-full h-48 sm:h-56 rounded-xl overflow-hidden border-2 border-emerald-400 shadow-inner bg-gray-100 relative">
                          <iframe
                            title={`Map for ${field.name}`}
                            width="100%"
                            height="100%"
                            style={{ border: 0 }}
                            loading="lazy"
                            allowFullScreen
                            src={
                              field.lat && field.lng
                                ? `https://maps.google.com/maps?q=${field.lat},${field.lng}&t=k&z=16&output=embed`
                                : `https://maps.google.com/maps?q=${encodeURIComponent(field.name)}&t=k&z=15&output=embed`
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 self-end md:self-auto">
                      <button
                        onClick={() => handleEdit(field)}
                        title="編集"
                        className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 active:scale-95 transition"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDuplicate(field)}
                        title="複製"
                        className="p-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 active:scale-95 transition"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(field.id)}
                        title="削除"
                        className="p-2 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 active:scale-95 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Fertilizer Requirement Breakdowns List */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold text-gray-700 flex items-center gap-1.5">
                        <span>各肥料の必要量 ＆ 20kg袋数:</span>
                        {hasCustomFertilizers ? (
                          <span className="text-2xs font-extrabold px-2 py-0.5 rounded bg-emerald-600 text-white shadow-2xs">
                            個別施肥設計
                          </span>
                        ) : (
                          <span className="text-2xs font-bold px-2 py-0.5 rounded bg-gray-200 text-gray-700">
                            共通施肥設計
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {fertBreakdowns.map(({ fert, reqKg, bags }) => (
                        <div
                          key={fert.id}
                          className="bg-white p-2.5 rounded-xl border border-gray-200 flex justify-between items-center shadow-2xs"
                        >
                          <div className="truncate pr-2">
                            <span className="block text-xs font-black text-gray-900 truncate">
                              {fert.name}
                            </span>
                            <span className="text-[10px] text-gray-500 font-bold">
                              10a当り {fert.amountPer10a}kg
                            </span>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-black text-emerald-800">
                              {formatNum(reqKg, 1)} <span className="text-[10px]">kg</span>
                            </div>
                            <div className="text-xs font-black text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 inline-block">
                              {bags} 袋
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Field Total Nutrients */}
                  <div className="mt-3 pt-2 border-t border-gray-200/80 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-gray-600">この圃場の合計投入成分量:</span>
                    <span className="px-2 py-0.5 rounded font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      N: {formatNum(totalN, 2)}kg
                    </span>
                    <span className="px-2 py-0.5 rounded font-bold bg-red-50 text-red-800 border border-red-200">
                      P: {formatNum(totalP, 2)}kg
                    </span>
                    <span className="px-2 py-0.5 rounded font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      K: {formatNum(totalK, 2)}kg
                    </span>
                    {(totalMg > 0 || totalCa > 0) && (
                      <>
                        <span className="px-2 py-0.5 rounded font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                          Mg: {formatNum(totalMg, 2)}kg
                        </span>
                        <span className="px-2 py-0.5 rounded font-bold bg-purple-50 text-purple-800 border border-purple-200">
                          Ca: {formatNum(totalCa, 2)}kg
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Google Map ピッカー モーダル */}
      {showMapPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border-4 border-emerald-600">
            <div className="bg-emerald-800 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Map className="w-6 h-6 text-amber-400" />
                <div>
                  <h3 className="text-lg font-black leading-tight">Googleマップで圃場位置を選択</h3>
                  <p className="text-xs text-emerald-100">
                    地図上の位置をタップしてピンを立て、圃場座標を登録できます。
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowMapPicker(false)}
                className="p-1.5 rounded-full hover:bg-emerald-700 text-white transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              <FieldMapPicker
                fields={fields}
                selectedLocation={lat && lng ? { lat, lng, address } : null}
                onSelectLocation={handleSelectMapLocation}
                onClose={() => setShowMapPicker(false)}
                isHighContrast={isHighContrast}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
