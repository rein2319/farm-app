import React, { useState, useMemo } from 'react';
import { StaffWorkLog, Field } from '../types';
import { saveDocument, deleteDocument } from '../lib/firebase';
import {
  Users,
  Clock,
  Plus,
  Trash2,
  Calendar,
  Download,
  Wheat,
  DollarSign,
  UserCheck,
  FileSpreadsheet,
} from 'lucide-react';

interface StaffWorkSectionProps {
  staffLogs: StaffWorkLog[];
  setStaffLogs: React.Dispatch<React.SetStateAction<StaffWorkLog[]>>;
  fields: Field[];
  isHighContrast?: boolean;
}

export function StaffWorkSection({
  staffLogs,
  setStaffLogs,
  fields,
  isHighContrast = false,
}: StaffWorkSectionProps) {
  // フォーム入力状態
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [staffName, setStaffName] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [breakHours, setBreakHours] = useState('1.0');
  const [manualWorkHours, setManualWorkHours] = useState('');
  const [hourlyWage, setHourlyWage] = useState('1100');
  const [fieldName, setFieldName] = useState('');
  const [workContent, setWorkContent] = useState('');
  const [notes, setNotes] = useState('');

  // スタッフ履歴（過去に入力したスタッフ名の補完用）
  const uniqueStaffNames = useMemo(() => {
    const names = new Set(staffLogs.map((l) => l.staffName).filter(Boolean));
    return Array.from(names);
  }, [staffLogs]);

  // 実労働時間の自動計算 logic
  const calculatedWorkHours = useMemo(() => {
    if (manualWorkHours.trim() !== '') {
      const parsed = parseFloat(manualWorkHours);
      return isNaN(parsed) ? 0 : parsed;
    }

    if (!startTime || !endTime) return 8.0;

    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);

    if (isNaN(startH) || isNaN(endH)) return 8.0;

    const startTotalMin = startH * 60 + (startM || 0);
    let endTotalMin = endH * 60 + (endM || 0);

    // 翌日に跨がる場合
    if (endTotalMin < startTotalMin) {
      endTotalMin += 24 * 60;
    }

    const diffMinutes = endTotalMin - startTotalMin;
    const bHours = parseFloat(breakHours) || 0;

    const netHours = diffMinutes / 60 - bHours;
    return netHours > 0 ? Math.round(netHours * 10) / 10 : 0;
  }, [startTime, endTime, breakHours, manualWorkHours]);

  // 給与概算の自動計算
  const calculatedTotalPay = useMemo(() => {
    const wage = parseFloat(hourlyWage);
    if (isNaN(wage) || wage <= 0) return 0;
    return Math.round(calculatedWorkHours * wage);
  }, [calculatedWorkHours, hourlyWage]);

  // 勤務記録追加処理
  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !staffName.trim() || !workContent.trim()) {
      alert('「日付」「作業者名」「作業内容」は必須項目です。');
      return;
    }

    const newLog: StaffWorkLog = {
      id: 'staff_' + Date.now(),
      date,
      staffName: staffName.trim(),
      startTime: startTime ? startTime : '',
      endTime: endTime ? endTime : '',
      breakHours: parseFloat(breakHours) || 0,
      workHours: calculatedWorkHours,
      hourlyWage: parseFloat(hourlyWage) || 0,
      totalPay: calculatedTotalPay || 0,
      fieldName: fieldName.trim() ? fieldName.trim() : '',
      workContent: workContent.trim(),
      notes: notes.trim() ? notes.trim() : '',
      createdAt: Date.now(),
    };

    setStaffLogs((prev) => [newLog, ...prev]);
    saveDocument('staffLogs', newLog);

    // フォーム一部リセット
    setWorkContent('');
    setNotes('');
  };

  // 削除用ステート (iFrame環境でのconfirmダイアログブロック回避)
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // 削除処理
  const handleDeleteLog = (id: string) => {
    setStaffLogs((prev) => prev.filter((l) => l.id !== id));
    deleteDocument('staffLogs', id);
    setDeletingId(null);
  };

  // 月別＆作業者別集計
  const currentMonthStr = useMemo(() => new Date().toISOString().slice(0, 7), []);

  const monthSummary = useMemo(() => {
    const currentMonthLogs = staffLogs.filter((l) => l.date.startsWith(currentMonthStr));
    const totalHours = currentMonthLogs.reduce((sum, l) => sum + (l.workHours || 0), 0);
    const totalPay = currentMonthLogs.reduce((sum, l) => sum + (l.totalPay || 0), 0);

    // スタッフごとの内訳
    const byStaff: Record<string, { hours: number; pay: number; days: number }> = {};
    currentMonthLogs.forEach((l) => {
      if (!byStaff[l.staffName]) {
        byStaff[l.staffName] = { hours: 0, pay: 0, days: 0 };
      }
      byStaff[l.staffName].hours += l.workHours || 0;
      byStaff[l.staffName].pay += l.totalPay || 0;
      byStaff[l.staffName].days += 1;
    });

    return { totalHours, totalPay, count: currentMonthLogs.length, byStaff };
  }, [staffLogs, currentMonthStr]);

  // CSVエクスポート
  const exportStaffCSV = () => {
    if (staffLogs.length === 0) {
      alert('記録データがありません');
      return;
    }

    let csv = '\uFEFF日付,作業者名,開始時間,終了時間,休憩(h),実労働時間(h),時給(円),概算給与(円),担当圃場,作業内容,備考\n';
    staffLogs.forEach((l) => {
      csv += `"${l.date}","${l.staffName}","${l.startTime || ''}","${l.endTime || ''}","${l.breakHours || 0}","${l.workHours}","${l.hourlyWage || ''}","${l.totalPay || ''}","${l.fieldName || ''}","${(l.workContent || '').replace(/"/g, '""')}","${(l.notes || '').replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `雇用・お手伝い勤務記録_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* 1. タイトル＆今月の人件費・時間サマリー */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border ${
          isHighContrast
            ? 'bg-black border-yellow-400 text-yellow-300'
            : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black">お手伝い・雇用スタッフ勤務時間管理</h2>
              <p className="text-2xs sm:text-xs text-gray-500 font-bold">
                日々の勤務時間・時給・担当作業を記録し、労務や人件費の集計管理が行えます
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={exportStaffCSV}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs transition flex items-center gap-1.5 shadow-xs active:scale-95 ml-auto"
          >
            <Download className="w-4 h-4" />
            <span>勤務記録CSV出力</span>
          </button>
        </div>

        {/* 今月の労働集計カード */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-gray-100">
          <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
            <span className="text-2xs font-extrabold text-indigo-900 block mb-0.5">
              📅 今月 ({currentMonthStr}) の延べ稼働
            </span>
            <span className="text-xl sm:text-2xl font-black text-indigo-950">
              {monthSummary.count} <span className="text-xs font-bold">人日 / 記録</span>
            </span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <span className="text-2xs font-extrabold text-emerald-900 block mb-0.5">
              ⏱️ 今月の総労働時間
            </span>
            <span className="text-xl sm:text-2xl font-black text-emerald-800">
              {monthSummary.totalHours.toFixed(1)} <span className="text-xs font-bold">時間</span>
            </span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <span className="text-2xs font-extrabold text-amber-900 block mb-0.5">
              💴 今月の概算人件費合計
            </span>
            <span className="text-xl sm:text-2xl font-black text-amber-800">
              ¥ {monthSummary.totalPay.toLocaleString()}{' '}
              <span className="text-xs font-bold">円</span>
            </span>
          </div>
        </div>

        {/* スタッフ別集計 */}
        {Object.keys(monthSummary.byStaff).length > 0 && (
          <div className="mt-3 pt-2 text-2xs font-bold border-t border-dashed border-gray-200 flex flex-wrap items-center gap-2">
            <span className="text-gray-500">今月のスタッフ別内訳:</span>
            {Object.entries(monthSummary.byStaff).map(([name, stat]: [string, { hours: number; pay: number; days: number }]) => (
              <span
                key={name}
                className="px-2 py-1 bg-gray-100 text-gray-800 rounded-lg border border-gray-300"
              >
                👤 {name}: <strong>{stat.hours.toFixed(1)}h</strong> ({stat.days}日 / ¥
                {stat.pay.toLocaleString()})
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 2. 勤務記録登録フォーム */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border ${
          isHighContrast
            ? 'bg-gray-900 border-yellow-400 text-yellow-300'
            : 'bg-white border-indigo-200 shadow-sm'
        }`}
      >
        <h3 className="text-sm sm:text-base font-black text-indigo-950 mb-3 flex items-center gap-2">
          <Plus className="w-5 h-5 text-indigo-600" />
          勤務時間・人件費を記録
        </h3>

        <form onSubmit={handleAddLog} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* 日付 */}
            <div className="sm:col-span-3">
              <label className="block text-2xs font-bold text-gray-700 mb-1">
                作業日 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-2.5 text-xs font-extrabold rounded-xl border border-gray-300 bg-white"
              />
            </div>

            {/* 作業者名 */}
            <div className="sm:col-span-4">
              <label className="block text-2xs font-bold text-gray-700 mb-1">
                作業者名・スタッフ名 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="例: 山田太郎, お手伝いAさん"
                className="w-full p-2.5 text-sm font-extrabold rounded-xl border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              {uniqueStaffNames.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  <span className="text-2xs text-gray-400">登録済み候補:</span>
                  {uniqueStaffNames.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setStaffName(n)}
                      className="text-2xs font-bold text-indigo-700 hover:underline bg-indigo-50 px-1.5 py-0.5 rounded"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 担当圃場 */}
            <div className="sm:col-span-5">
              <label className="block text-2xs font-bold text-gray-700 mb-1">担当圃場</label>
              <select
                value={fieldName}
                onChange={(e) => setFieldName(e.target.value)}
                className="w-full p-2.5 text-xs font-bold rounded-xl border border-gray-300 bg-white"
              >
                <option value="">🌐 指定なし (全体作業・選別場など)</option>
                {fields.map((f) => (
                  <option key={f.id} value={f.name}>
                    🌾 {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 時間計算ブロック */}
          <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-200 grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
            <div className="col-span-1 sm:col-span-3">
              <label className="block text-2xs font-extrabold text-indigo-900 mb-1">開始時間</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full p-2 text-xs font-bold rounded-lg border border-indigo-300 bg-white"
              />
            </div>

            <div className="col-span-1 sm:col-span-3">
              <label className="block text-2xs font-extrabold text-indigo-900 mb-1">終了時間</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full p-2 text-xs font-bold rounded-lg border border-indigo-300 bg-white"
              />
            </div>

            <div className="col-span-1 sm:col-span-2">
              <label className="block text-2xs font-extrabold text-indigo-900 mb-1">
                休憩 (時間)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={breakHours}
                onChange={(e) => setBreakHours(e.target.value)}
                placeholder="1.0"
                className="w-full p-2 text-xs font-bold rounded-lg border border-indigo-300 bg-white text-right"
              />
            </div>

            <div className="col-span-1 sm:col-span-2">
              <label className="block text-2xs font-extrabold text-emerald-900 mb-1">
                実労働時間 (h)
              </label>
              <div className="p-2 bg-emerald-100 rounded-lg border border-emerald-300 text-right font-black text-xs text-emerald-950">
                {calculatedWorkHours} 時間
              </div>
            </div>

            <div className="col-span-2 sm:col-span-2">
              <label className="block text-2xs font-extrabold text-amber-900 mb-1">
                時給単価 (円)
              </label>
              <input
                type="number"
                value={hourlyWage}
                onChange={(e) => setHourlyWage(e.target.value)}
                placeholder="1100"
                className="w-full p-2 text-xs font-bold rounded-lg border border-amber-300 bg-white text-right"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* 作業内容 */}
            <div className="sm:col-span-8">
              <label className="block text-2xs font-bold text-gray-700 mb-1">
                作業内容 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={workContent}
                onChange={(e) => setWorkContent(e.target.value)}
                placeholder="例: トマト収穫・選別箱詰め、除草作業、定植補助"
                className="w-full p-2.5 text-sm font-extrabold rounded-xl border border-gray-300 bg-white"
              />
            </div>

            {/* 概算給与プレビュー */}
            <div className="sm:col-span-4 p-2.5 bg-amber-50 rounded-xl border border-amber-200 flex flex-col justify-center">
              <span className="text-2xs font-bold text-amber-900 block">概算支払額 (自動計算):</span>
              <span className="text-lg font-black text-amber-900">
                ¥ {calculatedTotalPay.toLocaleString()} 円
              </span>
            </div>
          </div>

          {/* 備考 */}
          <div>
            <label className="block text-2xs font-bold text-gray-700 mb-1">備考・メモ</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例: 交通費別途500円支給、午前のみ勤務"
              className="w-full p-2 text-xs font-bold rounded-lg border border-gray-300 bg-white"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-black text-xs sm:text-sm shadow-sm transition flex items-center gap-1.5"
            >
              <UserCheck className="w-4 h-4" />
              <span>勤務記録を保存</span>
            </button>
          </div>
        </form>
      </div>

      {/* 3. 勤務時間記録一覧 */}
      <div className="space-y-3">
        <h3 className="text-sm font-black text-gray-800 flex items-center justify-between">
          <span>📋 勤務時間・人件費記録一覧 ({staffLogs.length}件)</span>
          <span className="text-2xs text-gray-500 font-normal">新しい順</span>
        </h3>

        {staffLogs.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-gray-300 text-gray-500">
            <p className="text-sm font-bold">勤務記録はまだ登録されていません。</p>
            <p className="text-2xs text-gray-400 mt-1">
              人を雇ったり、お手伝いさんに来てもらった日の勤務時間を上に記録してみましょう！
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {staffLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 sm:p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs hover:border-indigo-200 transition"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="text-xs font-black px-2.5 py-0.5 rounded-lg bg-indigo-100 text-indigo-900">
                        {log.date}
                      </span>
                      <span className="text-base font-black text-gray-900">👤 {log.staffName}</span>
                      {log.fieldName && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-200 flex items-center gap-0.5">
                          <Wheat className="w-3 h-3 text-emerald-600" />
                          {log.fieldName}
                        </span>
                      )}
                    </div>

                    <div className="text-sm font-extrabold text-gray-800 mb-2">
                      作業内容: {log.workContent}
                    </div>

                    {/* 時間・金額バッジ */}
                    <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-gray-800">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        {log.startTime && log.endTime ? `${log.startTime} 〜 ${log.endTime}` : ''}
                        <strong className="text-emerald-800"> (実働 {log.workHours}h)</strong>
                      </span>

                      {log.totalPay !== undefined && log.totalPay > 0 && (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 flex items-center gap-1">
                          <DollarSign className="w-3.5 h-3.5 text-amber-600" />
                          概算給与: <strong>¥ {log.totalPay.toLocaleString()} 円</strong>
                          {log.hourlyWage ? `(時給${log.hourlyWage}円)` : ''}
                        </span>
                      )}
                    </div>

                    {log.notes && (
                      <p className="text-xs text-gray-600 font-bold mt-2 bg-gray-50 p-2 rounded-lg border border-gray-200">
                        💬 備考: {log.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {deletingId === log.id ? (
                      <div className="flex items-center gap-1.5 bg-red-50 p-1.5 rounded-xl border border-red-200 animate-fadeIn">
                        <span className="text-2xs font-extrabold text-red-700">削除しますか？</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(log.id)}
                          className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white font-black text-2xs rounded-lg shadow-2xs transition"
                        >
                          削除確定
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(null)}
                          className="px-2 py-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold text-2xs rounded-lg transition"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingId(log.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                        title="削除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
}
