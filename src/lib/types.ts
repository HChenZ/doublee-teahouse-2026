export interface Meta {
  groupName: string;
  year: number;
  generatedAt: string;
  periodStart: string;
  periodEnd: string;
  startDate: string;
  endDate: string;
  periodLabel: string;
  periodShort: string;
  startTime: string;
  endTime: string;
  spanDays: number;
  calendarDays: number;
  sourceFile: string;
}

export interface Stats {
  /** 原始导出文件中的全部记录数（含非报告年份） */
  exportRecords: number;
  /** 因不属于报告年份而未计入的记录数 */
  excludedOutOfYear: number;
  /** 报告年份内的记录数（含系统消息与 Q 群管家） */
  totalRecords: number;
  humanMessages: number;
  systemMessages: number;
  botMessages: number;
  recalledMessages: number;
  activeDays: number;
  calendarDays: number;
  spanDays: number;
  quietDays: number;
  peopleCount: number;
  avgPerActiveDay: number;
  imageRefs: number;
  stickerRefs: number;
  photoRefs: number;
  replies: number;
  replyEdges: number;
  forwards: number;
  files: number;
  videos: number;
  linkMessages: number;
  hottestDay: { date: string; count: number; weekday: string };
  hottestMonth: { key: string; label: string; count: number; share: number };
  avgPerDay: number;
}

export interface MonthlyDatum {
  key: string;
  label: string;
  count: number;
  share: number;
}

export interface CalendarDay {
  date: string;
  count: number | null;
  inRange: boolean;
  level: number | null;
  week: number;
  dow: number;
  month: number;
  day: number;
}

export interface HourlyDatum {
  hour: number;
  count: number;
  topSpeaker: string | null;
  topSpeakerCount: number;
  topSpeakerAvatar: string | null;
}

export interface Person {
  id: string;
  name: string;
  avatar: string | null;
  count: number;
  share: number;
  chars: number;
  avgChars: number;
  stickers: number;
  photos: number;
  images: number;
  night: number;
  activeDays: number;
  longestStreak: number;
  repliesSent: number;
  repliesReceived: number;
  links: number;
  firstOfDay: number;
  lastOfDay: number;
  recalls: number;
  longestLen: number;
}

export type RankingKey = 'messages' | 'chars' | 'stickers' | 'repliesReceived' | 'night' | 'activeDays';

export interface RankDatum {
  id: string;
  name: string;
  avatar: string | null;
  value: number;
  secondary: string | null;
}

export type Rankings = Record<RankingKey, RankDatum[]>;

export interface NetworkNode {
  id: string;
  name: string;
  avatar: string | null;
  count: number;
  outTotal: number;
  inTotal: number;
  topOut: { name: string; count: number } | null;
  topIn: { name: string; count: number } | null;
}

export interface NetworkEdge {
  source: string;
  target: string;
  weight: number;
}

export interface Honor {
  key: string;
  label: string;
  uid: string;
  name: string;
  avatar: string | null;
  value: number;
  unit: string;
  detail: string;
}

export interface CloudWord {
  text: string;
  count: number;
  theme: string;
  weight: number;
  topSpeaker: string;
  topSpeakerCount: number;
  example: string;
}

export interface Catchphrase {
  text: string;
  count: number;
}

export interface GalleryItem {
  id: string;
  src: string;
  count: number;
  sender: string;
  senderCount: number;
  senders: { name: string; count: number }[];
  firstDate: string;
}

export interface Quote {
  id: string;
  name: string;
  avatar: string | null;
  text: string;
  replyCount: number;
  date: string;
  authorNote: string;
}

export interface Bookmark {
  id: string;
  title: string;
  description: string;
  url: string;
  domain: string;
  sharer: string;
  sharerAvatar: string | null;
  date: string;
}

export interface Report {
  meta: Meta;
  stats: Stats;
  monthly: MonthlyDatum[];
  calendar: { weeks: number; startDow: number; days: CalendarDay[]; firstDay: string; lastDay: string };
  hourly: HourlyDatum[];
  people: Person[];
  rankings: Rankings;
  network: { nodes: NetworkNode[]; edges: NetworkEdge[] };
  honors: Honor[];
  cloud: { themes: Record<string, { name: string; color: string }>; words: CloudWord[] };
  catchphrases: Catchphrase[];
  gallery: GalleryItem[];
  quotes: Quote[];
  bookmarks: Bookmark[];
  notes: string[];
}
