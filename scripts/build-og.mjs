/**
 * 用本机 Chrome / Edge 无头模式把分享封面渲染成 1200×630 的 PNG。
 * 数据与文案全部取自 src/data/report.json，替换数据后重新运行即可。
 * 用法：node scripts/build-og.mjs
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const projectRoot = path.resolve(process.cwd());
const report = JSON.parse(fs.readFileSync(path.join(projectRoot, 'src', 'data', 'report.json'), 'utf8'));
const { meta, stats } = report;
const outFile = path.join(projectRoot, 'public', 'media', 'og-cover.png');

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}

const browser = findBrowser();
if (!browser) {
  console.warn('未找到 Chrome / Edge，跳过分享封面生成。可手动把 public/media/og-cover.png 换成 1200×630 的图片。');
  process.exit(0);
}

const fmt = new Intl.NumberFormat('zh-CN');
const fileUrl = (p) => pathToFileURL(p).href;
const fontCN = fileUrl(path.join(projectRoot, 'node_modules/@fontsource-variable/noto-sans-sc/index.css'));
const fontNum = fileUrl(path.join(projectRoot, 'node_modules/@fontsource-variable/space-grotesk/index.css'));
const avatar = fileUrl(path.join(projectRoot, 'public/media/avatar-group.webp'));

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<link rel="stylesheet" href="${fontCN}" />
<link rel="stylesheet" href="${fontNum}" />
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 1200px; height: 630px; overflow: hidden; background: #040b1e; }
  body {
    font-family: 'Noto Sans SC Variable', 'Microsoft YaHei', sans-serif; color: #f2f8ff;
    background:
      radial-gradient(58% 78% at 88% 42%, rgba(64, 120, 255, 0.30), transparent 62%),
      radial-gradient(46% 60% at 100% 100%, rgba(139, 92, 255, 0.30), transparent 66%),
      radial-gradient(40% 55% at 0% 100%, rgba(60, 242, 232, 0.12), transparent 66%),
      #040b1e;
  }
  #og { position: relative; width: 1200px; height: 630px; overflow: hidden; }
  .grid {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(126,168,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(126,168,255,.07) 1px, transparent 1px);
    background-size: 60px 60px;
    -webkit-mask-image: radial-gradient(ellipse 80% 90% at 62% 50%, #000 15%, transparent 82%);
    mask-image: radial-gradient(ellipse 80% 90% at 62% 50%, #000 15%, transparent 82%);
  }
  .glow { position: absolute; border-radius: 50%; filter: blur(4px); }
  .glow.a { width: 420px; height: 420px; right: 40px; top: 90px; background: radial-gradient(circle, rgba(60,242,232,.20), transparent 65%); }
  .glow.b { width: 360px; height: 360px; right: 210px; bottom: -120px; background: radial-gradient(circle, rgba(255,95,210,.24), transparent 66%); }
  .brand { position: absolute; left: 64px; top: 50px; display: flex; align-items: center; gap: 16px; }
  .brand img { width: 58px; height: 58px; border-radius: 16px; border: 1.5px solid rgba(124,234,255,.5); box-shadow: 0 0 26px rgba(60,242,232,.28); object-fit: cover; }
  .brand strong { display: block; font-size: 25px; font-weight: 800; letter-spacing: .01em; }
  .brand span { display: block; margin-top: 3px; font-size: 14px; color: #8ea8ce; letter-spacing: .08em; }
  .pill {
    position: absolute; right: 64px; top: 56px; display: inline-flex; align-items: center; gap: 9px;
    height: 42px; padding: 0 20px; border-radius: 999px; border: 1px solid rgba(74,243,234,.34);
    background: rgba(10,28,60,.66); color: #b9f7f2; font-size: 16px; font-weight: 600; letter-spacing: .08em;
  }
  .pill i { width: 8px; height: 8px; border-radius: 50%; background: #3cf2e8; box-shadow: 0 0 10px #3cf2e8; }
  .headline { position: absolute; left: 60px; top: 148px; margin: 0; font-size: 104px; line-height: 1.12; font-weight: 900; letter-spacing: -.035em; }
  .headline .l2 {
    background: linear-gradient(100deg, #5cf4ea 0%, #6fb4ff 48%, #ff7ad9 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent;
  }
  .sub { position: absolute; left: 66px; top: 396px; margin: 0; font-size: 21px; color: #9db4d6; letter-spacing: .01em; }
  .stats { position: absolute; left: 64px; bottom: 62px; display: flex; gap: 44px; align-items: flex-end; }
  .stat small { display: block; font-size: 13.5px; color: #7f97bd; letter-spacing: .06em; margin-bottom: 5px; }
  .stat b { font-family: 'Space Grotesk Variable', 'Noto Sans SC Variable', sans-serif; font-size: 44px; font-weight: 700; line-height: 1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
  .stat b em { font-style: normal; font-family: 'Noto Sans SC Variable', sans-serif; font-size: 15px; font-weight: 500; color: #8ea8ce; margin-left: 5px; letter-spacing: 0; }
  .stat b.c { color: #6df6ee; } .stat b.v { color: #ff86df; }
  .foot { position: absolute; right: 64px; bottom: 66px; text-align: right; font-size: 14px; color: #748cb2; line-height: 1.75; letter-spacing: .03em; }
  .foot strong { display: block; color: #cfe0f8; font-size: 15px; font-weight: 600; }
  .art { position: absolute; right: 72px; top: 118px; width: 352px; height: 352px; }
  .art .ring { position: absolute; inset: -22px; border-radius: 50%; border: 1px dashed rgba(126,168,255,.28); }
  .art .ring.r2 { inset: -46px; border-color: rgba(126,168,255,.14); }
  .art .chip {
    position: absolute; inset: 0; border-radius: 84px; padding: 6px;
    background: linear-gradient(135deg, #5cf4ea 0%, #4f8cff 46%, #b06bff 74%, #ff70d6 100%);
    box-shadow: 0 0 70px rgba(70,150,255,.42), 0 0 110px rgba(255,95,210,.22);
    transform: rotate(-4deg);
  }
  .art .chip img { width: 100%; height: 100%; object-fit: cover; border-radius: 78px; display: block; background: #06122e; }
  .art .tag {
    position: absolute; display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 999px;
    background: rgba(5,14,36,.86); border: 1px solid rgba(126,168,255,.26); font-size: 14px; font-weight: 500; color: #dbe9ff; white-space: nowrap;
    box-shadow: 0 10px 26px rgba(0,0,0,.35);
  }
  .art .tag i { width: 7px; height: 7px; border-radius: 50%; }
  .art .t1 { left: -74px; top: 26px; } .art .t1 i { background: #3cf2e8; box-shadow: 0 0 9px #3cf2e8; }
  .art .t2 { right: -40px; top: 150px; } .art .t2 i { background: #ff70d6; box-shadow: 0 0 9px #ff70d6; }
  .art .t3 { left: -30px; bottom: 8px; } .art .t3 i { background: #8b5cff; box-shadow: 0 0 9px #8b5cff; }
</style>
</head>
<body>
<div id="og">
  <div class="grid"></div>
  <div class="glow a"></div><div class="glow b"></div>
  <div class="brand"><img src="${avatar}" alt="" /><div><strong>${meta.groupName}</strong><span>${meta.year} 年度群聊报告</span></div></div>
  <div class="pill"><i></i>${meta.periodShort}</div>
  <h1 class="headline">信号满格，<br /><span class="l2">茶还热着。</span></h1>
  <p class="sub">${meta.periodLabel}，一整年的茶馆日常。</p>
  <div class="art">
    <span class="ring"></span><span class="ring r2"></span>
    <div class="chip"><img src="${avatar}" alt="" /></div>
    <span class="tag t1"><i></i>${fmt.format(stats.humanMessages)} 条发言</span>
    <span class="tag t2"><i></i>${stats.activeDays} 天有茶</span>
    <span class="tag t3"><i></i>${stats.peopleCount} 位群友</span>
  </div>
  <div class="stats">
    <div class="stat"><small>真人发言</small><b>${fmt.format(stats.humanMessages)}<em>条</em></b></div>
    <div class="stat"><small>有消息的日子</small><b class="c">${stats.activeDays}<em>天</em></b></div>
    <div class="stat"><small>茶馆群友</small><b class="v">${stats.peopleCount}<em>位</em></b></div>
  </div>
  <div class="foot"><strong>${meta.periodShort}</strong>${stats.calendarDays} 个自然日 · 北京时间</div>
</div>
</body>
</html>`;

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'doub-og-'));
const tmpHtml = path.join(tmpDir, 'og.html');
fs.writeFileSync(tmpHtml, html, 'utf8');

try {
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1200,630',
    '--virtual-time-budget=6000',
    `--screenshot=${outFile}`,
    pathToFileURL(tmpHtml).href,
  ], { stdio: 'ignore', timeout: 60000 });
  if (!fs.existsSync(outFile)) throw new Error('浏览器没有生成截图文件');
  console.log(`分享封面已生成：${path.relative(projectRoot, outFile)}`);
} catch (err) {
  console.warn('分享封面生成失败（不影响页面数据）：' + (err instanceof Error ? err.message : String(err)));
  console.warn('可稍后重试 node scripts/build-og.mjs，或手动替换 public/media/og-cover.png。');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
