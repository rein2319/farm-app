import React, { useState, useEffect } from 'react';
import { Fertilizer, Field, WorkLog, TaskItem, StaffWorkLog, AgriMaterial } from './types';
import { Header } from './components/Header';
import { WorkLogSection } from './components/WorkLogSection';
import { TaskSection } from './components/TaskSection';
import { StaffWorkSection } from './components/StaffWorkSection';
import { MaterialSection } from './components/MaterialSection';
import { FertilizerSection } from './components/FertilizerSection';
import { FieldSection } from './components/FieldSection';
import { SummaryBar } from './components/SummaryBar';
import { SingleHtmlModal } from './components/SingleHtmlModal';
import { ClipboardList, FlaskConical, Wheat, CheckSquare, Users, Package } from 'lucide-react';
import { subscribeCollection, syncInitialDataIfEmpty, forceUploadCollection } from './lib/firebase';
import { DEFAULT_AGRI_MATERIALS } from './data/materialPresets';
import { ALL_PDF_FIELDS, enrichOrUpdateFieldsWithPdfData, sortFieldsByNumber } from './data/pdfFieldData';

const DEFAULT_FERTILIZERS: Fertilizer[] = [
  {
    id: 'fert_1',
    name: '高度化成 14-14-14 (元肥)',
    n: 14,
    p: 14,
    k: 14,
    mg: 0,
    ca: 0,
    amountPer10a: 20,
  },
  {
    id: 'fert_2',
    name: '苦土石灰 (土壌改良)',
    n: 0,
    p: 0,
    k: 0,
    mg: 15,
    ca: 35,
    amountPer10a: 100,
  },
];

const DEFAULT_FIELDS: Field[] = ALL_PDF_FIELDS;

const DEFAULT_WORK_LOGS: WorkLog[] = [
  {
    id: 'log_1',
    date: new Date().toISOString().split('T')[0],
    fieldName: '東田1号区',
    workType: '施肥・元肥',
    materials: '高度化成 14-14-14 (60kg)',
    weather: '晴れ ☀️',
    temperature: '25.4',
    humidity: '58',
    notes: '耕起前に元肥として均一散布完了。',
    createdAt: Date.now(),
  },
];

const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 'task_1',
    title: '東田1号区の追肥散布',
    dueDate: new Date().toISOString().split('T')[0],
    priority: 'high',
    status: 'todo',
    fieldName: '東田1号区',
    notes: '晴天時に化成2包散布',
    createdAt: Date.now(),
  },
  {
    id: 'task_2',
    title: '西ハウスの換気・防除準備',
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    priority: 'medium',
    status: 'todo',
    fieldName: '川西2号区 (西)',
    notes: '薬剤在庫チェック',
    createdAt: Date.now(),
  },
];

