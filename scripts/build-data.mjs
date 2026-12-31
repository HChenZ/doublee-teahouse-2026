/**
 * 将 QQChatExporter 导出的原始 JSON 与 resources 处理成网页使用的 report.json。
 * 用法：node scripts/build-data.mjs [原始 JSON 路径]
 * 默认读取项目上一级目录最新的 group_DoublEE*.json 与 resources/。
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const projectRoot = path.resolve(process.cwd());
const workspaceRoot = path.resolve(projectRoot, '..');
const curation = JSON.parse(fs.readFileSync(path.join(projectRoot, 'scripts', 'curation.json'), 'utf8'));

const argJson = process.argv[2];
let jsonPath = argJson ? path.resolve(argJson) : null;
if (!jsonPath) {
  const candidates = fs.readdirSync(workspaceRoot)
    .filter((f) => f.endsWith('.json') && fs.statSync(path.join(workspaceRoot, f)).isFile())
    .map((f) => ({ f, mtime: fs.statSync(path.join(workspaceRoot, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  if (!candidates.length) throw new Error('找不到导出的 JSON 文件');
  jsonPath = path.join(workspaceRoot, candidates[0].f);
}
const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const resourceRoot = fs.existsSync(path.join(path.dirname(jsonPath), 'resources'))
  ? path.join(path.dirname(jsonPath), 'resources')
  : path.join(workspaceRoot, 'resources');
const rawMessages = raw.messages || [];
const BOT_NAMES = new Set(['Q群管家']);
const TZ_OFFSET = 8 * 3600 * 1000;
// 报告年份由 curation.year 指定；未指定时取导出数据最后一条所在年份。
// 年度报告只保留该年份（北京时间）内的消息，避免跨年导出混入上年年末或次年年初的记录。
const reportYear = Number(curation.year) || (() => {
  const ts = rawMessages.map((m) => Number(m.timestamp)).filter(Number.isFinite);
  return ts.length ? localDate(Math.max(...ts)).getUTCFullYear() : new Date().getFullYear();
})();
const PREV_YEAR_END_DATE = `${reportYear - 1}-12-31`;
const MERGE_TARGET_DATE = `${reportYear}-01-01`;
const isHumanMessage = (m) => !m.system && !BOT_NAMES.has(m.sender?.name);
// 上一年 12 月 31 日的真人发送的消息，统计时并入报告年 1 月 1 日（保留原时分秒）
const mergePrevYearEndTimestamp = (ts) => {
  const src = localDate(Number(ts));
  const target = Date.UTC(
    reportYear, 0, 1,
    src.getUTCHours(), src.getUTCMinutes(), src.getUTCSeconds(), src.getUTCMilliseconds(),
  );
  return target - TZ_OFFSET;
};
const yearMessages = rawMessages.filter((m) => localDate(Number(m.timestamp)).getUTCFullYear() === reportYear);
const mergedPrevYearEnd = rawMessages
  .filter((m) => dateKey(Number(m.timestamp)) === PREV_YEAR_END_DATE && isHumanMessage(m))
  .map((m) => ({ ...m, timestamp: mergePrevYearEndTimestamp(m.timestamp), mergedFromDate: PREV_YEAR_END_DATE }));
const messages = [...mergedPrevYearEnd, ...yearMessages].sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
// 未计入的记录 = 原始导出 - 报告年记录 - 已并入 1 月的上年 12-31 真人消息
const excludedOutOfYear = rawMessages.length - yearMessages.length - mergedPrevYearEnd.length;

const outDir = path.join(projectRoot, 'src', 'data');
const publicMedia = path.join(projectRoot, 'public', 'media');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.join(publicMedia, 'avatars'), { recursive: true });
fs.mkdirSync(path.join(publicMedia, 'stickers'), { recursive: true });

// ---------- 时间与文本工具 ----------
function localDate(ts) {
  return new Date(ts + TZ_OFFSET);
}
function pad(n) { return String(n).padStart(2, '0'); }
function dateKey(ts) {
  const d = localDate(ts);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
function timeKey(ts) {
  const d = localDate(ts);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
function dateTimeLabel(ts) {
  return `${dateKey(ts)} ${timeKey(ts)}`;
}
function shortDate(key) { return key.slice(5).replace('-', '.'); }
function dayNumber(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}
function elementText(m) {
  const els = m.content?.elements || [];
  return els.filter((e) => e.type === 'text').map((e) => e.data?.text || '').join('').trim();
}
function cleanText(text) {
  return text
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\[(图片|视频|文件|表情|动画表情|回复消息)[^\]]*\]/g, ' ')
    .replace(/@[^\s@]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function effectiveChars(text) {
  const t = text.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, '');
  return [...t].length;
}
function urlDomain(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}
function normUrl(url) {
  if (!url) return '';
  try { const u = new URL(url); return `${u.hostname}${u.pathname}`.toLowerCase(); } catch { return url; }
}

// ---------- 身份映射 ----------
const allPeople = new Map(); // uid -> info
const uinToUid = new Map();
const rawNameToUid = new Map();
for (const m of messages) {
  const s = m.sender;
  if (!s?.uid) continue;
  if (!allPeople.has(s.uid)) {
    allPeople.set(s.uid, { uid: s.uid, uin: String(s.uin || ''), names: new Map(), groupCards: new Set(), title: s.title || '' });
  }
  const p = allPeople.get(s.uid);
  if (s.name) {
    rawNameToUid.set(s.name, s.uid);
    if (!m.system) p.names.set(s.name, (p.names.get(s.name) || 0) + 1);
  }
  if (s.groupCard) p.groupCards.add(s.groupCard);
  if (s.uin) uinToUid.set(String(s.uin), s.uid);
}
for (const p of allPeople.values()) {
  const rawName = p.names.size
    ? [...p.names.entries()].sort((a, b) => b[1] - a[1] || Number(/^\d+$/.test(a[0])) - Number(/^\d+$/.test(b[0])))[0][0]
    : '群友';
  p.rawName = rawName;
  p.name = curation.aliases?.[p.uid] || rawName;
}
function nameOfUid(uid) { return allPeople.get(uid)?.name || '群友'; }

// ---------- 过滤消息 ----------
const human = messages.filter(isHumanMessage);
const systemMessages = messages.filter((m) => m.system);
const botMessages = messages.filter((m) => !m.system && BOT_NAMES.has(m.sender?.name));
const recalledCount = messages.filter((m) => m.recalled).length;

// ---------- 头像处理 ----------
async function dataUriToWebp(dataUri, dest, size = 160) {
  if (!dataUri?.startsWith('data:')) return false;
  const base64 = dataUri.split(',')[1];
  const buffer = Buffer.from(base64, 'base64');
  await sharp(buffer).rotate().resize(size, size, { fit: 'cover' }).webp({ quality: 86 }).toFile(dest);
  return true;
}
await dataUriToWebp(raw.chatInfo?.avatar, path.join(publicMedia, 'avatar-group.webp'), 720);
// 头像文件名用 UID 的哈希，不在 report.json 或静态资源路径里暴露 QQ 号
const avatarFile = (uid) => `${crypto.createHash('sha256').update(`doubledee-avatar:${uid}`).digest('hex').slice(0, 16)}.webp`;
const avatarDir = path.join(publicMedia, 'avatars');
fs.rmSync(avatarDir, { recursive: true, force: true });
fs.mkdirSync(avatarDir, { recursive: true });
const avatarByUin = new Map();
for (const p of allPeople.values()) {
  if (p.rawName === 'Q群管家') continue;
  const dataUri = raw.avatars?.[p.uin];
  if (dataUri) {
    const name = avatarFile(p.uid);
    const dest = path.join(avatarDir, name);
    const ok = await dataUriToWebp(dataUri, dest, 160);
    if (ok) avatarByUin.set(p.uin, `media/avatars/${name}`);
  }
}

// ---------- 逐人统计 ----------
const people = new Map();
function person(uid) {
  if (!people.has(uid)) {
    const info = allPeople.get(uid);
    people.set(uid, {
      id: uid, name: info.name, uin: info.uin,
      avatar: avatarByUin.get(info.uin) || null,
      count: 0, chars: 0, stickers: 0, photos: 0, night: 0, activeDays: 0,
      repliesSent: 0, repliesReceived: 0, links: 0, firstOfDay: 0, lastOfDay: 0,
      recalls: 0, longestLen: 0, _days: new Set(), _first: Infinity, _last: -Infinity,
    });
  }
  return people.get(uid);
}
const byDate = new Map(); // date -> {count, first:{uid,ts}, last:{uid,ts}}
const byHour = Array.from({ length: 24 }, () => ({ count: 0, senders: new Map() }));
const monthlyMap = new Map();
const mediaStats = { imageRefs: 0, stickerRefs: 0, photoRefs: 0 };
let linkMessages = 0;
let textMessages = 0;

for (const m of human) {
  const p = person(m.sender.uid);
  const ts = Number(m.timestamp);
  const dk = dateKey(ts);
  const h = localDate(ts).getUTCHours();
  p.count++;
  p._days.add(dk);
  p._first = Math.min(p._first, ts);
  p._last = Math.max(p._last, ts);
  const txt = elementText(m);
  if (txt) {
    p.chars += effectiveChars(txt);
    if (txt.length > p.longestLen && !/^https?:\/\//.test(txt)) p.longestLen = [...txt].length;
  }
  for (const e of m.content?.elements || []) {
    if (e.type === 'image') {
      mediaStats.imageRefs++;
      if (e.data?.subType === 'sticker') { p.stickers++; mediaStats.stickerRefs++; }
      else { p.photos++; mediaStats.photoRefs++; }
    }
  }
  if (h >= 23 || h < 5) p.night++;
  if (m.type === 'reply') p.repliesSent++;
  if (/https?:\/\//i.test(txt)) { p.links++; linkMessages++; }
  if (m.type === 'json') {
    const d = m.content?.elements?.[0]?.data || {};
    if (d.url) { p.links++; linkMessages++; }
  }
  if (txt) textMessages++;

  if (!byDate.has(dk)) byDate.set(dk, { count: 0, first: null, last: null });
  const day = byDate.get(dk);
  day.count++;
  if (!day.first || ts < day.first.ts) day.first = { uid: m.sender.uid, ts };
  if (!day.last || ts > day.last.ts) day.last = { uid: m.sender.uid, ts };
  byHour[h].count++;
  byHour[h].senders.set(m.sender.uid, (byHour[h].senders.get(m.sender.uid) || 0) + 1);
  const mk = dk.slice(0, 7);
  monthlyMap.set(mk, (monthlyMap.get(mk) || 0) + 1);
}
for (const day of byDate.values()) {
  if (day.first) person(day.first.uid).firstOfDay++;
  if (day.last) person(day.last.uid).lastOfDay++;
}

// ---------- 撤回 ----------
for (const m of systemMessages) {
  const text = m.content?.text || '';
  const mm = /^(.*?) 撤回了一条消息/.exec(text);
  if (mm) {
    const uid = rawNameToUid.get(mm[1]);
    if (uid && people.has(uid)) person(uid).recalls++;
  }
}

// ---------- 回复关系与名场面 ----------
const referencedMsgReplies = new Map(); // referenced message id -> {count}
for (const m of human) {
  if (m.type !== 'reply') continue;
  const rel = (m.content?.elements || []).find((e) => e.type === 'reply');
  const d = rel?.data;
  if (!d) continue;
  const refId = d.referencedMessageId || d.messageId;
  if (refId) {
    if (!referencedMsgReplies.has(refId)) referencedMsgReplies.set(refId, { id: refId, count: 0 });
    referencedMsgReplies.get(refId).count++;
  }
  const targetUid = uinToUid.get(String(d.senderUin));
  if (targetUid && targetUid !== m.sender.uid) {
    person(targetUid).repliesReceived++;
  }
}
const edgeMap = new Map();
for (const m of human) {
  if (m.type !== 'reply') continue;
  const rel = (m.content?.elements || []).find((e) => e.type === 'reply');
  const d = rel?.data;
  if (!d) continue;
  const targetUid = uinToUid.get(String(d.senderUin));
  if (!targetUid || targetUid === m.sender.uid) continue;
  if (!people.has(targetUid) || !people.has(m.sender.uid)) continue;
  const k = `${m.sender.uid}>${targetUid}`;
  edgeMap.set(k, (edgeMap.get(k) || 0) + 1);
}
const messageById = new Map(messages.map((m) => [m.id, m]));
const quoteCandidates = [...referencedMsgReplies.values()].map((r) => {
  const orig = messageById.get(r.id);
  const senderUid = orig?.sender?.uid;
  const txt = orig ? elementText(orig) : '';
  const preview = txt || '';
  return {
    id: r.id, count: r.count, senderUid, senderName: senderUid ? nameOfUid(senderUid) : '',
    avatar: senderUid ? people.get(senderUid)?.avatar : null,
    text: preview, date: orig ? dateKey(Number(orig.timestamp)) : '',
    hasUrl: /https?:\/\//.test(preview),
  };
}).sort((a, b) => b.count - a.count);
const debugCandidates = quoteCandidates.slice(0, 24);

// ---------- 连续活跃天数 ----------
for (const p of people.values()) {
  p.activeDays = p._days.size;
  const nums = [...p._days].map(dayNumber).sort((a, b) => a - b);
  let cur = 0, best = 0, prev = null;
  for (const n of nums) {
    cur = prev !== null && n === prev + 1 ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = n;
  }
  p.longestStreak = best;
}

// ---------- 日期、月度、日历 ----------
// 统计区间固定写死，不再根据首末消息时间推算；当前记录按完整年度处理。
const PERIOD_START_DATE = '2025-12-31';
const PERIOD_END_DATE = '2026-12-31';
const PERIOD_START_TIME = '00:00';
const PERIOD_END_TIME = '00:00';
// 年度热力图固定展示 2026 自然年（1 月 1 日至 12 月 31 日，共 365 天）。
const CALENDAR_START = '2026-01-01';
const CALENDAR_END = '2026-12-31';

const year = reportYear;
const spanDays = dayNumber(PERIOD_END_DATE) - dayNumber(PERIOD_START_DATE);
const calendarDays = spanDays;
const activeDays = byDate.size;
const quietDays = calendarDays - activeDays;

const dailyList = [...byDate.entries()].map(([date, v]) => ({ date, count: v.count })).sort((a, b) => a.date.localeCompare(b.date));
const countsSorted = [...dailyList].sort((a, b) => a.count - b.count);
function levelForDate(date, count) {
  if (!count) return 0;
  const pos = countsSorted.findIndex((d) => d.date === date);
  const q = pos / countsSorted.length;
  return Math.min(5, 1 + Math.floor(q * 5));
}
// 按周一对齐的日历网格
function dowMon(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}
const startDow = dowMon(CALENDAR_START);
const calendarStartDayNum = dayNumber(CALENDAR_START);
const calendarEndDayNum = dayNumber(CALENDAR_END);
const gridStartDayNum = calendarStartDayNum - startDow;
const weeksCount = Math.ceil((calendarEndDayNum - gridStartDayNum + 1) / 7);
const calendar = [];
for (let n = gridStartDayNum; n < gridStartDayNum + weeksCount * 7; n++) {
  const dt = new Date(n * 86400000);
  const key = `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
  const inRange = n >= calendarStartDayNum && n <= calendarEndDayNum;
  const rec = byDate.get(key);
  calendar.push({
    date: key, count: inRange ? (rec?.count || 0) : null, inRange,
    level: inRange ? levelForDate(key, rec?.count || 0) : null,
    week: Math.floor((n - gridStartDayNum) / 7), dow: dowMon(key),
    month: dt.getUTCMonth() + 1, day: dt.getUTCDate(),
  });
}
const hottestDay = dailyList.slice().sort((a, b) => b.count - a.count)[0];
const hottestDayWeekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(dayNumber(hottestDay.date) * 86400000).getUTCDay()];
const monthly = [...monthlyMap.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([key, count]) => ({
  key, label: `${Number(key.slice(5))} 月`, count, share: +(count / human.length * 100).toFixed(1),
}));
const hottestMonth = monthly.slice().sort((a, b) => b.count - a.count)[0];

const hourly = byHour.map((v, hour) => {
  const top = [...v.senders.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    hour, count: v.count,
    topSpeaker: top ? nameOfUid(top[0]) : null,
    topSpeakerCount: top ? top[1] : 0,
    topSpeakerAvatar: top ? people.get(top[0])?.avatar : null,
  };
});

// ---------- 汇总人物 ----------
const peopleList = [...people.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'));
const peopleOut = peopleList.map((p) => ({
  id: p.id, name: p.name, avatar: p.avatar,
  count: p.count, share: +(p.count / human.length * 100).toFixed(1),
  chars: p.chars, avgChars: p.count ? +(p.chars / p.count).toFixed(1) : 0,
  stickers: p.stickers, photos: p.photos, images: p.stickers + p.photos,
  night: p.night, activeDays: p.activeDays, longestStreak: p.longestStreak,
  repliesSent: p.repliesSent, repliesReceived: p.repliesReceived, links: p.links,
  firstOfDay: p.firstOfDay, lastOfDay: p.lastOfDay, recalls: p.recalls,
  longestLen: p.longestLen,
}));
const byId = new Map(peopleOut.map((p) => [p.id, p]));

// ---------- 榜单 ----------
const rankingDefs = {
  messages: (p) => p.count,
  chars: (p) => p.chars,
  stickers: (p) => p.stickers,
  repliesReceived: (p) => p.repliesReceived,
  night: (p) => p.night,
  activeDays: (p) => p.activeDays,
};
const rankings = {};
for (const [key, getter] of Object.entries(rankingDefs)) {
  rankings[key] = peopleOut
    .filter((p) => getter(p) > 0)
    .sort((a, b) => getter(b) - getter(a) || b.count - a.count)
    .slice(0, 8)
    .map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar, value: getter(p),
      secondary: key === 'chars' ? `${p.avgChars} 字/条` : key === 'messages' ? `${p.share}%` : null,
    }));
}

// ---------- 回复网络 ----------
const nodes = peopleList.map((p) => {
  const out = [...edgeMap.entries()].filter(([k]) => k.startsWith(`${p.id}>`)).map(([k, w]) => ({ target: k.split('>')[1], weight: w })).sort((a, b) => b.weight - a.weight);
  const inc = [...edgeMap.entries()].filter(([k]) => k.endsWith(`>${p.id}`)).map(([k, w]) => ({ source: k.split('>')[0], weight: w })).sort((a, b) => b.weight - a.weight);
  return {
    id: p.id, name: p.name, avatar: p.avatar, count: p.count,
    outTotal: out.reduce((s, e) => s + e.weight, 0),
    inTotal: inc.reduce((s, e) => s + e.weight, 0),
    topOut: out[0] ? { name: nameOfUid(out[0].target), count: out[0].weight } : null,
    topIn: inc[0] ? { name: nameOfUid(inc[0].source), count: inc[0].weight } : null,
    _out: out, _in: inc,
  };
});
const edges = [...edgeMap.entries()].map(([k, weight]) => {
  const [source, target] = k.split('>');
  return { source, target, weight };
}).sort((a, b) => b.weight - a.weight);
// 只保留有互动的节点排布更干净，但 16 人全部展示
const replyEdgeSum = edges.reduce((s, e) => s + e.weight, 0);

// ---------- 年度头衔 ----------
function topBy(getter, filter = () => true) {
  return peopleOut.filter(filter).sort((a, b) => getter(b) - getter(a))[0];
}
const honors = [];
{
  const p = topBy((x) => x.count);
  honors.push({ key: 'speaker', label: '年度发言王', uid: p.id, name: p.name, avatar: p.avatar, value: p.count, unit: '条', detail: `一个人的发言，占了茶馆的 ${p.share}%` });
  const q = topBy((x) => x.repliesReceived);
  if (q && q.repliesReceived > 0) honors.push({ key: 'beloved', label: '群宠', uid: q.id, name: q.name, avatar: q.avatar, value: q.repliesReceived, unit: '次', detail: `被群友直接回复了 ${q.repliesReceived} 次` });
  const s = topBy((x) => x.stickers);
  honors.push({ key: 'sticker', label: '表情包大户', uid: s.id, name: s.name, avatar: s.avatar, value: s.stickers, unit: '个', detail: `共发出 ${s.stickers} 个表情包` });
  const n = topBy((x) => x.night);
  honors.push({ key: 'night', label: '守夜冠军', uid: n.id, name: n.name, avatar: n.avatar, value: n.night, unit: '条', detail: `23 点以后还在营业的 ${n.night} 条发言` });
  const e = topBy((x) => x.longestLen);
  honors.push({ key: 'essay', label: '长文作者', uid: e.id, name: e.name, avatar: e.avatar, value: e.longestLen, unit: '字', detail: `单条发言最长 ${e.longestLen} 字` });
  const o = topBy((x) => x.firstOfDay);
  honors.push({ key: 'opener', label: '开门茶童', uid: o.id, name: o.name, avatar: o.avatar, value: o.firstOfDay, unit: '次', detail: `最早把茶馆的门打开 ${o.firstOfDay} 次` });
  const c = topBy((x) => x.lastOfDay);
  honors.push({ key: 'closer', label: '打烊掌柜', uid: c.id, name: c.name, avatar: c.avatar, value: c.lastOfDay, unit: '次', detail: `最晚收盏 ${c.lastOfDay} 次` });
  const l = topBy((x) => x.links);
  if (l && l.links > 0) honors.push({ key: 'link', label: '链接捕手', uid: l.id, name: l.name, avatar: l.avatar, value: l.links, unit: '次', detail: `往茶馆里搬了 ${l.links} 次链接与分享` });
  const r = topBy((x) => x.recalls);
  if (r && r.recalls > 0) honors.push({ key: 'recall', label: '手滑茶仙', uid: r.id, name: r.name, avatar: r.avatar, value: r.recalls, unit: '次', detail: `撤回消息 ${r.recalls} 次，手比嘴快` });
}

// ---------- 词云 ----------
const wordItems = [];
for (const [themeKey, theme] of Object.entries(curation.themes || {})) {
  for (const term of theme.terms) {
    const isAscii = /^[A-Za-z0-9+ .-]+$/.test(term);
    const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = isAscii ? new RegExp(`(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'gi') : new RegExp(esc, 'g');
    let count = 0;
    const senders = new Map();
    let autoExample = '';
    for (const m of human) {
      const txt = cleanText(elementText(m));
      if (!txt) continue;
      const matches = txt.match(re);
      if (!matches) continue;
      count += matches.length;
      senders.set(m.sender.uid, (senders.get(m.sender.uid) || 0) + matches.length);
      if (!autoExample && txt.length <= 42 && !/^\/[^\s]+$/.test(txt)) autoExample = txt;
    }
    if (count === 0) continue;
    const top = [...senders.entries()].sort((a, b) => b[1] - a[1])[0];
    const example = curation.examples?.[term] || autoExample || '';
    wordItems.push({ text: term, count, theme: themeKey, weight: +(count / human.length * 1000).toFixed(2), topSpeaker: top ? nameOfUid(top[0]) : '', topSpeakerCount: top ? top[1] : 0, example });
  }
}
const words = wordItems.filter((w) => w.count >= 3).sort((a, b) => b.count - a.count);
const themesOut = Object.fromEntries(Object.entries(curation.themes || {}).map(([k, v]) => [k, { name: v.name, color: v.color }]));

// ---------- 口头禅 ----------
const phraseMap = new Map();
for (const m of human) {
  if (m.type !== 'text') continue;
  const els = m.content?.elements || [];
  if (els.some((e) => e.type !== 'text')) continue;
  const rawTxt = elementText(m);
  if (!rawTxt || rawTxt.length > 12 || /https?:\/\//.test(rawTxt) || rawTxt.startsWith('/')) continue;
  if (!phraseMap.has(rawTxt)) phraseMap.set(rawTxt, 0);
  phraseMap.set(rawTxt, phraseMap.get(rawTxt) + 1);
}
const catchphrases = [...phraseMap.entries()].filter(([, c]) => c >= 5).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([text, count]) => ({ text, count }));

// ---------- 相册（表情包） ----------
const allImageEls = [];
for (const m of human) {
  for (const e of m.content?.elements || []) {
    if (e.type === 'image' && e.data?.localPath) {
      allImageEls.push({ localPath: e.data.localPath, uid: m.sender.uid, ts: Number(m.timestamp), subType: e.data.subType, filename: e.data.filename });
    }
  }
}
const gallery = [];
let gi = 0;
for (const lp of curation.gallery || []) {
  const hits = allImageEls.filter((x) => x.localPath === lp);
  if (!hits.length) continue;
  const file = path.join(resourceRoot, lp);
  if (!fs.existsSync(file)) continue;
  const senderCounts = new Map();
  for (const h of hits) senderCounts.set(h.uid, (senderCounts.get(h.uid) || 0) + 1);
  const senders = [...senderCounts.entries()].sort((a, b) => b[1] - a[1]).map(([uid, c]) => ({ name: nameOfUid(uid), count: c }));
  const primary = senders[0];
  gi++;
  const outName = `sticker-${String(gi).padStart(2, '0')}.webp`;
  const dest = path.join(publicMedia, 'stickers', outName);
  await sharp(file).rotate().resize(720, 720, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 100 }).toFile(dest);
  gallery.push({
    id: outName.replace('.webp', ''), src: `media/stickers/${outName}`,
    count: hits.length, sender: primary.name, senderCount: primary.count, senders,
    firstDate: dateKey(Math.min(...hits.map((h) => h.ts))),
  });
}

// ---------- 名场面 ----------
let selectedQuotes = [];
if (curation.quotes?.length) {
  selectedQuotes = curation.quotes.map((q) => {
    if (typeof q === 'string') return quoteCandidates.find((c) => c.id === q);
    const base = quoteCandidates.find((c) => c.id === q.id);
    return base ? { ...base, ...q } : null;
  }).filter(Boolean);
}
if (!selectedQuotes.length) {
  selectedQuotes = quoteCandidates.filter((q) => q.text && !q.hasUrl && q.count >= 2).slice(0, 3);
}
const quotes = selectedQuotes.map((q) => ({
  id: q.id, name: people.get(q.senderUid)?.name || q.senderName, avatar: people.get(q.senderUid)?.avatar || null,
  text: cleanText(q.text), replyCount: q.count, date: q.date, authorNote: q.authorNote || '',
}));

// ---------- 年度书签 ----------
const jsonMessages = messages.filter((m) => !m.system && m.type === 'json');
const bookmarks = [];
const usedBookmarks = new Set();
for (const matcher of curation.bookmarkMatchers || []) {
  const m = jsonMessages.find((x) => !usedBookmarks.has(x.id) && (x.content?.elements?.[0]?.data?.title || x.content?.text || '').includes(matcher));
  if (!m) continue;
  usedBookmarks.add(m.id);
  const d = m.content?.elements?.[0]?.data || {};
  let title = d.title || m.content?.text || '';
  title = title.replace(/^\[(分享|QQ小程序|分享)\]\s*/g, '').replace(/^【分享】/g, '').trim();
  const url = d.url || '';
  bookmarks.push({
    id: m.id, title, description: (d.description || '').replace(/^【分享】/, '').trim(),
    url, domain: urlDomain(url) || '站外分享', sharer: nameOfUid(m.sender.uid),
    sharerAvatar: people.get(m.sender.uid)?.avatar || null,
    date: dateKey(Number(m.timestamp)),
  });
}
if (!bookmarks.length) {
  for (const m of jsonMessages) {
    const d = m.content?.elements?.[0]?.data || {};
    if (d.url) bookmarks.push({ id: m.id, title: (d.title || '').replace(/^【分享】/, ''), url: d.url, domain: urlDomain(d.url), sharer: nameOfUid(m.sender.uid), sharerAvatar: people.get(m.sender.uid)?.avatar || null, date: dateKey(Number(m.timestamp)) });
  }
  bookmarks.splice(6);
}

