import type { Report } from './types';
import raw from '../data/report.json';

export const report = raw as unknown as Report;

/** 处理 Vite base './' 下的静态资源路径 */
export function asset(path: string | null | undefined): string {
  if (!path) return '';
  const base = import.meta.env.BASE_URL || './';
  return `${base}${path.replace(/^\/+/, '')}`;
}

export const fmt = new Intl.NumberFormat('zh-CN');

export function compact(n: number): string {
  return fmt.format(n);
}

export function cnDate(date: string): string {
  const [, m, d] = date.split('-');
  return `${Number(m)} 月 ${Number(d)} 日`;
}

export function shortDate(date: string): string {
  const [, m, d] = date.split('-');
  return `${Number(m)}.${String(Number(d)).padStart(2, '0')}`;
}

export function weekdayCn(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export const sections = [
  { id: 'top', index: '00', label: '封面' },
  { id: 'overview', index: '01', label: '总量' },
  { id: 'rhythm', index: '02', label: '节律' },
  { id: 'people', index: '03', label: '群友' },
  { id: 'words', index: '04', label: '词云' },
  { id: 'moments', index: '05', label: '留影' },
  { id: 'closing', index: '06', label: '收盏' },
] as const;
