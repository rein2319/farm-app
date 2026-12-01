import { Fertilizer } from '../types';

export const FERTILIZER_PRESETS: Omit<Fertilizer, 'id' | 'amountPer10a'>[] = [
  { name: '高度化成 14-14-14', n: 14, p: 14, k: 14, mg: 0, ca: 0 },
  { name: '普通化成 8-8-8', n: 8, p: 8, k: 8, mg: 0, ca: 0 },
  { name: '高度化成 15-15-15', n: 15, p: 15, k: 15, mg: 0, ca: 0 },
  { name: '有機入り化成 10-10-10', n: 10, p: 10, k: 10, mg: 0, ca: 0 },
  { name: '苦土石灰 (Mg15% Ca50%)', n: 0, p: 0, k: 0, mg: 15, ca: 50 },
  { name: '過燐酸石灰 (P17.5% Ca28%)', n: 0, p: 17.5, k: 0, mg: 0, ca: 28 },
  { name: '硫加苦土 (K20% Mg12%)', n: 0, p: 0, k: 20, mg: 12, ca: 0 },
  { name: '硫安 (N21%)', n: 21, p: 0, k: 0, mg: 0, ca: 0 },
  { name: '塩加 (K60%)', n: 60, p: 0, k: 0, mg: 0, ca: 0 },
  { name: '消石灰 (Ca70%)', n: 0, p: 0, k: 0, mg: 0, ca: 70 },
];
