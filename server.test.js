import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createInterface} from 'node:readline';

test('Loyiha, moderatsiya, bog‘lanish va PDF ruxsatlari', {timeout:15000}, async t=>{
  const dir=await mkdtemp(join(tmpdir(),'startuphub-'));
  const processUnderTest=spawn(process.execPath,['server.js','--demo','--port','0'],{
    cwd:new URL('.',import.meta.url),
    env:{...process.env,STARTUPHUB_DB:join(dir,'test.db'),STARTUPHUB_SECURE_COOKIE:'0'},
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
  for(const [call,name] of [[owner,'asoschi'],[investor,'investor'],[admin,'admin']]) await call('login',{email:name+'@demo.uz',password:'StartupHub123!'});
  await guest('register',{email:'test@example.uz',password:'Sinov12345!',name:'Sinovchi',role:'investor'});
  assert.equal((await guest('bootstrap')).user.role,'investor');
  await guest('logout',{});
  assert.equal((await guest('bootstrap')).user,null);

  const ideas=(await owner('cabinet')).mine.filter(p=>p.state==='draft');
  assert.deepEqual(ideas.map(p=>p.title).sort(),['Mahalla Ustasi','SuvNavbat']);
  assert.ok(!(await guest('bootstrap')).projects.some(p=>ideas.some(d=>d.id===p.id)));

  const directory=await guest('investors');
  assert.equal(directory.length,1);
  assert.equal(directory[0].contact,undefined);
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
  await investor('chat-read',{id:incomingInvite.id,last:conversation[0].id});
  assert.equal((await investor('chats'))[0].unread,0);
  await owner('archive',{pid:1});
  await investor('chat/'+incomingInvite.id,undefined,403);
  await investor('directory',{visible:false});
  assert.deepEqual(await guest('investors'),[]);

  const pdf=Buffer.from('%PDF-1.4\n%%EOF\n');
  const {asset}=await owner('upload',{data:pdf.toString('base64')});
  const data={title:'Sinov loyihasi',summary:'Yangi loyiha uchun batafsil qisqa tavsif.',category:'SaaS',stage:'MVP',city:'Namangan',
    problem:'Bu loyiha amaliy muammoni sinov asosida ko‘rsatadi.',solution:'Jamoa yagona panel orqali muammoni hal qiladi.',team:'Dilshod — asoschi',
    funding:true,amount:'1234',currency:'USD',asset,step:3};
  const {id}=await owner('save',data);
  assert.equal((await owner('cabinet')).mine.find(p=>p.id===id).step,3);
  await owner('save',{...data,id,submit:true});
  assert.ok(!(await guest('bootstrap')).projects.some(p=>p.id===id));
  await investor('moderate',{pid:id,action:'approve'},403);
  await admin('moderate',{pid:id,action:'approve'});
  assert.equal((await guest('bootstrap')).projects.find(p=>p.id===id).asset,true);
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
  const page=await fetch(base+'/startaplar');
  if(page.status===503)assert.match(await page.text(),/npm run build/);
  else {
    assert.equal(page.status,200);
    const html=await page.text();
    assert.match(html,/StartupHub UZ/);
    const asset=html.match(/src="(\/assets\/[^"]+)"/)[1];
    const response=await fetch(base+asset);
    assert.equal(response.status,200);
    assert.match(response.headers.get('cache-control'),/immutable/);
    assert.equal((await fetch(base+'/assets/missing.js')).status,404);
  }
});