// ---------- 汇总 ----------
const albumCount = [...messages].reduce((s, m) => {
  const t = m.type;
  if (t === 'forward') s.forwards++;
  if (t === 'file') s.files++;
  if (t === 'video') s.videos++;
  if (t === 'reply') s.replies++;
  return s;
}, { forwards: 0, files: 0, videos: 0, replies: 0 });
const dotDate = (s) => s.replaceAll('-', '.');
const meta = {
  groupName: raw.chatInfo?.name || 'DoublEE 茶馆',
  year,
  generatedAt: new Date().toISOString(),
  periodStart: `${PERIOD_START_DATE} ${PERIOD_START_TIME}`,
  periodEnd: `${PERIOD_END_DATE} ${PERIOD_END_TIME}`,
  startDate: PERIOD_START_DATE, endDate: PERIOD_END_DATE,
  // 对外展示统一精确到天；时间边界仍按上面的 00:00 计算
  periodLabel: `${dotDate(PERIOD_START_DATE)} — ${dotDate(PERIOD_END_DATE)}`,
  periodShort: `${dotDate(PERIOD_START_DATE)} — ${dotDate(PERIOD_END_DATE)}`,
  startTime: PERIOD_START_TIME, endTime: PERIOD_END_TIME,
  spanDays, calendarDays, sourceFile: path.basename(jsonPath),
};
const stats = {
  exportRecords: rawMessages.length,
  excludedOutOfYear,
  totalRecords: yearMessages.length,
  mergedYearEndMessages: mergedPrevYearEnd.length,
  mergedYearEndSourceDate: PREV_YEAR_END_DATE,
  mergedYearEndTargetDate: MERGE_TARGET_DATE,
  humanMessages: human.length,
  systemMessages: systemMessages.length,
  botMessages: botMessages.length,
  recalledMessages: recalledCount,
  activeDays, calendarDays, spanDays, quietDays, peopleCount: peopleOut.length,
  avgPerActiveDay: +(human.length / activeDays).toFixed(1),
  imageRefs: mediaStats.imageRefs, stickerRefs: mediaStats.stickerRefs, photoRefs: mediaStats.photoRefs,
  replies: albumCount.replies, replyEdges: replyEdgeSum, forwards: albumCount.forwards,
  files: albumCount.files, videos: albumCount.videos, linkMessages,
  hottestDay: { date: hottestDay.date, count: hottestDay.count, weekday: hottestDayWeekday },
  hottestMonth: { key: hottestMonth.key, label: hottestMonth.label, count: hottestMonth.count, share: hottestMonth.share },
  avgPerDay: +(human.length / calendarDays).toFixed(1),
};

