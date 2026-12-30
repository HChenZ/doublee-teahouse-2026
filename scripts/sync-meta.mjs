/**
 * 根据 src/data/report.json 同步 index.html 里的标题与分享描述，
 * 避免替换成最终数据后页面标题、description、og 信息仍停留在旧数字。
 * 用法：node scripts/sync-meta.mjs（通常在 npm run data 后自动执行）
 */
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = path.resolve(process.cwd());
const report = JSON.parse(fs.readFileSync(path.join(projectRoot, 'src', 'data', 'report.json'), 'utf8'));
const { meta, stats } = report;

const fmt = new Intl.NumberFormat('zh-CN');

const group = meta.groupName;
const pageTitle = `${group} · ${meta.year} 年度报告`;
const periodText = meta.periodLabel;
const description = `信号满格，茶还热着。${group} ${meta.year} 年度群聊报告（${periodText}）：${fmt.format(stats.humanMessages)} 句发言，${stats.activeDays} 个有消息的日子，${stats.peopleCount} 位群友。`;
const ogTitle = pageTitle;
const ogDescription = `信号满格，茶还热着。${fmt.format(stats.humanMessages)} 句发言，${stats.activeDays} 个有消息的日子，看看这一年我们在聊什么。`;

const htmlPath = path.join(projectRoot, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const escapeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function setMeta(input, attr, key, value) {
  const re = new RegExp(`(<meta\\s+${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s+content=")[^"]*(")`);
  if (!re.test(input)) {
    throw new Error(`index.html 中找不到 ${attr}="${key}"`);
  }
  return input.replace(re, `$1${escapeAttr(value)}$2`);
}

html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeText(pageTitle)}</title>`);
html = setMeta(html, 'name', 'description', description);
html = setMeta(html, 'property', 'og:title', ogTitle);
html = setMeta(html, 'property', 'og:description', ogDescription);
fs.writeFileSync(htmlPath, html, 'utf8');

console.log('index.html 标题与分享描述已同步：');
console.log(`  title: ${pageTitle}`);
console.log(`  description: ${description}`);
