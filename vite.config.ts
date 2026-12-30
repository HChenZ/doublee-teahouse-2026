import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { env: Record<string, string | undefined> };

/**
 * 社交平台的链接预览抓取器不解析相对路径的 og:image。
 * CI 构建时通过环境变量 SITE_URL（形如 https://<user>.github.io/<repo>/）
 * 把它替换成绝对地址；本地未设置时保持 index.html 原样。
 */
function absoluteOgImage(): Plugin {
  return {
    name: 'absolute-og-image',
    transformIndexHtml(html) {
      const siteUrl = process.env.SITE_URL;
      if (!siteUrl) return html;
      const ogImage = new URL('media/og-cover.png', siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).href;
      return html.replace(
        /(<meta\s+property="og:image"\s+content=")[^"]*(")/,
        `$1${ogImage}$2`,
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), absoluteOgImage()],
  base: './',
  server: { host: '127.0.0.1', port: 5173 },
  build: { target: 'es2020', chunkSizeWarningLimit: 1200 },
});
