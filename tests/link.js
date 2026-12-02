// Ссылка из Telegram: параметр запуска приходит в #tgWebAppStartParam (хэш не пустой) — должен открыться экран входа в комнату
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const bad = [];
  for (const h of ['#tgWebAppStartParam=ABCDE', '#tgWebAppData=query_id%3Dx&tgWebAppVersion=7.0&tgWebAppStartParam=K7M2P&tgWebAppPlatform=ios']) {
    const p = await b.newPage(); p.on('pageerror', e => bad.push(e.message));
    await p.goto('http://localhost:3111/?fast' + h); await p.waitForTimeout(900);
    const code = await p.evaluate(() => document.querySelector('#jc') && document.querySelector('#jc').textContent), vis = await p.evaluate(() => !document.querySelector('#jc').closest('[hidden]'));
    console.log(h.slice(0, 40), '->', code, vis); if (!/^[A-Z0-9]{5}$/.test(code || '') || !vis) bad.push('не открылся вход: ' + h);
    await p.close();
  }
  console.log('PROBLEMS:', bad); await b.close();
})();