const DEFAULT_STAFF_LOGS: StaffWorkLog[] = [
  {
    id: 'staff_1',
    date: new Date().toISOString().split('T')[0],
    staffName: '山田太郎',
    startTime: '08:00',
    endTime: '17:00',
    breakHours: 1.0,
    workHours: 8.0,
    hourlyWage: 1200,
    totalPay: 9600,
    fieldName: '東田1号区',
    workContent: '定植作業・除草補助',
    notes: '元気に作業していただきました',
    createdAt: Date.now(),
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<
    'log' | 'task' | 'staff' | 'material' | 'field' | 'fert'
  >('log');

  const [fertilizers, setFertilizers] = useState<Fertilizer[]>(() => {
    try {
      const saved = localStorage.getItem('agri_fertilizers_v3');
      if (saved) return JSON.parse(saved);
      return DEFAULT_FERTILIZERS;
    } catch {
      return DEFAULT_FERTILIZERS;
    }
  });

  const [fields, setFields] = useState<Field[]>(() => {
    try {
      const saved = localStorage.getItem('agri_fields_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 50) {
          return enrichOrUpdateFieldsWithPdfData(parsed);
        }
      }
      return DEFAULT_FIELDS;
    } catch {
      return DEFAULT_FIELDS;
    }
  });

  const [logs, setLogs] = useState<WorkLog[]>(() => {
    try {
      const saved = localStorage.getItem('agri_worklogs_v1');
      return saved ? JSON.parse(saved) : DEFAULT_WORK_LOGS;
    } catch {
      return DEFAULT_WORK_LOGS;
    }
  });

  const [tasks, setTasks] = useState<TaskItem[]>(() => {
    try {
      const saved = localStorage.getItem('agri_tasks_v1');
      return saved ? JSON.parse(saved) : DEFAULT_TASKS;
    } catch {
      return DEFAULT_TASKS;
    }
  });

  const [staffLogs, setStaffLogs] = useState<StaffWorkLog[]>(() => {
    try {
      const saved = localStorage.getItem('agri_staff_logs_v1');
      return saved ? JSON.parse(saved) : DEFAULT_STAFF_LOGS;
    } catch {
      return DEFAULT_STAFF_LOGS;
    }
  });

  const [agriMaterials, setAgriMaterials] = useState<AgriMaterial[]>(() => {
    try {
      const saved = localStorage.getItem('agri_materials_v1');
      return saved ? JSON.parse(saved) : DEFAULT_AGRI_MATERIALS;
    } catch {
      return DEFAULT_AGRI_MATERIALS;
    }
  });

  const [savedFertilizers, setSavedFertilizers] = useState<Fertilizer[]>(() => {
    try {
      const saved = localStorage.getItem('agri_custom_presets_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isHighContrast, setIsHighContrast] = useState<boolean>(false);
  const [isSingleHtmlModalOpen, setIsSingleHtmlModalOpen] = useState<boolean>(false);

  const [isSyncing, setIsSyncing] = useState<boolean>(true);
  const [syncStatusText, setSyncStatusText] = useState<string>('クラウド接続中...');

  // 手動で全データをクラウドへ即時同期
  const handleForceUploadAll = async () => {
    try {
      setSyncStatusText('手動全データ同期中...');
      setIsSyncing(true);
      await forceUploadCollection('workLogs', logs);
      await forceUploadCollection('tasks', tasks);
      await forceUploadCollection('staffLogs', staffLogs);
      await forceUploadCollection('fields', fields);
      await forceUploadCollection('fertilizers', fertilizers);
      await forceUploadCollection('agriMaterials', agriMaterials);
      setSyncStatusText('同期完了');
      setTimeout(() => setIsSyncing(false), 1500);
      alert('すべてのデータをクラウドデータベースへ同期完了しました！');
    } catch (e) {
      console.error(e);
      alert('全データ同期中にエラーが発生しました。ネットワーク接続を確認してください。');
      setIsSyncing(false);
    }
  };

  // Firebase リアルタイム同期 & 初回シード
  useEffect(() => {
    let isMounted = true;
    let unsubs: (() => void)[] = [];

    async function initCloudSync() {
      try {
        setSyncStatusText('同期確認中...');
        // 初回一括シード（クラウドが空の場合のみローカル/デフォルトデータを初期投入）
        await syncInitialDataIfEmpty('workLogs', logs.length > 0 ? logs : DEFAULT_WORK_LOGS);
        await syncInitialDataIfEmpty('tasks', tasks.length > 0 ? tasks : DEFAULT_TASKS);
        await syncInitialDataIfEmpty('staffLogs', staffLogs.length > 0 ? staffLogs : DEFAULT_STAFF_LOGS);
        await syncInitialDataIfEmpty('fields', fields.length > 0 ? fields : DEFAULT_FIELDS);
        await syncInitialDataIfEmpty('fertilizers', fertilizers.length > 0 ? fertilizers : DEFAULT_FERTILIZERS);
        await syncInitialDataIfEmpty('agriMaterials', agriMaterials.length > 0 ? agriMaterials : DEFAULT_AGRI_MATERIALS);

        if (!isMounted) return;

        // リアルタイムリスナー購読（スマホ・PCでの変更を即時反映）
        const unsubLogs = subscribeCollection<WorkLog>('workLogs', (items) => {
          setLogs(items);
          setIsSyncing(false);
          setSyncStatusText('リアルタイム同期中');
        });
        const unsubTasks = subscribeCollection<TaskItem>('tasks', (items) => {
          setTasks(items);
        });
        const unsubStaff = subscribeCollection<StaffWorkLog>('staffLogs', (items) => {
          setStaffLogs(items);
        });
        const unsubFields = subscribeCollection<Field>('fields', (items) => {
          setFields(items);
        });
        const unsubFert = subscribeCollection<Fertilizer>('fertilizers', (items) => {
          setFertilizers(items);
        });
        const unsubMat = subscribeCollection<AgriMaterial>('agriMaterials', (items) => {
          setAgriMaterials(items);
        });

        unsubs = [unsubLogs, unsubTasks, unsubStaff, unsubFields, unsubFert, unsubMat];
      } catch (err) {
        console.error('Error initializing cloud sync:', err);
        if (isMounted) {
          setIsSyncing(false);
          setSyncStatusText('オフライン (ローカル動作中)');
        }
      }
    }

    initCloudSync();

    return () => {
      isMounted = false;
      unsubs.forEach((fn) => fn());
    };
  }, []);

  // LocalStorage Sync
  useEffect(() => {
    try {
      localStorage.setItem('agri_materials_v1', JSON.stringify(agriMaterials));
    } catch (e) {
      console.error('Failed to save agriMaterials to LocalStorage', e);
    }
  }, [agriMaterials]);

  // LocalStorage Sync
  useEffect(() => {
    try {
      localStorage.setItem('agri_fertilizers_v3', JSON.stringify(fertilizers));
    } catch (e) {
      console.error('Failed to save fertilizers to LocalStorage', e);
    }
  }, [fertilizers]);

  useEffect(() => {
    try {
      localStorage.setItem('agri_fields_v2', JSON.stringify(fields));
    } catch (e) {
      console.error('Failed to save fields to LocalStorage', e);
    }
  }, [fields]);

  useEffect(() => {
    try {
      localStorage.setItem('agri_worklogs_v1', JSON.stringify(logs));
    } catch (e) {
      console.error('Failed to save logs to LocalStorage', e);
    }
  }, [logs]);

  useEffect(() => {
    try {
      localStorage.setItem('agri_tasks_v1', JSON.stringify(tasks));
    } catch (e) {
      console.error('Failed to save tasks to LocalStorage', e);
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem('agri_staff_logs_v1', JSON.stringify(staffLogs));
    } catch (e) {
      console.error('Failed to save staff logs to LocalStorage', e);
    }
  }, [staffLogs]);

  useEffect(() => {
    try {
      localStorage.setItem('agri_custom_presets_v2', JSON.stringify(savedFertilizers));
    } catch (e) {
      console.error('Failed to save presets to LocalStorage', e);
    }
  }, [savedFertilizers]);

  const handleSaveCustomPreset = (fert: Fertilizer) => {
    const newPreset: Fertilizer = {
      ...fert,
      id: Date.now().toString(),
    };
    setSavedFertilizers((prev) => [...prev.filter((p) => p.name !== fert.name), newPreset]);
  };

  const handleDeleteCustomPreset = (id: string) => {
    setSavedFertilizers((prev) => prev.filter((p) => p.id !== id));
  };

  const handleResetAll = () => {
    if (confirm('すべての入力データ（作業記録・タスク・勤務記録・使用資材・施肥設定・圃場）を初期化しますか？')) {
      setFertilizers(DEFAULT_FERTILIZERS);
      setFields(DEFAULT_FIELDS);
      setLogs(DEFAULT_WORK_LOGS);
      setTasks(DEFAULT_TASKS);
      setStaffLogs(DEFAULT_STAFF_LOGS);
      setAgriMaterials(DEFAULT_AGRI_MATERIALS);
      localStorage.removeItem('agri_fertilizers_v3');
      localStorage.removeItem('agri_fields_v2');
      localStorage.removeItem('agri_worklogs_v1');
      localStorage.removeItem('agri_tasks_v1');
      localStorage.removeItem('agri_staff_logs_v1');
      localStorage.removeItem('agri_materials_v1');
    }
  };

  // 未完了タスク数のカウント
  const incompleteTasksCount = tasks.filter((t) => t.status !== 'done').length;

  return (
    <div
      className={`min-h-screen pb-36 font-sans transition-colors ${
        isHighContrast ? 'bg-black text-yellow-300' : 'bg-slate-100 text-slate-900'
      }`}
    >
      {/* Header Bar */}
      <Header
        fertilizers={fertilizers}
        fields={fields}
        logs={logs}
        isHighContrast={isHighContrast}
        setIsHighContrast={setIsHighContrast}
        onOpenSingleHtmlModal={() => setIsSingleHtmlModalOpen(true)}
        onResetAll={handleResetAll}
        syncStatusText={syncStatusText}
        onForceSync={handleForceUploadAll}
      />

      {/* Navigation Tabs (横スクロール対応 & ハイライト) */}
      <div
        className={`sticky top-[60px] sm:top-[68px] z-30 transition-colors border-b ${
          isHighContrast
            ? 'bg-gray-900 text-yellow-300 border-yellow-400'
            : 'bg-emerald-900 text-white border-emerald-700 shadow-md'
        }`}
      >
        <div className="max-w-5xl mx-auto flex overflow-x-auto no-scrollbar scroll-smooth">
          {/* タブ 1: 作業日誌 */}
          <button
            type="button"
            onClick={() => setActiveTab('log')}
            className={`shrink-0 flex-1 min-w-[110px] py-3 px-2 sm:px-3 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 border-b-4 transition ${
              activeTab === 'log'
                ? isHighContrast
                  ? 'border-yellow-400 bg-black text-yellow-300'
                  : 'border-amber-400 bg-emerald-800 text-white'
                : 'border-transparent text-emerald-200 hover:bg-emerald-800/50'
            }`}
          >
            <ClipboardList className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="truncate">1. 作業記録</span>
            <span className="text-2xs bg-amber-500 text-slate-950 font-black px-1.5 py-0.5 rounded-full hidden sm:inline-block">
              {logs.length}
            </span>
          </button>

          {/* タブ 2: 今週のタスク (✨新機能) */}
          <button
            type="button"
            onClick={() => setActiveTab('task')}
            className={`shrink-0 flex-1 min-w-[120px] py-3 px-2 sm:px-3 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 border-b-4 transition ${
              activeTab === 'task'
                ? isHighContrast
                  ? 'border-yellow-400 bg-black text-yellow-300'
                  : 'border-amber-400 bg-emerald-800 text-white'
                : 'border-transparent text-emerald-200 hover:bg-emerald-800/50'
            }`}
          >
            <CheckSquare className="w-4 h-4 text-red-400 shrink-0" />
            <span className="truncate">2. 今週のタスク</span>
            {incompleteTasksCount > 0 && (
              <span className="text-2xs bg-red-600 text-white font-black px-1.5 py-0.5 rounded-full animate-pulse">
                {incompleteTasksCount}
              </span>
            )}
          </button>

          {/* タブ 3: お手伝い・勤務時間記録 (✨新機能) */}
          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`shrink-0 flex-1 min-w-[130px] py-3 px-2 sm:px-3 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 border-b-4 transition ${
              activeTab === 'staff'
                ? isHighContrast
                  ? 'border-yellow-400 bg-black text-yellow-300'
                  : 'border-amber-400 bg-emerald-800 text-white'
                : 'border-transparent text-emerald-200 hover:bg-emerald-800/50'
            }`}
          >
            <Users className="w-4 h-4 text-indigo-300 shrink-0" />
            <span className="truncate">3. 雇用・勤務記録</span>
            <span className="text-2xs bg-indigo-500 text-white font-black px-1.5 py-0.5 rounded-full hidden sm:inline-block">
              {staffLogs.length}
            </span>
          </button>

          {/* タブ 4: 使用資材登録・マスタ管理 (✨新機能) */}
          <button
            type="button"
            onClick={() => setActiveTab('material')}
            className={`shrink-0 flex-1 min-w-[120px] py-3 px-2 sm:px-3 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 border-b-4 transition ${
              activeTab === 'material'
                ? isHighContrast
                  ? 'border-yellow-400 bg-black text-yellow-300'
                  : 'border-amber-400 bg-emerald-800 text-white'
                : 'border-transparent text-emerald-200 hover:bg-emerald-800/50'
            }`}
          >
            <Package className="w-4 h-4 text-purple-300 shrink-0" />
            <span className="truncate">4. 使用資材</span>
            <span className="text-2xs bg-purple-500 text-white font-black px-1.5 py-0.5 rounded-full hidden sm:inline-block">
              {agriMaterials.length}
            </span>
          </button>

          {/* タブ 5: 圃場管理 */}
          <button
            type="button"
            onClick={() => setActiveTab('field')}
            className={`shrink-0 flex-1 min-w-[110px] py-3 px-2 sm:px-3 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 border-b-4 transition ${
              activeTab === 'field'
                ? isHighContrast
                  ? 'border-yellow-400 bg-black text-yellow-300'
                  : 'border-amber-400 bg-emerald-800 text-white'
                : 'border-transparent text-emerald-200 hover:bg-emerald-800/50'
            }`}
          >
            <Wheat className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="truncate">5. 圃場一覧</span>
            <span className="text-2xs bg-emerald-500 text-white font-black px-1.5 py-0.5 rounded-full hidden sm:inline-block">
              {fields.length}
            </span>
          </button>

          {/* タブ 6: 施肥設計 */}
          <button
            type="button"
            onClick={() => setActiveTab('fert')}
            className={`shrink-0 flex-1 min-w-[110px] py-3 px-2 sm:px-3 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 border-b-4 transition ${
              activeTab === 'fert'
                ? isHighContrast
                  ? 'border-yellow-400 bg-black text-yellow-300'
                  : 'border-amber-400 bg-emerald-800 text-white'
                : 'border-transparent text-emerald-200 hover:bg-emerald-800/50'
            }`}
          >
            <FlaskConical className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="truncate">6. 施肥設計</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto p-3 sm:p-6 space-y-6">
        {activeTab === 'log' && (
          /* Tab 1: Work Logs & Weather Auto-Fetch */
          <WorkLogSection
            logs={logs}
            setLogs={setLogs}
            fields={fields}
            setFields={setFields}
            agriMaterials={agriMaterials}
            isHighContrast={isHighContrast}
          />
        )}

        {activeTab === 'task' && (
          /* Tab 2: Weekly Tasks by Priority */
          <TaskSection
            tasks={tasks}
            setTasks={setTasks}
            fields={fields}
            setLogs={setLogs}
            isHighContrast={isHighContrast}
          />
        )}

        {activeTab === 'staff' && (
          /* Tab 3: Staff / Hired Hand Work Hours */
          <StaffWorkSection
            staffLogs={staffLogs}
            setStaffLogs={setStaffLogs}
            fields={fields}
            isHighContrast={isHighContrast}
          />
        )}

        {activeTab === 'material' && (
          /* Tab 4: Agricultural Materials Master */
          <MaterialSection
            materials={agriMaterials}
            setMaterials={setAgriMaterials}
            isHighContrast={isHighContrast}
          />
        )}

        {activeTab === 'field' && (
          /* Tab 5: Dedicated Field & Area Management Page */
          <FieldSection
            fields={fields}
            setFields={setFields}
            fertilizers={fertilizers}
            isHighContrast={isHighContrast}
          />
        )}

        {activeTab === 'fert' && (
          /* Tab 6: Fertilizer & Field Calculator */
          <FertilizerSection
            fertilizers={fertilizers}
            setFertilizers={setFertilizers}
            fields={fields}
            setFields={setFields}
            savedFertilizers={savedFertilizers}
            onSaveCustomPreset={handleSaveCustomPreset}
            onDeleteCustomPreset={handleDeleteCustomPreset}
            isHighContrast={isHighContrast}
          />
        )}
      </main>

      {/* Section 3: Summary Bar (Fixed Bottom - 施肥設計タブ時または情報があるときに表示) */}
      {activeTab === 'fert' && (
        <SummaryBar
          fields={fields}
          fertilizers={fertilizers}
          isHighContrast={isHighContrast}
        />
      )}

      {/* Single HTML Export Code Modal */}
      <SingleHtmlModal
        fertilizers={fertilizers}
        fields={fields}
        logs={logs}
        isOpen={isSingleHtmlModalOpen}
        onClose={() => setIsSingleHtmlModalOpen(false)}
      />
    </div>
  );
}

