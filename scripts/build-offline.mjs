import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const tmpDir = path.join(rootDir, 'dist-offline-tmp');
const outDir = path.join(rootDir, 'dist-offline');
const outFile = path.join(outDir, '금융지주_경영공시_대시보드_오프라인.html');
const logosDir = path.join(rootDir, 'public', 'logos');

// 1. Run data verification & offline Vite IIFE build
execSync('node scripts/verify-data.mjs', { stdio: 'inherit', cwd: rootDir });
execSync('npx vite build', {
  stdio: 'inherit',
  cwd: rootDir,
  env: { ...process.env, VITE_OFFLINE: 'true' },
});

// 2. Read built JS and CSS
const assetsDir = path.join(tmpDir, 'assets');
const assetFiles = fs.readdirSync(assetsDir);
const jsFile = assetFiles.find((f) => f.endsWith('.js'));
const cssFile = assetFiles.find((f) => f.endsWith('.css'));

if (!jsFile || !cssFile) {
  console.error('Missing built JS or CSS in dist-offline-tmp/assets:', assetFiles);
  process.exit(1);
}

let jsContent = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');
const cssContent = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');

// 3. Inline all public/logos/*.png as base64 data URIs
if (fs.existsSync(logosDir)) {
  for (const file of fs.readdirSync(logosDir)) {
    const ext = path.extname(file).toLowerCase();
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.svg'
          ? 'image/svg+xml'
          : ext === '.jpg' || ext === '.jpeg'
            ? 'image/jpeg'
            : null;
    if (!mime) continue;
    const b64 = fs.readFileSync(path.join(logosDir, file)).toString('base64');
    const dataUri = `data:${mime};base64,${b64}`;
    jsContent = jsContent.split(`/logos/${file}`).join(dataUri);
  }
}

// Safely escape </script> inside inline script
const safeJs = jsContent.replace(/<\/script/gi, '<\\/script');

// 4. Assemble completely self-contained HTML (zero external fonts, zero external URLs)
const html = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>국내 5대 금융지주 경영공시 현황 (오프라인)</title>
    <style>${cssContent}</style>
  </head>
  <body class="bg-white text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
    <div id="root"></div>
    <script>${safeJs}</script>
  </body>
</html>
`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, html, 'utf8');

// 5. Clean up temporary build directory
fs.rmSync(tmpDir, { recursive: true, force: true });

const sizeKb = (fs.statSync(outFile).size / 1024).toFixed(1);
console.log(`\nOffline single-file HTML generated: ${outFile} (${sizeKb} KB)`);
