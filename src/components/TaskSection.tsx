import React, { useState, useMemo } from 'react';
import { TaskItem, Field, WorkLog } from '../types';
import { saveDocument, deleteDocument } from '../lib/firebase';
import {
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Trash2,
  Calendar,
  AlertTriangle,
  Wheat,
  Filter,
  ArrowRight,
  ClipboardCheck,
} from 'lucide-react';

interface TaskSectionProps {
  tasks: TaskItem[];
  setTasks: React.Dispatch<React.SetStateAction<TaskItem[]>>;
  fields: Field[];
  setLogs: React.Dispatch<React.SetStateAction<WorkLog[]>>;
  isHighContrast?: boolean;
}

export function TaskSection({
  tasks,
  setTasks,
  fields,
  setLogs,
  isHighContrast = false,
}: TaskSectionProps) {
  // フォーム状態
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('high');
  const [fieldName, setFieldName] = useState('');
  const [notes, setNotes] = useState('');

  // フィルター状態
  const [filterPriority, setFilterPriority] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [filterRange, setFilterRange] = useState<'all' | 'this_week' | 'today' | 'incomplete'>('this_week');

  // 今週の日付範囲を計算 (今日〜7日後)
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const next7DaysStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  }, []);

  // タスク追加処理
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('タスク名を入力してください');
      return;
    }

    const newTask: TaskItem = {
      id: 'task_' + Date.now(),
      title: title.trim(),
      dueDate: dueDate || todayStr,
      priority,
      status: 'todo',
      fieldName: fieldName.trim(),
      notes: notes.trim(),
      createdAt: Date.now(),
    };

    setTasks((prev) => [newTask, ...prev]);
    saveDocument('tasks', newTask);

    // リセット
    setTitle('');
    setNotes('');
  };

  // ステータス切り替え
  const handleToggleStatus = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextStatus: TaskItem['status'] =
            t.status === 'todo' ? 'in_progress' : t.status === 'in_progress' ? 'done' : 'todo';
          const updated = { ...t, status: nextStatus };
          saveDocument('tasks', updated);
          return updated;
        }
        return t;
      })
    );
  };

  // 削除用インライン確認ステート (iFrame環境でのconfirmブロック対策)
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);

  // 削除
  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    deleteDocument('tasks', id);
    setDeletingTaskId(null);
  };

  // タスクを作業日誌へワンタップ転記・完了にする
  const handleConvertToWorkLog = (task: TaskItem) => {
    // 作業日誌に追加
    const newLog: WorkLog = {
      id: 'log_' + Date.now(),
      date: task.dueDate || todayStr,
      fieldName: task.fieldName || '指定なし',
      workType: task.title,
      materials: '',
      weather: '晴れ ☀️',
      temperature: '',
      humidity: '',
      notes: task.notes ? `[タスク完了転記] ${task.notes}` : '[タスク完了転記]',
      createdAt: Date.now(),
    };

    setLogs((prev) => [newLog, ...prev]);
    saveDocument('workLogs', newLog);

    // タスクを完了に変更
    const updatedTask: TaskItem = { ...task, status: 'done' };
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? updatedTask : t))
    );
    saveDocument('tasks', updatedTask);
  };

  // フィルター後のタスクリスト
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // 重要度フィルター
      if (filterPriority !== 'all' && t.priority !== filterPriority) {
        return false;
      }

      // 期間・状態フィルター
      if (filterRange === 'incomplete' && t.status === 'done') {
        return false;
      }
      if (filterRange === 'today' && t.dueDate !== todayStr) {
        return false;
      }
      if (filterRange === 'this_week') {
        // 今日〜7日後、あるいは未完了で期限が今日以前の物
        const isOverdueOrToday = t.dueDate <= todayStr && t.status !== 'done';
        const isWithinWeek = t.dueDate >= todayStr && t.dueDate <= next7DaysStr;
        if (!isOverdueOrToday && !isWithinWeek) {
          return false;
        }
      }

      return true;
    });
  }, [tasks, filterPriority, filterRange, todayStr, next7DaysStr]);

  // サマリー集計
  const summary = useMemo(() => {
    const total = tasks.length;
    const high = tasks.filter((t) => t.priority === 'high' && t.status !== 'done').length;
    const medium = tasks.filter((t) => t.priority === 'medium' && t.status !== 'done').length;
    const low = tasks.filter((t) => t.priority === 'low' && t.status !== 'done').length;
    const thisWeek = tasks.filter(
      (t) => (t.dueDate <= next7DaysStr || t.dueDate <= todayStr) && t.status !== 'done'
    ).length;
    const doneCount = tasks.filter((t) => t.status === 'done').length;

    return { total, high, medium, low, thisWeek, doneCount };
  }, [tasks, todayStr, next7DaysStr]);

  return (
    <div className="space-y-6">
      {/* 1. Header Card */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border ${
          isHighContrast
            ? 'bg-black border-yellow-400 text-yellow-300'
            : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-red-100 text-red-700">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black">今週のタスク・やるべき事（重要度別）</h2>
              <p className="text-2xs sm:text-xs text-gray-500 font-bold">
                農作業の優先度を見える化し、完了した仕事はワンタップで作業日誌に自動記録できます
              </p>
            </div>
          </div>
        </div>

        {/* 重要度別サマリーバッジ */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-gray-100">
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between">
            <span className="text-xs font-black text-red-900 flex items-center gap-1">
              🔥 最優先 (高)
            </span>
            <span className="text-base font-black text-red-700">{summary.high} 件</span>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
            <span className="text-xs font-black text-amber-900 flex items-center gap-1">
              ⚡ 通常 (中)
            </span>
            <span className="text-base font-black text-amber-700">{summary.medium} 件</span>
          </div>

          <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between">
            <span className="text-xs font-black text-blue-900 flex items-center gap-1">
              ☕ 低 (空き時間)
            </span>
            <span className="text-base font-black text-blue-700">{summary.low} 件</span>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
            <span className="text-xs font-black text-emerald-900 flex items-center gap-1">
              📅 今週の残タスク
            </span>
            <span className="text-base font-black text-emerald-700">{summary.thisWeek} 件</span>
          </div>

          <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between col-span-2 sm:col-span-1">
            <span className="text-xs font-bold text-gray-600 flex items-center gap-1">
              ✅ 完了済み
            </span>
            <span className="text-base font-black text-gray-800">{summary.doneCount} 件</span>
          </div>
        </div>
      </div>

      {/* 2. タスク登録フォーム */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border ${
          isHighContrast
            ? 'bg-gray-900 border-yellow-400 text-yellow-300'
            : 'bg-white border-amber-200 shadow-sm'
        }`}
      >
        <h3 className="text-sm sm:text-base font-black text-amber-950 mb-3 flex items-center gap-2">
          <Plus className="w-5 h-5 text-amber-600" />
          新しいタスクを追加
        </h3>

        <form onSubmit={handleAddTask} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* タスク名 */}
            <div className="sm:col-span-6">
              <label className="block text-2xs font-bold text-gray-700 mb-1">
                タスク内容 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例: 東田1号区の追肥散布, トラクターオイル交換, 西ハウス苗水やり"
                className="w-full p-2.5 text-sm font-extrabold rounded-xl border border-gray-300 bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            {/* 期限日 */}
            <div className="sm:col-span-3">
              <label className="block text-2xs font-bold text-gray-700 mb-1">期日・予定日</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full p-2.5 text-xs font-extrabold rounded-xl border border-gray-300 bg-white"
              />
            </div>

            {/* 重要度 (高・中・低) */}
            <div className="sm:col-span-3">
              <label className="block text-2xs font-bold text-gray-700 mb-1">
                重要度（優先順位）
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full p-2.5 text-xs font-black rounded-xl border-2 border-amber-300 bg-amber-50 text-amber-950"
              >
                <option value="high">🔥 高 (最優先・緊急)</option>
                <option value="medium">⚡ 中 (通常・今週中)</option>
                <option value="low">☕ 低 (手の空いた時)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* 対象圃場 */}
            <div className="sm:col-span-5">
              <label className="block text-2xs font-bold text-gray-700 mb-1">
                対象圃場 (任意)
              </label>
              <select
                value={fieldName}
                onChange={(e) => setFieldName(e.target.value)}
                className="w-full p-2 text-xs font-bold rounded-lg border border-gray-300 bg-white"
              >
                <option value="">🌐 指定なし (全体・機械管理など)</option>
                {fields.map((f) => (
                  <option key={f.id} value={f.name}>
                    🌾 {f.name}
                  </option>
                ))}
              </select>
            </div>

            {/* メモ */}
            <div className="sm:col-span-7">
              <label className="block text-2xs font-bold text-gray-700 mb-1">詳細メモ</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="例: 肥料2袋準備、天候を見て火曜午前中に実施"
                className="w-full p-2 text-xs font-bold rounded-lg border border-gray-300 bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-black text-xs sm:text-sm shadow-sm transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>タスクをリストに追加</span>
            </button>
          </div>
        </form>
      </div>

      {/* 3. フィルター＆タスク一覧 */}
      <div className="space-y-3">
        {/* フィルターバー */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white rounded-xl border border-gray-200 shadow-2xs">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            <span className="text-gray-500 flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" /> 表示範囲:
            </span>

            <button
              type="button"
              onClick={() => setFilterRange('this_week')}
              className={`px-2.5 py-1 rounded-lg transition ${
                filterRange === 'this_week'
                  ? 'bg-emerald-700 text-white font-black'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📅 今週のタスク
            </button>

            <button
              type="button"
              onClick={() => setFilterRange('incomplete')}
              className={`px-2.5 py-1 rounded-lg transition ${
                filterRange === 'incomplete'
                  ? 'bg-amber-700 text-white font-black'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ⏳ 未完了のみ
            </button>

            <button
              type="button"
              onClick={() => setFilterRange('today')}
              className={`px-2.5 py-1 rounded-lg transition ${
                filterRange === 'today'
                  ? 'bg-sky-700 text-white font-black'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🎯 本日予定
            </button>

            <button
              type="button"
              onClick={() => setFilterRange('all')}
              className={`px-2.5 py-1 rounded-lg transition ${
                filterRange === 'all'
                  ? 'bg-slate-800 text-white font-black'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              全表示
            </button>
          </div>

          {/* 重要度フィルター */}
          <div className="flex items-center gap-1 text-xs font-bold">
            <span className="text-gray-500 mr-1">重要度:</span>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value as any)}
              className="p-1.5 text-xs font-bold rounded-lg border border-gray-300 bg-gray-50"
            >
              <option value="all">すべて</option>
              <option value="high">🔥 高 (最優先)</option>
              <option value="medium">⚡ 中 (通常)</option>
              <option value="low">☕ 低 (空き時間)</option>
            </select>
          </div>
        </div>

        {/* タスクカード一覧 */}
        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-gray-300 text-gray-500">
            <p className="text-sm font-bold">該当するタスクはありません。</p>
            <p className="text-2xs text-gray-400 mt-1">
              上のフォームから「今週やるべき仕事」を登録してみましょう！
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredTasks.map((task) => {
              const isDone = task.status === 'done';
              const isInProgress = task.status === 'in_progress';
              const isOverdue = task.dueDate < todayStr && !isDone;

              // 重要度に応じたカラーリング
              const priorityTheme =
                task.priority === 'high'
                  ? {
                      bg: 'bg-red-50/70',
                      border: 'border-red-300',
                      badgeBg: 'bg-red-600 text-white',
                      badgeLabel: '🔥 最優先',
                    }
                  : task.priority === 'medium'
                  ? {
                      bg: 'bg-amber-50/70',
                      border: 'border-amber-300',
                      badgeBg: 'bg-amber-500 text-slate-950',
                      badgeLabel: '⚡ 通常',
                    }
                  : {
                      bg: 'bg-blue-50/70',
                      border: 'border-blue-200',
                      badgeBg: 'bg-blue-100 text-blue-900 border border-blue-300',
                      badgeLabel: '☕ 低',
                    };

              return (
                <div
                  key={task.id}
                  className={`p-3.5 sm:p-4 rounded-2xl border transition-all ${
                    isDone
                      ? 'bg-gray-50 border-gray-200 opacity-75'
                      : `${priorityTheme.bg} ${priorityTheme.border} shadow-2xs`
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                    {/* 左側: チェックボックス ＆ タイトル */}
                    <div className="flex items-start gap-3 flex-1 min-w-[200px]">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(task.id)}
                        className="mt-0.5 text-gray-400 hover:text-emerald-600 transition shrink-0"
                        title="ステータス変更"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-600 fill-emerald-100" />
                        ) : isInProgress ? (
                          <Clock className="w-6 h-6 text-amber-600 animate-pulse" />
                        ) : (
                          <Circle className="w-6 h-6 hover:text-gray-600" />
                        )}
                      </button>

                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          {/* 重要度バッジ */}
                          <span
                            className={`text-2xs font-black px-2 py-0.5 rounded-full ${priorityTheme.badgeBg}`}
                          >
                            {priorityTheme.badgeLabel}
                          </span>

                          {/* 期日バッジ */}
                          <span
                            className={`text-2xs font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                              isOverdue
                                ? 'bg-red-200 text-red-950 font-black border border-red-400'
                                : 'bg-white text-gray-700 border border-gray-300'
                            }`}
                          >
                            <Calendar className="w-3 h-3 text-gray-500" />
                            {task.dueDate} {isOverdue && '(期限超過)'}
                          </span>

                          {/* 対象圃場 */}
                          {task.fieldName && (
                            <span className="text-2xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-0.5">
                              <Wheat className="w-3 h-3 text-emerald-600" />
                              {task.fieldName}
                            </span>
                          )}

                          {/* ステータス表示 */}
                          <span
                            className={`text-2xs font-black px-2 py-0.5 rounded ${
                              isDone
                                ? 'bg-emerald-100 text-emerald-800'
                                : isInProgress
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {isDone ? '✅ 完了' : isInProgress ? '⏳ 作業中' : '未着手'}
                          </span>
                        </div>

                        {/* タイトル */}
                        <h4
                          className={`text-base font-black ${
                            isDone ? 'line-through text-gray-500' : 'text-gray-900'
                          }`}
                        >
                          {task.title}
                        </h4>

                        {/* メモ */}
                        {task.notes && (
                          <p className="text-xs text-gray-600 font-bold mt-1 bg-white/60 p-1.5 rounded-lg border border-gray-200">
                            💬 {task.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 右側: ボタン操作群 */}
                    <div className="flex items-center gap-1.5 ml-auto">
                      {!isDone && (
                        <button
                          type="button"
                          onClick={() => handleConvertToWorkLog(task)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-2xs transition flex items-center gap-1 shadow-2xs active:scale-95"
                          title="作業日誌に自動記録して完了にする"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>作業日誌へ完了転記</span>
                        </button>
                      )}

                      {deletingTaskId === task.id ? (
                        <div className="flex items-center gap-1.5 bg-red-50 p-1 rounded-xl border border-red-200 animate-fadeIn">
                          <span className="text-2xs font-extrabold text-red-700">削除しますか？</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white font-black text-2xs rounded-lg shadow-2xs transition"
                          >
                            確定
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTaskId(null)}
                            className="px-2 py-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold text-2xs rounded-lg transition"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeletingTaskId(task.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                          title="タスク削除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