const report = {
  meta, stats, monthly,
  calendar: { weeks: weeksCount, startDow, days: calendar, firstDay: CALENDAR_START, lastDay: CALENDAR_END },
  hourly, people: peopleOut, rankings,
  network: {
    nodes: nodes.map(({ _out, _in, ...n }) => n),
    edges,
  },
  honors, cloud: { themes: themesOut, words },
  catchphrases, gallery, quotes, bookmarks,
  notes: [
    `时间均按北京时间（UTC+8）统计，统计区间固定为 ${meta.periodLabel}。`,
    ...(mergedPrevYearEnd.length
      ? [`${PREV_YEAR_END_DATE} 的 ${mergedPrevYearEnd.length} 条真人发言并入 ${reportYear} 年 1 月（按 ${MERGE_TARGET_DATE}）统计；当日系统消息与 Q 群管家未计入。`]
      : []),
    `发言、榜单与词云只统计 ${peopleOut.length} 位真人成员，不含系统消息、撤回提示与 Q 群管家。`,
    '转发消息按 1 条计，不展开转发内部的聊天记录；一条消息里的多张图片按图片数量分别统计。',
    '被回复次数按“别人直接回复了 TA 的消息”去重计数，不包含自己回复自己。',
  ],
};

fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2), 'utf8');
fs.writeFileSync(path.join(projectRoot, 'scripts', 'debug-quotes.json'), JSON.stringify(debugCandidates, null, 2), 'utf8');

console.log('report.json 已生成');
console.log(`  ${meta.groupName} · ${meta.periodLabel}`);
console.log(`  消息 ${stats.humanMessages}（${year} 年记录 ${stats.totalRecords}，另并入 ${PREV_YEAR_END_DATE} 真人消息 ${stats.mergedYearEndMessages} 条，原始导出 ${stats.exportRecords}${excludedOutOfYear ? `，未计入 ${excludedOutOfYear} 条非 ${year} 年记录` : ''}），${stats.peopleCount} 人，${stats.activeDays}/${stats.calendarDays} 天活跃`);
console.log(`  词云 ${words.length} 词，表情包 ${gallery.length} 张，书签 ${bookmarks.length} 条，名场面 ${quotes.length} 条`);
console.log('  荣誉：' + honors.map((h) => `${h.label}=${h.name}(${h.value})`).join(' / '));
