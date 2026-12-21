import {randomUUID} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createInterface} from 'node:readline';

test('Loyiha, moderatsiya, bog‘lanish, analitika va PDF ruxsatlari', {timeout:15000}, async t=>{
  const dir=await mkdtemp(join(tmpdir(),'startuphub-'));
  const adminPassword=randomUUID();
  const processUnderTest=spawn(process.execPath,['server.js','--demo','--port','0'],{
    cwd:new URL('.',import.meta.url),
    env:{HOST:'127.0.0.1',STARTUPHUB_ADMIN_EMAIL:'moderator@example.test',STARTUPHUB_ADMIN_PASSWORD:adminPassword,STARTUPHUB_DB:join(dir,'test.db'),STARTUPHUB_SECURE_COOKIE:'0'},
    stdio:['ignore','pipe','inherit'],
  });
  const exited=once(processUnderTest,'exit');
  t.after(async()=>{
    processUnderTest.kill();
    await exited;
    await rm(dir,{recursive:true,force:true});
  });
  const lines=createInterface({input:processUnderTest.stdout});
  const startup=await Promise.race([once(lines,'line'),exited.then(()=>{throw new Error('Server ishga tushmadi.');})]);
  const base=startup[0].split(' → ')[1];
  function client() {
    let cookie='';
    return async (path,data,status=200) => {
      const response=await fetch(base+'/api/'+path,{method:data===undefined?'GET':'POST',
        headers:{cookie,'content-type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
      cookie=response.headers.get('set-cookie')?.split(';')[0]??cookie;
      const value=response.headers.get('content-type').startsWith('application/json')?await response.json():Buffer.from(await response.arrayBuffer());
      assert.equal(response.status,status,`${path}: ${JSON.stringify(value)}`);
      return value;
    };
  }
  const owner=client(), investor=client(), admin=client(), guest=client();

  // Health check endpoint
  const health=await guest('health');
  assert.equal(health.ok,true);
  assert.equal(health.status,'healthy');
  assert.equal(health.db,'connected');

  // Malformed JSON and invalid Content-Type handling
  const badJsonRes=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:'{broken'});
  assert.equal(badJsonRes.status,400);
  assert.equal(typeof (await badJsonRes.json()).error,'string');
  const badTypeRes=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'text/plain'},body:'{}'});
  assert.equal(badTypeRes.status,415);

  for(const [call,name] of [[owner,'asoschi'],[investor,'investor']]) await call('login',{email:name+'@demo.uz',password:'StartupHub123!'});
  await admin('login',{email:'admin@demo.uz',password:'StartupHub123!'},401);
  await admin('login',{email:'moderator@example.test',password:adminPassword});
  await guest('upload',{},401);
  await guest('register',{email:'role@example.test',password:adminPassword,name:'Role',role:'admin'},400);
  assert.equal((await investor('cabinet')).analytics,undefined);
  await guest('register',{email:'test@example.uz',password:'Sinov12345!',name:'Sinovchi',role:'investor',city:'Samarqand'});
  const guestBoot=await guest('bootstrap');
  assert.equal(guestBoot.user.role,'investor');
  assert.equal(guestBoot.user.city,'Samarqand');
  await guest('logout',{});
  assert.equal((await guest('bootstrap')).user,null);

  const ideas=(await owner('cabinet')).mine.filter(p=>p.state==='draft');
  assert.deepEqual(ideas.map(p=>p.title).sort(),['Mahalla Ustasi','SuvNavbat']);
  assert.ok(!(await guest('bootstrap')).projects.some(p=>ideas.some(d=>d.id===p.id)));

  const directory=await guest('investors');
  assert.equal(directory.length,1);
  assert.equal(directory[0].contact,undefined);
  assert.ok(Array.isArray(directory[0].regions));
  const investorId=directory[0].id;
  const invitation={investor:investorId,pid:1,message:'AgroScan loyihamiz bo‘yicha hamkorlikni muhokama qilmoqchimiz.'};
  await owner('invite',{...invitation,pid:ideas[0].id},403);
  await owner('invite',invitation);
  await owner('invite',invitation);
  const incomingInvite=(await investor('cabinet')).requests.find(r=>r.pid===1);
  assert.equal(incomingInvite.invitation,true);
  assert.equal(incomingInvite.contact,undefined);
  await investor('chat/'+incomingInvite.id,undefined,403);
  await owner('decide',{id:incomingInvite.id,action:'accepted'},403);
  await investor('decide',{id:incomingInvite.id,action:'accepted'});
  assert.equal((await owner('cabinet')).requests.find(r=>r.id===incomingInvite.id).contact,'@madina_demo');
  assert.equal((await investor('cabinet')).requests.find(r=>r.id===incomingInvite.id).contact,'@dilshod_demo');
  const message={id:incomingInvite.id,body:'Assalomu alaykum, uchrashuvga tayyormisiz?',key:'chat-test-unique'};
  await admin('message',message,403);
  await Promise.all([owner('message',message),owner('message',message)]);
  assert.equal((await investor('chats'))[0].unread,1);
  const conversation=await investor('chat/'+incomingInvite.id);
  assert.equal(conversation.length,1);
  assert.equal(conversation[0].body,message.body);
  // Incremental chat polling check
  assert.deepEqual(await investor(`chat/${incomingInvite.id}?after=${conversation[0].id}`),[]);
  await owner('message',{id:incomingInvite.id,body:'Ikkinchi xabar',key:'chat-test-unique-2'});
  const incremental=await investor(`chat/${incomingInvite.id}?after=${conversation[0].id}`);
  assert.equal(incremental.length,1);
  assert.equal(incremental[0].body,'Ikkinchi xabar');

  await investor('chat-read',{id:incomingInvite.id,last:incremental[0].id});
  assert.equal((await investor('chats'))[0].unread,0);
  await owner('archive',{pid:1});
  await investor('chat/'+incomingInvite.id,undefined,403);

  // Investor directory regions & visibility & whitespace validation
  await investor('directory',{visible:true,sectors:['SaaS'],stage:'MVP',currency:'USD',min_amount:'   ',max_amount:50000,regions:['Namangan','Toshkent']});
  const updatedDir=await guest('investors');
  assert.equal(updatedDir[0].min_amount,null);
  assert.deepEqual(updatedDir[0].regions,['Namangan','Toshkent']);
  await investor('directory',{visible:false});
  assert.deepEqual(await guest('investors'),[]);

  // Invalid save id=0 and invalid demo URL checks
  await owner('save',{id:0,title:'Xato ID'},404);
  await owner('save',{title:'Demo Xato',demo:'http://example.uz'},400);
  await owner('save',{title:'Demo Auth',demo:'https://u:p@example.uz'},400);

  await investor('upload',{},403);
  await owner('upload',{data:Buffer.from('%PDF-1.4').toString('base64')},400);
  await owner('profile',{bio:'a'.repeat(65536)},413);
  const pdf=Buffer.from('%PDF-1.4\n%%EOF\n');
  const {asset}=await owner('upload',{data:pdf.toString('base64')});
  const data={title:'Sinov loyihasi',summary:'Yangi loyiha uchun batafsil qisqa tavsif.',category:'SaaS',stage:'MVP',city:'Namangan',
    problem:'Bu loyiha amaliy muammoni sinov asosida ko‘rsatadi.',solution:'Jamoa yagona panel orqali muammoni hal qiladi.',team:'Dilshod — asoschi',
    business_model:'B2B oylik obuna modeli asosida daromad.',
    funding:true,amount:'1234',currency:'USD',asset,step:3};
  const {id}=await owner('save',data);
  assert.equal((await owner('cabinet')).mine.find(p=>p.id===id).step,3);
  assert.equal((await owner('cabinet')).mine.find(p=>p.id===id).business_model,data.business_model);
  await owner('save',{...data,id,submit:true});
  assert.ok(!(await guest('bootstrap')).projects.some(p=>p.id===id));
  await investor('moderate',{pid:id,action:'approve'},403);
  await admin('moderate',{pid:id,action:'approve'});
  assert.equal((await guest('bootstrap')).projects.find(p=>p.id===id).asset,true);

  // Admin real database analytics verification
  const adminCab=await admin('cabinet');
  assert.ok(adminCab.analytics);
  assert.equal(adminCab.analytics.projects.visible,(await guest("bootstrap")).projects.length);
  assert.equal(adminCab.analytics.users.founders,1);
  assert.equal(adminCab.analytics.users.investors,2);
  assert.ok(adminCab.analytics.projects.published>=1);
  assert.equal(adminCab.analytics.moderation.actions.approve,1);
  assert.ok(adminCab.analytics.categories.some(c=>c.name==='SaaS'));
  assert.ok(adminCab.analytics.regions.some(r=>r.name==='Namangan'));

  await investor('favorite',{pid:id,enabled:true});
  assert.ok((await investor('cabinet')).favorites.includes(id));
  await investor('pdf/'+id,undefined,403);
  await Promise.all([1,2].map(()=>investor('request',{pid:id,message:'Loyihangiz haqida batafsil suhbatlashishni xohlayman.'})));
  const incoming=(await owner('cabinet')).requests;
  assert.equal(incoming.filter(r=>r.pid===id).length,1);
  assert.equal(incoming[0].contact,undefined);
  assert.ok((await owner('notices')).some(n=>!n.seen));
  await investor('decide',{id:incoming[0].id,action:'accepted'},403);
  await owner('decide',{id:incoming[0].id,action:'accepted'});
  assert.equal((await investor('cabinet')).requests[0].contact,'@dilshod_demo');
  assert.deepEqual(await investor('pdf/'+id),pdf);
  await owner('archive',{pid:id});
  await investor('pdf/'+id,undefined,404);
  assert.equal((await investor('cabinet')).requests[0].contact,undefined);
  assert.equal((await investor('cabinet')).requests.find(r=>r.pid===id).title,'Nomsiz loyiha');
  await admin('report-close',{id:99999,reason:'Mavjud emas'},404);
  await investor('user-state',{id:1,active:false,reason:'Test'},403);
  await admin('user-state',{id:1,active:false,reason:'Tekshiruv uchun'});
  await owner('cabinet',undefined,401);
  await admin('user-state',{id:1,active:true,reason:'Tiklash'});
  assert.equal((await fetch(base+'/assets/bad..name.js')).status,404);
  assert.equal((await fetch(base+'/assets/..%2Fserver.js')).status,404);
  const page=await fetch(base+'/startaplar');
  if(page.status===503)assert.match(await page.text(),/npm run build/);
  else {
    assert.equal(page.status,200);
    const html=await page.text();
    assert.match(html,/StartupHub UZ/);
    const assetPath=html.match(/src="(\/assets\/[^"]+)"/)[1];
    const response=await fetch(base+assetPath);
    assert.equal(response.status,200);
    assert.match(response.headers.get('cache-control'),/immutable/);
    assert.equal((await fetch(base+'/assets/missing.js')).status,404);
  }
});

