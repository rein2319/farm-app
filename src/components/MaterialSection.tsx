import React, { useState, useMemo } from 'react';
import { AgriMaterial, MaterialCategory } from '../types';
import { saveDocument, deleteDocument } from '../lib/firebase';
import {
  Package,
  Plus,
  Search,
  Tag,
  Trash2,
  Edit2,
  Copy,
  Check,
  AlertCircle,
  Building,
  Info,
  Archive,
  Layers,
  Sparkles
} from 'lucide-react';

interface MaterialSectionProps {
  materials: AgriMaterial[];
  setMaterials: React.Dispatch<React.SetStateAction<AgriMaterial[]>>;
  isHighContrast?: boolean;
}

const CATEGORIES: MaterialCategory[] = [
  '農薬',
  '肥料・土壌改良材',
  '種苗',
  '資材・設備',
  'その他',
];

export const MaterialSection: React.FC<MaterialSectionProps> = ({
  materials,
  setMaterials,
  isHighContrast = false,
}) => {
  // Form States
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MaterialCategory>('農薬');
  const [unit, setUnit] = useState('');
  const [standardDose, setStandardDose] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [stock, setStock] = useState('');
  const [notes, setNotes] = useState('');

  // Search & Category Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Edit Trigger
  const handleStartEdit = (mat: AgriMaterial) => {
    setEditingId(mat.id);
    setName(mat.name);
    setCategory(mat.category);
    setUnit(mat.unit || '');
    setStandardDose(mat.standardDose || '');
    setManufacturer(mat.manufacturer || '');
    setStock(mat.stock || '');
    setNotes(mat.notes || '');
    // Scroll to form on mobile
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setName('');
    setCategory('農薬');
    setUnit('');
    setStandardDose('');
    setManufacturer('');
    setStock('');
    setNotes('');
  };

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingId) {
      const existing = materials.find((m) => m.id === editingId);
      const updated: AgriMaterial = {
        ...(existing || { id: editingId }),
        name: name.trim(),
        category,
        unit: unit.trim(),
        standardDose: standardDose.trim(),
        manufacturer: manufacturer.trim(),
        stock: stock.trim(),
        notes: notes.trim(),
      };
      setMaterials((prev) => prev.map((m) => (m.id === editingId ? updated : m)));
      saveDocument('agriMaterials', updated);
      handleCancelEdit();
    } else {
      const newMaterial: AgriMaterial = {
        id: 'mat_' + Date.now(),
        name: name.trim(),
        category,
        unit: unit.trim(),
        standardDose: standardDose.trim(),
        manufacturer: manufacturer.trim(),
        stock: stock.trim(),
        notes: notes.trim(),
        createdAt: Date.now(),
      };
      setMaterials((prev) => [newMaterial, ...prev]);
      saveDocument('agriMaterials', newMaterial);
      handleCancelEdit();
    }
  };

  // Duplicate
  const handleDuplicate = (mat: AgriMaterial) => {
    const dup: AgriMaterial = {
      ...mat,
      id: 'mat_' + Date.now(),
      name: `${mat.name} (コピー)`,
      createdAt: Date.now(),
    };
    setMaterials((prev) => [dup, ...prev]);
    saveDocument('agriMaterials', dup);
  };

  // Delete
  const handleDelete = (id: string) => {
    setMaterials((prev) => prev.filter((m) => m.id !== id));
    deleteDocument('agriMaterials', id);
    setDeletingId(null);
  };

  // Copy to clipboard formatted
  const handleCopyText = (mat: AgriMaterial) => {
    const text = `${mat.name} (${mat.category}) - ${mat.standardDose ? '使用量:' + mat.standardDose : ''}`;
    navigator.clipboard.writeText(text);
    setCopiedId(mat.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filtered List
  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      const matchesCategory =
        selectedCategory === 'all' || m.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (m.manufacturer && m.manufacturer.toLowerCase().includes(q)) ||
        (m.notes && m.notes.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [materials, selectedCategory, searchQuery]);

  // Category Color Badges
  const getCategoryBadgeClass = (cat: MaterialCategory) => {
    switch (cat) {
      case '農薬':
        return 'bg-red-100 text-red-800 border-red-200';
      case '肥料・土壌改良材':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case '種苗':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case '資材・設備':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* 登録フォームカード */}
      <div
        className={`p-4 sm:p-6 rounded-2xl shadow-sm border transition ${
          isHighContrast
            ? 'bg-black text-yellow-300 border-yellow-400'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between mb-4 border-b pb-3 border-slate-200/80">
          <div className="flex items-center gap-2">
            <div
              className={`p-2 rounded-xl ${
                isHighContrast
                  ? 'bg-yellow-400 text-black'
                  : 'bg-purple-100 text-purple-700'
              }`}
            >
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                {editingId ? '使用資材の編集' : '使用資材・農薬・種苗の新規登録'}
              </h2>
              <p className="text-xs opacity-80 font-medium">
                作業日誌入力時にワンタップで呼び出せる資材マスタを管理します
              </p>
            </div>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
            >
              キャンセル
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* 資材名 */}
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-2xs font-extrabold text-gray-700 uppercase mb-1">
                資材・農薬名 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: トレボン乳剤, 有機化成100, 黒マルチ"
                className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none focus:ring-2 transition ${
                  isHighContrast
                    ? 'bg-gray-900 text-yellow-300 border-yellow-400 focus:ring-yellow-300'
                    : 'bg-slate-50 border-slate-300 text-slate-800 focus:ring-purple-500'
                }`}
              />
            </div>

            {/* カテゴリ */}
            <div>
              <label className="block text-2xs font-extrabold text-gray-700 uppercase mb-1">
                カテゴリ <span className="text-red-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MaterialCategory)}
                className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none focus:ring-2 transition ${
                  isHighContrast
                    ? 'bg-gray-900 text-yellow-300 border-yellow-400'
                    : 'bg-slate-50 border-slate-300 text-slate-800 focus:ring-purple-500'
                }`}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* 希釈倍率・標準使用量 */}
            <div>
              <label className="block text-2xs font-extrabold text-gray-700 uppercase mb-1">
                希釈倍率・標準使用量 (任意)
              </label>
              <input
                type="text"
                value={standardDose}
                onChange={(e) => setStandardDose(e.target.value)}
                placeholder="例: 1000倍, 20kg/10a, 200L/10a"
                className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none focus:ring-2 transition ${
                  isHighContrast
                    ? 'bg-gray-900 text-yellow-300 border-yellow-400'
                    : 'bg-slate-50 border-slate-300 text-slate-800 focus:ring-purple-500'
                }`}
              />
            </div>

            {/* 単位 */}
            <div>
              <label className="block text-2xs font-extrabold text-gray-700 uppercase mb-1">
                単位 (任意)
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="例: L, kg, 袋, 本, 巻, 個"
                className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none focus:ring-2 transition ${
                  isHighContrast
                    ? 'bg-gray-900 text-yellow-300 border-yellow-400'
                    : 'bg-slate-50 border-slate-300 text-slate-800 focus:ring-purple-500'
                }`}
              />
            </div>

            {/* メーカー・販売元 */}
            <div>
              <label className="block text-2xs font-extrabold text-gray-700 uppercase mb-1">
                メーカー・販売元 (任意)
              </label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="例: クミアイ化学, 全農"
                className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none focus:ring-2 transition ${
                  isHighContrast
                    ? 'bg-gray-900 text-yellow-300 border-yellow-400'
                    : 'bg-slate-50 border-slate-300 text-slate-800 focus:ring-purple-500'
                }`}
              />
            </div>

            {/* 在庫量・保管場所 */}
            <div>
              <label className="block text-2xs font-extrabold text-gray-700 uppercase mb-1">
                在庫量・保管場所 (任意)
              </label>
              <input
                type="text"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="例: 3本, 10袋 / 納屋A"
                className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none focus:ring-2 transition ${
                  isHighContrast
                    ? 'bg-gray-900 text-yellow-300 border-yellow-400'
                    : 'bg-slate-50 border-slate-300 text-slate-800 focus:ring-purple-500'
                }`}
              />
            </div>

            {/* 備考 */}
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-2xs font-extrabold text-gray-700 uppercase mb-1">
                備考・使用上の注意 (任意)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="例: 収穫14日前まで、アブラムシ・カメムシ用"
                className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none focus:ring-2 transition ${
                  isHighContrast
                    ? 'bg-gray-900 text-yellow-300 border-yellow-400'
                    : 'bg-slate-50 border-slate-300 text-slate-800 focus:ring-purple-500'
                }`}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className={`px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 shadow-sm transition ${
                isHighContrast
                  ? 'bg-yellow-400 text-black hover:bg-yellow-300'
                  : 'bg-purple-700 hover:bg-purple-800 text-white'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? '資材情報を更新' : '資材をマスタに登録'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* 一覧＆検索フィルター */}
      <div
        className={`p-4 sm:p-6 rounded-2xl shadow-sm border transition ${
          isHighContrast
            ? 'bg-black text-yellow-300 border-yellow-400'
            : 'bg-white border-slate-200'
        }`}
      >
        {/* 検索・絞り込みヘッダー */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-600" />
            <h3 className="text-base font-black">
              登録資材一覧 ({filteredMaterials.length}件 / 全{materials.length}件)
            </h3>
          </div>

          {/* 検索バー */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="資材名・メーカー検索..."
              className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none transition ${
                isHighContrast
                  ? 'bg-gray-900 text-yellow-300 border-yellow-400'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            />
          </div>
        </div>

        {/* カテゴリ切り替えタブ */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-4 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
              selectedCategory === 'all'
                ? 'bg-purple-700 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            すべて ({materials.length})
          </button>
          {CATEGORIES.map((cat) => {
            const count = materials.filter((m) => m.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
                  selectedCategory === cat
                    ? 'bg-purple-700 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* リスト表示 */}
        {filteredMaterials.length === 0 ? (
          <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
            <Package className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-600">
              {searchQuery || selectedCategory !== 'all'
                ? '該当する資材が見つかりませんでした'
                : '登録されている資材がありません'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              上のフォームから資材を登録すると、作業日誌で簡単に選択できるようになります。
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredMaterials.map((mat) => (
              <div
                key={mat.id}
                className={`p-4 rounded-xl border transition flex flex-col justify-between ${
                  isHighContrast
                    ? 'bg-gray-900 border-yellow-400 text-yellow-300'
                    : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-2xs font-extrabold border ${getCategoryBadgeClass(
                          mat.category
                        )}`}
                      >
                        {mat.category}
                      </span>
                      <h4 className="text-base font-black text-slate-900 tracking-tight">
                        {mat.name}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyText(mat)}
                        title="作業日誌用テキストをコピー"
                        className="p-1.5 text-gray-500 hover:text-purple-700 rounded-lg hover:bg-purple-50 transition"
                      >
                        {copiedId === mat.id ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(mat)}
                        title="編集"
                        className="p-1.5 text-gray-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(mat)}
                        title="複製"
                        className="p-1.5 text-gray-500 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition"
                      >
                        <Sparkles className="w-4 h-4" />
                      </button>

                      {deletingId === mat.id ? (
                        <div className="flex items-center gap-1 bg-red-50 p-1 rounded-xl border border-red-200">
                          <span className="text-2xs font-extrabold text-red-700">削除？</span>
                          <button
                            type="button"
                            onClick={() => handleDelete(mat.id)}
                            className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white font-black text-2xs rounded"
                          >
                            確定
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingId(null)}
                            className="px-2 py-0.5 bg-gray-200 text-gray-800 text-2xs rounded"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeletingId(mat.id)}
                          title="削除"
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    {mat.standardDose && (
                      <div className="flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-bold">標準使用量/倍率:</span>
                        <span className="font-semibold text-slate-800">
                          {mat.standardDose}
                        </span>
                      </div>
                    )}
                    {mat.manufacturer && (
                      <div className="flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-bold">メーカー:</span>
                        <span>{mat.manufacturer}</span>
                      </div>
                    )}
                    {mat.stock && (
                      <div className="flex items-center gap-1.5">
                        <Archive className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-bold">在庫/保管:</span>
                        <span className="text-purple-700 font-extrabold">{mat.stock}</span>
                      </div>
                    )}
                    {mat.notes && (
                      <div className="flex items-start gap-1.5 pt-1 text-2xs text-slate-500">
                        <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{mat.notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
