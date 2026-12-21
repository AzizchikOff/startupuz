// Optional local QA tool. Requires Playwright and a Chromium executable.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { once } = require('node:events');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');

async function run() {
  const dir = mkdtempSync(join(tmpdir(),'startuphub-browser-'));
  const password = randomUUID(), adminPassword = randomUUID();
  const server = spawn(process.execPath,['server.js','--demo'], {
    env: { HOST:'127.0.0.1', PORT:'0', STARTUPHUB_DB:join(dir,'qa.db'),
      STARTUPHUB_ADMIN_EMAIL:'moderator@example.test', STARTUPHUB_ADMIN_PASSWORD:adminPassword,
      STARTUPHUB_DEMO_PASSWORD:password },
    stdio:['ignore','pipe','inherit']
  });
  const exited = once(server,'exit');
  let browser;
  try {
    const [line] = await Promise.race([once(server.stdout,'data'),exited.then(()=>{throw Error('Server ishga tushmadi')})]);
    const base = line.toString().trim().split(' → ')[1];
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
    const errors = [];
    for (const [email,paths] of [
      ['', ['/','/startaplar','/startaplar/1','/investorlar','/kirish','/royxatdan-otish']],
      ['asoschi@demo.uz', ['/kabinet','/kabinet/loyihalar','/kabinet/loyihalar/1','/kabinet/loyihalar/yangi','/kabinet/chat','/kabinet/sorovlar','/kabinet/sozlamalar','/investorlar']],
      ['investor@demo.uz', ['/kabinet','/kabinet/saqlangan','/kabinet/investor-profili','/kabinet/bildirishnomalar','/startaplar','/startaplar/1']],
      ['moderator@example.test', ['/admin']]
    ]) {
      const page = await browser.newPage();
      page.setDefaultTimeout(5000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400 && !(r.status()===404 && r.url()===base+'/api/bootstrap' && r.headers()['content-type']==='text/plain')) errors.push(r.status()+' '+r.url())});
      if(email){
        await page.goto(base+'/kirish');
        await page.fill('[name=email]',email);
        await page.fill('[name=password]',email==='moderator@example.test'?adminPassword:password);
        await page.press('[name=password]','Enter');
        await page.waitForURL(url=>url.pathname!='/kirish');
      }
      for(const path of paths){
        await page.goto(base+path);
        const heading=page.locator('main h1,main h2').first();
        await heading.waitFor();
        await page.locator('.skeleton').first().waitFor({state:'hidden'});
        if(page.url()!==base+path) throw Error(page.url());
        for(const width of [1280,360]){
          await page.setViewportSize({width,height:850});
          const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
          if(overflow>1) errors.push([path,width,overflow]);
        }
        console.log(path,await heading.innerText());
      }
      if(!email){
        await page.locator('.nav-toggle').click();
        await page.locator('#navigation a[href="/startaplar"]').click();
        await page.waitForURL(base+'/startaplar');
        await page.route('**/api/bootstrap', route=>route.fulfill({status:404,contentType:'text/plain',body:'Not Found'}),{times:1});
        await page.reload();
        await page.getByText(/API JSON qaytarmadi/).waitFor();
        await page.getByRole('button',{name:'Qayta urinish'}).click();
        await page.locator('main h1,main h2').first().waitFor();
      }
      await page.close();
    }
    if(errors.length) throw Error(JSON.stringify(errors));
  } finally {
    server.kill();
    await exited;
    await browser?.close();
    rmSync(dir,{recursive:true,force:true});
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
