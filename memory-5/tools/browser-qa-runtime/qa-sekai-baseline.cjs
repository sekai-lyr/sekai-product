const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--enable-gpu','--use-angle=d3d11','--enable-webgl','--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const reqs = [];
  page.on('response', async r => { try { const h = r.headers(); reqs.push({ u: r.url().replace('https://sekaisong.com',''), s: r.status(), len: h['content-length']||'', enc: h['content-encoding']||'', ct: (h['content-type']||'').split(';')[0], cc: h['cache-control']||'' }); } catch {} });
  const t0 = Date.now();
  const resp = await page.goto('https://sekaisong.com/sekai/', { waitUntil: 'load', timeout: 60000 });
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(3000);
  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const paint = performance.getEntriesByType('paint').map(p => [p.name, Math.round(p.startTime)]);
    const res = performance.getEntriesByType('resource').map(r => ({ n: r.name.replace('https://sekaisong.com',''), type: r.initiatorType, start: Math.round(r.startTime), dur: Math.round(r.duration), size: r.transferSize, decoded: r.decodedBodySize }));
    const gl = (() => { try { const c = document.createElement('canvas'); const g = c.getContext('webgl2'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return g ? (d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'webgl2') : 'no-webgl'; } catch(e){ return 'err:'+e.message; } })();
    return { status: document.querySelector('#load-status')?.textContent, startDisabled: document.querySelector('#start')?.disabled, errorHidden: document.querySelector('#error')?.hidden, canvas: !!document.querySelector('#game canvas'), paint, res, gl, nav: { ttfb: Math.round(nav.responseStart||0), domContentLoaded: Math.round(nav.domContentLoadedEventEnd||0), load: Math.round(nav.loadEventEnd||0) } };
  });
  console.log('HTTP', resp.status(), 'loadMs', loadMs);
  console.log(JSON.stringify(metrics, null, 1));
  console.log('--- requests ---');
  for (const r of reqs) console.log(`${r.s} ${r.ct} enc=${r.enc||'-'} len=${r.len||'-'} ${r.u}`);
  await page.screenshot({ path: 'F:\\Sekai_Data\\Deepseek\\sekai-live-01.png', fullPage: false });
  await page.click('#start', { timeout: 5000 }).catch(e => console.log('click start failed:', e.message));
  await page.waitForTimeout(4000);
  await page.screenshot({ path: 'F:\\Sekai_Data\\Deepseek\\sekai-live-02.png', fullPage: false });
  const fps = await page.evaluate(() => new Promise(res => { let n=0; const t0=performance.now(); function loop(){ n++; if(performance.now()-t0<2000) requestAnimationFrame(loop); else res(Math.round(n/((performance.now()-t0)/1000))); } requestAnimationFrame(loop); }));
  console.log('FPS', fps);
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
