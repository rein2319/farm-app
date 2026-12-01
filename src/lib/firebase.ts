import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Firebaseアプリの初期化
const app = initializeApp(firebaseConfig);

// カスタムデータベースIDの指定対応
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

/**
 * コレクションの変更をリアルタイム監視するフック/リスナー
 */
export function subscribeCollection<T extends { id: string }>(
  collectionName: string,
  onData: (items: T[]) => void,
  onError?: (err: any) => void
) {
  const colRef = collection(db, collectionName);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items: T[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ ...(docSnap.data() as T), id: docSnap.id });
      });
      // 作成日時または日付順にソート
      items.sort((a: any, b: any) => {
        if (a.createdAt && b.createdAt) return b.createdAt - a.createdAt;
        if (a.date && b.date) return b.date.localeCompare(a.date);
        return 0;
      });
      onData(items);
    },
    (error) => {
      console.error(`Error subscribing to ${collectionName}:`, error);
      if (onError) onError(error);
    }
  );
}

function cleanUndefined<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  return JSON.parse(JSON.stringify(obj));
}

/**
 * 単一ドキュメントの保存・更新 (クラウド同期)
 */
export async function saveDocument<T extends { id: string }>(
  collectionName: string,
  item: T
) {
  try {
    const docRef = doc(db, collectionName, item.id);
    await setDoc(docRef, cleanUndefined(item), { merge: true });
  } catch (error) {
    console.error(`Error saving to ${collectionName}:`, error);
  }
}

/**
 * ドキュメントの削除 (クラウド同期)
 */
export async function deleteDocument(collectionName: string, id: string) {
  try {
    const docRef = doc(db, collectionName, id);
    await deleteDoc(docRef);
  } catch (error) {
    console.error(`Error deleting from ${collectionName}:`, error);
  }
}

/**
 * 全データを一括クラウド同期（手動再同期・手動復旧用）
 */
export async function forceUploadCollection<T extends { id: string }>(
  collectionName: string,
  items: T[]
) {
  if (!items || items.length === 0) return;
  try {
    const batch = writeBatch(db);
    items.forEach((item) => {
      const docRef = doc(db, collectionName, item.id);
      batch.set(docRef, cleanUndefined(item), { merge: true });
    });
    await batch.commit();
    console.log(`Force upload completed for ${collectionName}`);
  } catch (error) {
    console.error(`Error force uploading ${collectionName}:`, error);
  }
}

/**
 * クラウドが空の場合にローカル/デフォルトデータを初回一括シード
 */
export async function syncInitialDataIfEmpty<T extends { id: string }>(
  collectionName: string,
  defaultItems: T[]
) {
  try {
    const colRef = collection(db, collectionName);
    const snap = await getDocs(colRef);
    if (snap.empty && defaultItems.length > 0) {
      const batch = writeBatch(db);
      defaultItems.forEach((item) => {
        const docRef = doc(db, collectionName, item.id);
        batch.set(docRef, cleanUndefined(item));
      });
      await batch.commit();
      console.log(`Initial seed completed for ${collectionName}`);
    }
  } catch (error) {
    console.error(`Error seeding initial data for ${collectionName}:`, error);
  }
}
