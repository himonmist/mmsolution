// Renders manual.html to PDF with Chromium: node docs/manual/render.cjs
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(__dirname, 'manual.html'), { waitUntil: 'networkidle' });
  const foot = `<div style="width:100%;font-family:Inter,sans-serif;font-size:18px;color:#4A5A6A;padding:0 16mm;display:flex;justify-content:space-between;align-items:center"><span><b style="color:#2E9E44">LinkVision</b> Software Solution · Admin Manual v1.0</span><span><span class="pageNumber"></span></span></div>`;
  const out = path.join(__dirname, 'MM-Business-Solution-Admin-User-Manual-v1.0.pdf');
  const body = path.join(__dirname, '.body.pdf'), cover = path.join(__dirname, '.cover.pdf');
  // Cover without footer, remaining pages with footer + page numbers, then merged (poppler pdfunite).
  await p.pdf({ path: cover, format: 'A4', printBackground: true, pageRanges: '1', preferCSSPageSize: true });
  await p.pdf({ path: body, format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: foot, preferCSSPageSize: true });
  const { execFileSync } = require('child_process');
  const fs = require('fs');
  const n = Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [body]).toString())[1]);
  execFileSync('pdfseparate', ['-f', '2', '-l', String(n), body, path.join(__dirname, '.p-%d.pdf')]);
  const parts = Array.from({ length: n - 1 }, (_, i) => path.join(__dirname, `.p-${i + 2}.pdf`));
  execFileSync('pdfunite', [cover, ...parts, out]);
  for (const f of [body, cover, ...parts]) fs.unlinkSync(f);
  await b.close(); console.log('pdf done');
})();