test('Render demo, eski admin, cookie, Origin va sessiyani bekor qilish',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'render-test-'));
  const file=join(dir,'render.db');
  const {DatabaseSync}=await import('node:sqlite');
  const {scryptSync}=await import('node:crypto');
  const {readFileSync}=await import('node:fs');
  const db=new DatabaseSync(file);
  db.exec(readFileSync('schema.sql','utf8'));
  const legacy='StartupHub123!';
  const hash='ab:'+scryptSync(legacy,Buffer.from('ab','hex'),64).toString('hex');
  db.prepare("INSERT INTO users(email,pw,role) VALUES(?,?,'admin')").run('legacy@example.test',hash);
  const password=randomUUID();
  const child=spawn(process.execPath,['server.js','--demo'],{
    env:{RENDER:'true',RENDER_EXTERNAL_URL:'https://demo-test.onrender.com',STARTUPHUB_PUBLIC_ORIGIN:'https://startupuz-teal.vercel.app',PORT:'0',STARTUPHUB_DB:file,STARTUPHUB_DEMO_PASSWORD:password},
    stdio:['ignore','pipe','inherit']
  });
  const exited=once(child,'exit');
  t.after(async()=>{
    child.kill();
    await exited;
    db.close();
    await rm(dir,{recursive:true,force:true});
  });
  const [line]=await Promise.race([once(child.stdout,'data'),exited.then(()=>{throw Error('Render startup failed')})]);
  const url=new URL(line.toString().trim().split(' → ')[1]);
  assert.equal(url.hostname,'0.0.0.0');
  url.hostname='127.0.0.1';
  const post=(path,body,headers={})=>fetch(url.origin+'/api/'+path,{
    method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)
  });
  assert.equal((await post('login',{email:'legacy@example.test',password:legacy})).status,401);
  const login={email:'asoschi@demo.uz',password};
  assert.equal((await post('login',login,{origin:'https://example.test'})).status,403);
  assert.equal((await post('login',login,{origin:'https://'+url.host})).status,403);
  for(const route of ['/api','/api/health','/api/bootstrap','/api/missing']){
    const response=await fetch(url.origin+route);
    assert.match(response.headers.get('content-type'),/^application\/json/);
    const json=await response.json();
    if(route==='/api/bootstrap')assert.equal(json.temporaryDemo,true);
    if(route==='/api/health')assert.equal(json.status,'healthy');
    if(route==='/api'||route.endsWith('missing'))assert.ok(response.status>=400);
  }
  const result=await post('login',login,{origin:'https://startupuz-teal.vercel.app'});
  assert.equal(result.status,200);
  const header=result.headers.get('set-cookie');
  for(const flag of ['Secure','HttpOnly','SameSite=Strict'])assert.ok(header.includes(flag));
  const cookie=header.split(';')[0];
  assert.notEqual(db.prepare('SELECT token FROM sessions').get().token,cookie.split('=')[1]);
  const stored=db.prepare('SELECT token FROM sessions').get().token;
  db.prepare('UPDATE sessions SET expires=0 WHERE token=?').run(stored);
  assert.equal((await fetch(url.origin+'/api/cabinet',{headers:{cookie}})).status,401);
  db.prepare('UPDATE sessions SET expires=? WHERE token=?').run(Math.floor(Date.now()/1000)+60,stored);
  assert.equal((await post('logout',{},{cookie})).status,200);
  assert.equal((await fetch(url.origin+'/api/cabinet',{headers:{cookie}})).status,401);
  assert.equal((await post('register',{},{origin:'https://other.onrender.com'})).status,403);
  const registration={email:'demo@example.org',password:randomUUID(),name:'Demo',role:'founder',city:'Toshkent'};
  assert.equal((await post('register',registration)).status,400);
  assert.equal((await post('register',{...registration,email:'demo@example.test'},{origin:'https://demo-test.onrender.com'})).status,200);
  for(let i=0;i<8;i++)assert.equal((await post('login',{})).status,400);
  assert.equal((await post('login',{})).status,429);
  assert.equal((await fetch(url.origin+'/api/health')).status,200);
});
