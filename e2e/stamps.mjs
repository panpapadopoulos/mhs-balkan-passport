import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge' });
const p = await (await b.newContext({ viewport: { width: 700, height: 260 }, deviceScaleFactor: 2 })).newPage();
await p.goto('http://localhost:5173/passport/');
await p.evaluate(() => { sessionStorage.setItem('balkan-passport:opened','1'); const all={}; [1,2,3,4,6,7,8,9,10].forEach(n=>all[n]='x'); localStorage.setItem('balkan-passport:v1', JSON.stringify({version:1,deviceId:'x',team:{name:'T',code:'',members:[],registeredAt:new Date().toISOString()},answers:{},completed:all,photo:null,sync:{},review:{},stampsSeen:['greek','serbian','christmas','culture']})); });
await p.goto('http://localhost:5173/passport/#/certificate'); await p.reload(); await p.waitForTimeout(800);
await p.addStyleTag({ content: '[aria-label$="stamp"]{width:150px!important;height:150px!important}' });
await p.locator('section[aria-label="Certificate of completion"] .flex.justify-center').screenshot({ path: 'e2e/screenshots/stamps.png' });
await b.close();
