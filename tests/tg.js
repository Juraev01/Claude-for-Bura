const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [], calls = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message));
  await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'application/javascript', body: `
    window.Telegram={WebApp:{platform:'ios',initData:'x',initDataUnsafe:{user:{first_name:'Алишер'},start_param:'ABC12'},ready(){__c('ready')},expand(){__c('expand')},setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){__c('noswipe')},enableClosingConfirmation(){__c('confirm')},disableClosingConfirmation(){},openTelegramLink(u){__c('share '+u)},
    BackButton:{show(){__c('back-show')},hide(){__c('back-hide')},onClick(f){window.__bf=f}}}};` }));
  await p.addInitScript(() => { window.__calls = []; window.__c = s => window.__calls.push(s); });
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(600);
  console.log('hash', await p.evaluate(() => location.hash), 'join screen', await p.evaluate(() => !document.querySelector('#join').hidden || !document.querySelector('#lobby').hidden));
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(300);
  console.log('name', await p.evaluate(() => document.querySelector('#meN').textContent));
  await p.evaluate(() => __bk.startLocal('duel')); await p.waitForTimeout(500);
  await p.evaluate(() => window.__bf()); await p.waitForTimeout(200);
  console.log('menu opened via back', await p.evaluate(() => !!document.querySelector('#md .sheet')));
  console.log(await p.evaluate(() => window.__calls), errs); await b.close();
})();
