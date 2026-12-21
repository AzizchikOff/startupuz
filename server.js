import {isIP} from 'node:net';
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes, scrypt, createHash, scryptSync, timingSafeEqual} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {parseArgs,promisify} from 'node:util';

const {values} = parseArgs({options:{demo:{type:'boolean'},port:{type:'string'}}});
const dbPath = process.env.STARTUPHUB_DB || new URL('./startuphub.db', import.meta.url);
const db = new DatabaseSync(dbPath);
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON');
const get = (sql,...args) => db.prepare(sql).get(...args);
const all = (sql,...args) => db.prepare(sql).all(...args);
const run = (sql,...args) => db.prepare(sql).run(...args);
const now = () => Math.floor(Date.now()/1000);

function ensureColumn(table, column, definition) {
  const cols = all(`PRAGMA table_info(${table})`);
  if (!cols.some(c => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}
ensureColumn('users', 'city', "TEXT DEFAULT ''");
ensureColumn('investor_directory', 'regions', "TEXT NOT NULL DEFAULT '[]'");

const categories = ['AgroTech','EdTech','FinTech','HealthTech','AI','E-commerce','SaaS','Boshqa'];
const stages = ['G‘oya','Prototip','MVP','Ilk mijozlar','O‘sish'];
const regions = [
  'Toshkent','Toshkent viloyati','Samarqand','Namangan','Farg‘ona','Andijon',
  'Buxoro','Navoiy','Qashqadaryo','Surxondaryo','Jizzax','Sirdaryo',
  'Xorazm','Qoraqalpog‘iston','O‘zbekistondan tashqarida',
];
const fields = {
  title:80,summary:160,category:40,stage:40,city:80,
  problem:2000,solution:2000,team:1000,market:2000,
  business_model:2000,plan:2000,demo:500,asset:80,
};
const random = () => randomBytes(32).toString('hex');
function safeJson(raw, fallback={}) {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}
function password(value,salt=randomBytes(16).toString('hex')) {
  return salt+':'+scryptSync(value,Buffer.from(salt,'hex'),64).toString('hex');
}
function transaction(action) {
  db.exec('BEGIN IMMEDIATE');
  try { const result=action(); db.exec('COMMIT'); return result; }
  catch(error) { db.exec('ROLLBACK'); throw error; }
}
function check(condition,message='Bu amalga ruxsat yo‘q.',status=403) {
  if(!condition) throw Object.assign(new Error(message),{status});
}
function str(value,max,min=0,label='Maydon') {
  const input=typeof value==='string'?value.trim():'';
  check((value==null||typeof value==='string')&&input.length>=min&&input.length<=max,`${label} qiymatini tekshiring.`,400);
  return input;
}
function id(value) {
  const n=Number(value);
  check(Number.isSafeInteger(n)&&n>0,'Yozuv topilmadi.',404);
  return n;
}
function notify(uid,text) {run('INSERT INTO notices(uid,text) VALUES(?,?)',uid,text);}
function audit(uid,action,target,reason) {
  run('INSERT INTO audit(uid,action,target,reason,created) VALUES(?,?,?,?,?)',uid,action,target,reason,now());
}
function project(pid) {
  const row=get('SELECT p.*,u.active FROM projects p JOIN users u ON u.id=p.owner WHERE p.id=?',pid);
  check(row,'Loyiha topilmadi.',404);
  return row;
}
const isPublic = row => row.live && row.active && !['archived','hidden'].includes(row.state);
function projectView(row,draft=false) {
  const data=safeJson(draft?row.draft:row.live,{});
  if(!draft && data.asset) data.asset=true;
  return {...data,id:row.id,owner:row.owner,created:row.created,state:row.state,...(draft?{reason:row.reason}:{})};
}
function unpublish(row,state,reason='') {
  run('UPDATE projects SET state=?,live=NULL,reason=? WHERE id=?',state,reason,row.id);
  run("UPDATE requests SET state='expired',decided=? WHERE pid=? AND state='pending'",now(),row.id);
}
const localDemoPassword='StartupHub123!';
const production=process.env.NODE_ENV==='production'||process.env.RENDER==='true';
const demoPassword=process.env.STARTUPHUB_DEMO_PASSWORD;
if(values.demo && production && (!demoPassword || demoPassword.length<12 || demoPassword===localDemoPassword)) {
  throw new Error('Render demo uchun alohida STARTUPHUB_DEMO_PASSWORD kerak.');
}
if(values.demo) transaction(()=>{
  const alreadySeeded=!!get("SELECT 1 FROM users WHERE email='asoschi@demo.uz'");
  if(get("SELECT 1 FROM app_meta WHERE key='demo_v3'"))return;
  const demoPw=demoPassword||localDemoPassword;
  const accounts=[
    ['asoschi@demo.uz','Dilshod Karimov','founder','@dilshod_demo','Toshkent'],
    ['investor@demo.uz','Madina Aliyeva','investor','@madina_demo','Toshkent'],
  ];
  if(!alreadySeeded) {
    for(const [email,name,role,contact,city] of accounts) run('INSERT INTO users(email,pw,name,role,contact,city) VALUES(?,?,?,?,?,?)',email,password(demoPw),name,role,contact,city);
  }
  const founder=get("SELECT id FROM users WHERE email=? AND role='founder'",accounts[0][0]);
  if(!founder)return;
  if(!alreadySeeded) {
    for(const item of JSON.parse(readFileSync(new URL('./demo.json',import.meta.url),'utf8'))) {
      const raw=JSON.stringify(item);
      run("INSERT INTO projects(owner,draft,live,state,created) VALUES(?,?,?,'published',?)",founder.id,raw,raw,now());
    }
  }
  for(const draft of JSON.parse(readFileSync(new URL('./drafts.json',import.meta.url),'utf8'))) {
    run("INSERT INTO projects(owner,draft,state,created) VALUES(?,?,'draft',?)",founder.id,JSON.stringify(draft),now());
  }
  const investor=get('SELECT id FROM users WHERE email=?',accounts[1][0]);
  if(!alreadySeeded) run('INSERT INTO investor_directory(uid,sectors,stage,currency,min_amount,max_amount,regions) VALUES(?,?,?,?,?,?,?)',investor.id,JSON.stringify(['AgroTech','EdTech','SaaS']),'','USD',10000,75000,JSON.stringify(['Toshkent','Namangan','Samarqand']));
  run("INSERT INTO app_meta VALUES('demo_v3')");
});

if(process.env.STARTUPHUB_ADMIN_EMAIL && process.env.STARTUPHUB_ADMIN_PASSWORD) transaction(()=>{
  const adminEmail=process.env.STARTUPHUB_ADMIN_EMAIL.trim().toLowerCase();
  const adminPw=process.env.STARTUPHUB_ADMIN_PASSWORD;
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail) && adminPw!==localDemoPassword && adminPw!==demoPassword && adminPw.length>=12 && adminPw.length<=128) {
    const existing=get('SELECT role FROM users WHERE email=?',adminEmail);
    if(existing && existing.role!=='admin')throw new Error('Admin email band. Alohida manzil tanlang.');
    if(!existing) {
      run("INSERT INTO users(email,pw,name,role,contact,city) VALUES(?,?,'Platforma moderatori','admin','','Toshkent')",adminEmail,password(adminPw));
    }
  } else throw new Error('Admin email yoki maxfiy parol sozlamasi noto‘g‘ri.');
});

// Old demo databases can still contain the original administrator and sessions.
const blockedAdmins=new Set();
for(const row of all("SELECT id,pw FROM users WHERE role='admin'")){
  if(row.pw && password(localDemoPassword,row.pw.split(':')[0])===row.pw) blockedAdmins.add(row.id);
}
const digest=token=>createHash('sha256').update(token).digest('hex');
const derive=promisify(scrypt);
const ok={ok:true};
function account(token) {
  if(!token)return undefined;
  const user=get('SELECT u.* FROM users u JOIN sessions s ON s.uid=u.id WHERE s.token=? AND s.expires>? AND u.active=1',digest(token),now());
  if(user && !blockedAdmins.has(user.id))return user;
}
function sessionCookie(token,age) {
  return `sh_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${production||process.env.STARTUPHUB_SECURE_COOKIE==='1'?'; Secure':''}`;
}
// Keep memory bounded on the single free instance.
let uploadsInFlight=0;
let hashesInFlight=0;
const attempts=new Map();
function clientIp(req) {
  if(process.env.STARTUPHUB_TRUST_PROXY==='1'||process.env.RENDER==='true') {
    const fwd=req.headers['x-forwarded-for'];
    const last=typeof fwd==='string' ? fwd.split(',').at(-1).trim() : '';
    if(isIP(last))return last;
  }
  return req.socket.remoteAddress||'unknown';
}
function limit(key,max) {
  const time=now();
  // Entries are inserted in expiration order and have fixed one-minute windows.
  for(const [k,v] of attempts) {
    if(v.until>time)break;
    attempts.delete(k);
  }
  const item=attempts.get(key);
  check(item ? item.count<max : attempts.size<5000,'Juda ko‘p urinish. Bir daqiqadan keyin urinib ko‘ring.',429);
  if(item)item.count++;
  else attempts.set(key,{count:1,until:time+60});
}
async function authenticate(path,b,token,ip,res) {
  limit('auth:'+ip,12);
  const email=str(b.email,180,3,'Email').toLowerCase();
  const pw=b.password;
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&typeof pw==='string'&&pw.length>=8&&pw.length<=128,'Email va parolni tekshiring.',400);
  const registering=path==='register';
  if(registering && values.demo && production)check(email.endsWith('@example.test'),'Demo uchun @example.test manzilidan foydalaning.',400);
  if(registering)check(['founder','investor'].includes(b.role),'Rolni tanlang.',400);
  const current=registering?null:get('SELECT pw FROM users WHERE email=? AND active=1',email);
  const salt=current?.pw?.split(':')[0]||randomBytes(16).toString('hex');
  // Keep asynchronous work outside SQLite write transactions.
  check(hashesInFlight<4,'Server band. Qayta urinib ko‘ring.',429);
  hashesInFlight++;
  let hash;
  try {
    hash=salt+':'+(await derive(pw,Buffer.from(salt,'hex'),64)).toString('hex');
  } finally { hashesInFlight--; }
  const next=random();
  transaction(()=>{
    if(registering){
      check(!get('SELECT 1 FROM users WHERE email=?',email),'Bu email ro‘yxatdan o‘tgan.',409);
      run('INSERT INTO users(email,pw,name,role,city) VALUES(?,?,?,?,?)',email,hash,str(b.name,100,2,'Ism'),b.role,str(b.city,80));
    }
    const user=get('SELECT id,pw FROM users WHERE email=? AND active=1',email);
    const stored=Buffer.from(user?.pw||'');
    check(user && !blockedAdmins.has(user.id) && stored.length===Buffer.byteLength(hash) &&
      timingSafeEqual(stored,Buffer.from(hash)),'Email yoki parol xato.',401);
    run('DELETE FROM sessions WHERE token=? OR expires<=?',digest(token),now());
    run('INSERT INTO sessions VALUES(?,?,?)',digest(next),user.id,now()+604800);
  });
  res.setHeader('Set-Cookie',sessionCookie(next,604800));
  return ok;
}
function adminAnalytics() {
  const users=get(`SELECT count(*) total, count(*) FILTER(WHERE active=1) active,
    count(*) FILTER(WHERE role='founder') founders,
    count(*) FILTER(WHERE role='founder' AND active=1) activeFounders,
    count(*) FILTER(WHERE role='investor') investors,
    count(*) FILTER(WHERE role='investor' AND active=1) activeInvestors,
    count(*) FILTER(WHERE role='admin') admins FROM users`);
  const projectRows = all(`SELECT p.state, coalesce(p.live,p.draft) AS payload,
    (p.live IS NOT NULL AND p.state NOT IN ('archived','hidden') AND u.active=1) visible
    FROM projects p LEFT JOIN users u ON u.id=p.owner`);
  const categoryMap = new Map();
  const regionMap = new Map();
  let fundingSeeking = 0;
  const states = {draft:0,review:0,changes:0,published:0,archived:0,hidden:0};
  for (const row of projectRows) {
    if (row.state in states) states[row.state]++;
    const parsed = safeJson(row.payload, {});
    const isPub = !!row.visible;
    if (isPub && parsed.funding) fundingSeeking++;
    const cat = typeof parsed.category === 'string' && parsed.category ? parsed.category : 'Boshqa';
    const cEntry = categoryMap.get(cat) || {name:cat,total:0,published:0};
    cEntry.total++;
    if (isPub) cEntry.published++;
    categoryMap.set(cat, cEntry);
    const city = typeof parsed.city === 'string' && parsed.city.trim() ? parsed.city.trim() : 'Ko‘rsatilmagan';
    const rEntry = regionMap.get(city) || {name:city,total:0,published:0};
    rEntry.total++;
    if (isPub) rEntry.published++;
    regionMap.set(city, rEntry);
  }
  const reqRows = all(`SELECT r.state, r.created, EXISTS(SELECT 1 FROM founder_invitations fi WHERE fi.request_id=r.id) AS invitation FROM requests r`);
  const cutoff = now() - 2592000;
  const requests = {total:reqRows.length,pending:0,accepted:0,declined:0,cancelled:0,expired:0,invitations:0,investorRequests:0};
  for (const r of reqRows) {
    const eff = r.state==='pending'&&r.created<=cutoff?'expired':r.state;
    if (eff in requests) requests[eff]++;
    if (r.invitation) requests.invitations++; else requests.investorRequests++;
  }
  const openReports = get('SELECT count(*) AS c FROM reports WHERE closed=0').c;
  const closedReports = get('SELECT count(*) AS c FROM reports WHERE closed=1').c;
  const auditRows = all('SELECT action, count(*) AS c FROM audit GROUP BY action');
  const actions = Object.fromEntries(auditRows.map(a=>[a.action,a.c]));
  const totalAudit = auditRows.reduce((s,a)=>s+a.c,0);
  const totalFavorites = get('SELECT count(*) AS c FROM favorites').c;
  const directoryInvestors = get("SELECT count(*) AS c FROM investor_directory d JOIN users u ON u.id=d.uid WHERE u.active=1 AND u.role='investor'").c;
  return {
    users,
    projects: {total:projectRows.length, ...states, visible:projectRows.filter(p=>p.visible).length, fundingSeeking},
    categories: [...categoryMap.values()].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name)),
    regions: [...regionMap.values()].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name)),
    requests,
    moderation: {openReports, closedReports, totalAudit, actions},
    engagement: {totalFavorites, directoryInvestors},
  };
}
function cabinet(u) {
  const result={
    notices:all('SELECT * FROM notices WHERE uid=? ORDER BY id DESC LIMIT 100',u.id),
    favorites:all('SELECT pid FROM favorites WHERE uid=?',u.id).map(x=>x.pid),
    mine:all('SELECT * FROM projects WHERE owner=? ORDER BY id DESC',u.id).map(x=>projectView(x,true)),
    requests:all(`SELECT r.*, p.live,CASE WHEN r.founder=? THEN p.draft END AS draft,p.state AS project_state,i.name AS investor_name,
        i.bio AS investor_bio,i.active AS investor_active,f.active AS founder_active,f.name AS founder_name,EXISTS(SELECT 1 FROM founder_invitations fi WHERE fi.request_id=r.id) AS invitation
        FROM requests r JOIN projects p ON p.id=r.pid JOIN users i ON i.id=r.investor
        JOIN users f ON f.id=r.founder WHERE r.investor=? OR r.founder=? ORDER BY r.id DESC`,u.id,u.id,u.id).map(r=>{
      const allowed=r.state==='accepted'&&r.live&&r.investor_active&&r.founder_active&&!['hidden','archived'].includes(r.project_state);
      const parsed=safeJson(r.live||r.draft,{});
      return {id:r.id,pid:r.pid,message:r.message,reason:r.reason,created:r.created,investor:r.investor,
        investor_name:r.investor_name,founder_name:r.founder_name,invitation:!!r.invitation,investor_bio:r.investor_bio,title:parsed.title||'Nomsiz loyiha',
        state:r.state==='pending'&&r.created<=now()-2592000?'expired':r.state,
        ...(allowed?{contact:r.investor===u.id?r.founder_contact:r.investor_contact}:{})};
    }),
  };
  if(u.role==='admin') Object.assign(result,{
    queue:all('SELECT * FROM projects ORDER BY id DESC').map(x=>projectView(x,true)),
    reports:all('SELECT * FROM reports WHERE closed=0 ORDER BY id DESC'),
    users:all('SELECT id,name,role,active,city FROM users ORDER BY id'),
    audit:all('SELECT * FROM audit ORDER BY id DESC LIMIT 50'),
    analytics:adminAnalytics(),
  });
  return result;
}
function save(b,u) {
  check(u.role==='founder');
  const data=Object.fromEntries(Object.entries(fields).map(([key,max])=>[key,str(b[key],max)]));
  data.currency=b.currency??'USD';
  data.funding=b.funding===true;
  data.public_pdf=b.public_pdf===true;
  data.step=Number.isInteger(b.step)&&b.step>=0&&b.step<=4?b.step:0;
  data.amount=data.funding&&b.amount!=null&&String(b.amount).trim()!==''?Number(b.amount):null;
  check(['USD','UZS'].includes(data.currency)&& (data.amount===null||Number.isSafeInteger(data.amount)&&data.amount>0&&data.amount<=999999999999),'Summa va valyutani tekshiring.',400);
  if(data.demo) {
    let url;
    try{url=new URL(data.demo);}catch{}
    check(url?.protocol==='https:'&&Boolean(url.hostname)&&!url.username&&!url.password,'Demo uchun HTTPS havola kiriting.',400);
  }
  if(data.asset)check(get('SELECT 1 FROM assets WHERE id=? AND owner=?',data.asset,u.id),'PDF topilmadi.',400);
  if(b.submit===true) {
    for(const [key,min,label] of [['title',3,'Loyiha nomi'],['summary',20,'Qisqa tavsif'],['city',2,'Hudud'],['problem',30,'Muammo'],['solution',30,'Yechim'],['team',3,'Jamoa']]) str(data[key],fields[key],min,label);
    check(categories.includes(data.category)&&stages.includes(data.stage),'Soha va bosqichni tanlang.',400);
    check(!data.funding||data.amount,'Investitsiya summasini kiriting.',400);
  }
  const raw=JSON.stringify(data);
  if(b.id===undefined||b.id===null||b.id==='') return {id:Number(run('INSERT INTO projects(owner,draft,state,created) VALUES(?,?,?,?)',u.id,raw,b.submit===true?'review':'draft',now()).lastInsertRowid)};
  const row=project(id(b.id));
  check(row.owner===u.id&&['draft','changes','published','archived'].includes(row.state));
  let live=row.live;
  if(live&&!data.public_pdf) live=JSON.stringify({...safeJson(live,{}),public_pdf:false});
  run('UPDATE projects SET draft=?,live=?,state=? WHERE id=?',raw,live,b.submit===true?'review':row.state,row.id);
  return {id:row.id};
}
function requestContact(row,b,u) {
  check(u.role==='investor'&&isPublic(row)&&row.owner!==u.id);
  const message=str(b.message,1000,20,'Xabar');
  check(u.contact,'Profil sozlamalarida aloqa manzilini kiriting.',400);
  run("UPDATE requests SET state='expired',decided=? WHERE pid=? AND investor=? AND state='pending' AND created<=?",now(),row.id,u.id,now()-2592000);
  const recent=get('SELECT * FROM requests WHERE pid=? AND investor=? ORDER BY id DESC LIMIT 1',row.id,u.id);
  if(['pending','accepted'].includes(recent?.state))return ok;
  check(!['declined','cancelled'].includes(recent?.state)||recent.decided<=now()-604800,'Qayta yuborish uchun 7 kun kuting.',409);
  check(get('SELECT count(*) AS total FROM requests WHERE investor=? AND created>?',u.id,now()-86400).total<10,'Bugungi so‘rov limiti tugadi.',429);
  run("INSERT INTO requests(pid,investor,founder,message,state,created,investor_contact) VALUES(?,?,?,?,'pending',?,?)",row.id,u.id,row.owner,message,now(),u.contact);
  notify(row.owner,'Loyihangizga yangi bog‘lanish so‘rovi keldi.');
  return ok;
}
function decide(b,u) {
  const r=get('SELECT * FROM requests WHERE id=?',id(b.id));
  check(r);
  const invited=!!get('SELECT 1 FROM founder_invitations WHERE request_id=?',r.id);
  const sender=invited?r.founder:r.investor;
  const recipient=invited?r.investor:r.founder;
  check((u.id===recipient&&['accepted','declined'].includes(b.action))||(u.id===sender&&b.action==='cancelled'));
  check(r.state==='pending'&&r.created>now()-2592000,'So‘rov faol emas.',409);
  if(b.action==='accepted') {
    const peer=get('SELECT active FROM users WHERE id=?',sender);
    check(isPublic(project(r.pid))&&peer?.active,'So‘rovni hozir qabul qilib bo‘lmaydi.',409);
    check(u.contact,'Profil sozlamalarida aloqa manzilini kiriting.',400);
  }
  const accepted=b.action==='accepted';
  run('UPDATE requests SET state=?,decided=?,reason=?,founder_contact=?,investor_contact=? WHERE id=?',
    b.action,now(),str(b.reason,500),invited?r.founder_contact:accepted?u.contact:'',
    invited?(accepted?u.contact:''):r.investor_contact,r.id);
  notify(u.id===sender?recipient:sender,{accepted:'So‘rov qabul qilindi. Suhbat ochildi.',declined:'Bog‘lanish so‘rovi rad etildi.',cancelled:'Bog‘lanish so‘rovi bekor qilindi.'}[b.action]);
  return ok;
}
function moderate(row,b,u) {
  check(u.role==='admin');
  const reason=str(b.reason,500);
  if(b.action==='approve') {
    check(row.state==='review');
    run("UPDATE projects SET state='published',live=draft,reason='' WHERE id=?",row.id);
    notify(row.owner,'Loyihangiz katalogda e’lon qilindi.');
  } else if(b.action==='changes') {
    check(row.state==='review'&&reason,'Tuzatish sababini yozing.',400);
    run("UPDATE projects SET state='changes',reason=? WHERE id=?",reason,row.id);
    notify(row.owner,'Loyihangizga tuzatish so‘raldi.');
  } else if(b.action==='hide') {
    check(reason,'Yashirish sababini yozing.',400);
    unpublish(row,'hidden',reason);
    notify(row.owner,'Loyihangiz admin tomonidan yashirildi.');
  } else check(false,'Noma’lum amal.',400);
  audit(u.id,b.action,row.id,reason);
  return ok;
}
function directory() {
  return all(`SELECT u.id,u.name,u.bio,u.city,d.sectors,d.stage,d.currency,d.min_amount,d.max_amount,d.regions
    FROM investor_directory d JOIN users u ON u.id=d.uid WHERE u.active=1 AND u.role='investor' ORDER BY u.name`)
    .map(row=>({
      id:row.id,name:row.name,bio:row.bio,city:row.city||'',
      sectors:safeJson(row.sectors,[]),
      stage:row.stage,currency:row.currency,min_amount:row.min_amount,max_amount:row.max_amount,
      regions:safeJson(row.regions,[]),
    }));
}
function setDirectory(b,u) {
  check(u.role==='investor');
  if(b.visible!==true) { run('DELETE FROM investor_directory WHERE uid=?',u.id); return ok; }
  const sectors=Array.isArray(b.sectors)?[...new Set(b.sectors)]:[];
  const stage=b.stage||'';
  const low=b.min_amount===null||b.min_amount===undefined||String(b.min_amount).trim()===''?null:Number(b.min_amount);
  const high=b.max_amount===null||b.max_amount===undefined||String(b.max_amount).trim()===''?null:Number(b.max_amount);
  const dirRegions=Array.isArray(b.regions)?[...new Set(b.regions.map(x=>typeof x==='string'?x.trim():'').filter(Boolean))]:[];
  check(dirRegions.length<=20&&dirRegions.every(x=>x.length<=80),'Hudud tanlovini tekshiring.',400);
  check(sectors.length>0&&sectors.every(x=>categories.includes(x))&&(!stage||stages.includes(stage))&&['USD','UZS'].includes(b.currency),'Soha, bosqich va valyutani tekshiring.',400);
  check([low,high].every(x=>x===null||Number.isSafeInteger(x)&&x>=0&&x<=999999999999)&&(low===null||high===null||low<=high),'Investitsiya oralig‘ini tekshiring.',400);
  run('INSERT OR REPLACE INTO investor_directory(uid,sectors,stage,currency,min_amount,max_amount,regions) VALUES(?,?,?,?,?,?,?)',u.id,JSON.stringify(sectors),stage,b.currency,low,high,JSON.stringify(dirRegions));
  return ok;
}
function invite(b,u) {
  const row=project(id(b.pid)), investor=id(b.investor);
  check(u.role==='founder'&&u.id===row.owner&&isPublic(row));
  check(get('SELECT 1 FROM investor_directory d JOIN users u ON u.id=d.uid WHERE d.uid=? AND u.active=1',investor),'Investor hozir taklif qabul qilmayapti.',409);
  check(u.contact,'Profil sozlamalarida aloqa manzilini kiriting.',400);
  const message=str(b.message,1000,20,'Taklif matni');
  run("UPDATE requests SET state='expired',decided=? WHERE pid=? AND investor=? AND state='pending' AND created<=?",now(),row.id,investor,now()-2592000);
  const recent=get('SELECT * FROM requests WHERE pid=? AND investor=? ORDER BY id DESC LIMIT 1',row.id,investor);
  if(['pending','accepted'].includes(recent?.state))return ok;
  check(!['declined','cancelled'].includes(recent?.state)||recent.decided<=now()-604800,'Qayta yuborish uchun 7 kun kuting.',409);
  check(get('SELECT count(*) AS total FROM requests r JOIN founder_invitations f ON f.request_id=r.id WHERE r.founder=? AND r.created>?',u.id,now()-86400).total<10,'Bugungi taklif limiti tugadi.',429);
  const inserted=run("INSERT INTO requests(pid,investor,founder,message,state,created,founder_contact) VALUES(?,?,?,?,'pending',?,?)",row.id,investor,u.id,message,now(),u.contact);
  run('INSERT INTO founder_invitations VALUES(?)',inserted.lastInsertRowid);
  notify(investor,'Startap asoschisi sizga loyiha taklifini yubordi.');
  return ok;
}
function chatAccess(rid,u) {
  const r=get('SELECT * FROM requests WHERE id=?',rid);
  check(r?.state==='accepted'&&(r.founder===u.id||r.investor===u.id),'Suhbatga kirish yopiq.');
  const peer=r.founder===u.id?r.investor:r.founder;
  check(isPublic(project(r.pid))&&get('SELECT active FROM users WHERE id=?',peer)?.active,'Suhbatga kirish yopiq.');
  return r;
}
function chatList(u) {
  return all(`SELECT r.id,r.founder,p.live,i.name AS investor_name,f.name AS founder_name,
      (SELECT count(*) FROM chat_messages m WHERE m.request_id=r.id AND m.sender<>?
      AND m.id>COALESCE(cr.last_id,0)) AS unread
    FROM requests r JOIN projects p ON p.id=r.pid
    JOIN users i ON i.id=r.investor JOIN users f ON f.id=r.founder
    LEFT JOIN chat_read cr ON cr.request_id=r.id AND cr.uid=?
    WHERE (r.investor=? OR r.founder=?) AND r.state='accepted'
      AND i.active=1 AND f.active=1 AND p.live IS NOT NULL
      AND p.state NOT IN ('archived','hidden') ORDER BY r.id DESC`,u.id,u.id,u.id,u.id)
    .map(r=>({id:r.id,title:safeJson(r.live,{}).title||'Nomsiz loyiha',
      peer:r.founder===u.id?r.investor_name:r.founder_name,unread:r.unread}));
}
function chatSend(b,u) {
  const rid=id(b.id);
  chatAccess(rid,u);
  const body=str(b.body,2000,1,'Xabar');
  const key=str(b.key,80,8,'Xabar identifikatori');
  run('INSERT INTO chat_messages(request_id,sender,body,created,client_key) VALUES(?,?,?,?,?) ON CONFLICT(request_id,sender,client_key) DO NOTHING',rid,u.id,body,now(),key);
  return ok;
}
function chatRead(b,u) {
  const rid=id(b.id);
  chatAccess(rid,u);
  const last=id(b.last);
  check(get('SELECT 1 FROM chat_messages WHERE id=? AND request_id=?',last,rid),'Xabar topilmadi.',404);
  run('INSERT INTO chat_read VALUES(?,?,?) ON CONFLICT(request_id,uid) DO UPDATE SET last_id=max(last_id,excluded.last_id)',rid,u.id,last);
  return ok;
}
function mutations(path,b,u,token,res) {
  switch(path) {
    case 'logout':
      run('DELETE FROM sessions WHERE token=?',digest(token));
      res.setHeader('Set-Cookie',sessionCookie('',0));
      break;
    case 'profile':
      run('UPDATE users SET name=?,contact=?,bio=?,city=? WHERE id=?',str(b.name,100,2,'Ism'),str(b.contact,180),str(b.bio,1000),str(b.city,80),u.id);
      break;
    case 'directory': return setDirectory(b,u);
    case 'invite': return invite(b,u);
    case 'message': return chatSend(b,u);
    case 'chat-read': return chatRead(b,u);
    case 'seen': run('UPDATE notices SET seen=1 WHERE uid=?',u.id); break;
    case 'upload': {
      check(u.role==='founder');
      const raw=Buffer.from(str(b.data,28*1024*1024,8,'PDF'),'base64');
      check(raw.length<=20*1024*1024 && /^%PDF-[12]\.\d/.test(raw.subarray(0,8).toString('latin1')) &&
        /%%EOF\s*$/.test(raw.subarray(-1024).toString('latin1')),'20 MB gacha to‘liq PDF yuklang.',400);
      const used=get('SELECT coalesce(sum(length(data)),0) bytes FROM assets WHERE owner=?',u.id);
      check(used.bytes+raw.length<=60*1024*1024,'PDF uchun 60 MB hisob limiti tugadi.',413);
      if(production && values.demo){
        const total=get('SELECT coalesce(sum(length(data)),0) bytes FROM assets');
        check(total.bytes+raw.length<=200*1024*1024,'Demo fayl limiti tugadi.',413);
      }
      const asset=random();
      run('INSERT INTO assets VALUES(?,?,?)',asset,u.id,raw);
      return {asset};
    }
    case 'save': return save(b,u);
    case 'decide': return decide(b,u);
    case 'archive': {
      const row=project(id(b.pid));
      check(u.role==='founder'&&row.owner===u.id&&row.state!=='hidden');
      unpublish(row,'archived');
      break;
    }
    case 'favorite':
      check(u.role==='investor');
      if(b.enabled===true) {
        check(isPublic(project(id(b.pid))));
        run('INSERT OR IGNORE INTO favorites VALUES(?,?)',u.id,id(b.pid));
      } else run('DELETE FROM favorites WHERE uid=? AND pid=?',u.id,id(b.pid));
      break;
    case 'request': return requestContact(project(id(b.pid)),b,u);
    case 'moderate': return moderate(project(id(b.pid)),b,u);
    case 'report': {
      const pid=id(b.pid);
      check(isPublic(project(pid)));
      const reason=str(b.reason,500,5,'Shikoyat sababi');
      if(!get('SELECT 1 FROM reports WHERE uid=? AND pid=? AND closed=0',u.id,pid)) run('INSERT INTO reports(uid,pid,reason) VALUES(?,?,?)',u.id,pid,reason);
      break;
    }
    case 'report-close':
    case 'user-state': {
      check(u.role==='admin');
      const target=id(b.id), reason=str(b.reason,500,2,'Sabab');
      if(path==='report-close') {
        check(get('SELECT 1 FROM reports WHERE id=? AND closed=0',target),'Shikoyat topilmadi.',404);
        run('UPDATE reports SET closed=1 WHERE id=?',target);
      }
      else {
        const other=get('SELECT role FROM users WHERE id=?',target);
        check(other&&other.role!=='admin'&&typeof b.active==='boolean');
        run('UPDATE users SET active=? WHERE id=?',Number(b.active),target);
        if(!b.active)run('DELETE FROM sessions WHERE uid=?',target);
      }
      audit(u.id,path,target,reason);
      break;
    }
    default: check(false,'Sahifa topilmadi.',404);
  }
  return ok;
}

function send(res,data,status=200,type='application/json; charset=utf-8') {
  const body=Buffer.isBuffer(data)?data:Buffer.from(JSON.stringify(data));
  res.writeHead(status,{'Content-Type':type,'Content-Length':body.length});
  res.end(body);
}
async function readJson(req,limit) {
  const ctype=(req.headers['content-type']||'').split(';')[0].trim().toLowerCase();
  check(ctype==='application/json','JSON so‘rovi talab qilinadi.',415);
  const rawLen=req.headers['content-length'];
  if(rawLen!==undefined) {
    const len=Number(rawLen);
    check(Number.isFinite(len)&&len>=0&&len<=limit,'So‘rov hajmi katta yoki noto‘g‘ri.',413);
  }
  const chunks=[];
  let size=0;
  for await(const chunk of req.iterator({destroyOnReturn:false})) {
    size+=chunk.length;
    check(size<=limit,'So‘rov hajmi katta.',413);
    chunks.push(chunk);
  }
  check(size<=limit,'So‘rov hajmi katta.',413);
  const text=Buffer.concat(chunks).toString('utf8').trim();
  check(text.length>0,'JSON ma’lumoti bo‘sh.',400);
  let data;
  try{data=JSON.parse(text);}catch{}
  check(data&&typeof data==='object'&&!Array.isArray(data),'JSON ma’lumoti xato.',400);
  return data;
}
function download(key,u,res) {
  const row=project(id(key));
  const draft=u&&(u.id===row.owner||u.role==='admin');
  if(!draft)check(isPublic(row),'Hujjat mavjud emas.',404);
  const data=safeJson(draft?row.draft:row.live,{});
  const accepted=u&&get("SELECT 1 FROM requests WHERE pid=? AND investor=? AND state='accepted'",row.id,u.id);
  check(draft||data.public_pdf||accepted,'PDFga kirish yopiq.');
  const asset=get('SELECT data FROM assets WHERE id=? AND owner=?',data.asset||'',row.owner);
  check(asset,'PDF topilmadi.',404);
  res.setHeader('Content-Disposition','attachment; filename="pitch-deck.pdf"');
  send(res,Buffer.from(asset.data),200,'application/pdf');
}
const dist = new URL('./dist/',import.meta.url);
const indexFile = new URL('index.html',dist);
const assetTypes = {
  js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',
  svg:'image/svg+xml',woff2:'font/woff2',webp:'image/webp',png:'image/png',
  jpg:'image/jpeg',jpeg:'image/jpeg',ico:'image/x-icon',json:'application/json; charset=utf-8',txt:'text/plain; charset=utf-8',
};
function frontend(path,res) {
  if(path.startsWith('/assets/')){
    const name=path.slice(8);
    const ext=name.split('.').at(-1);
    const type=Object.hasOwn(assetTypes,ext)&&assetTypes[ext];
    check(/^[a-zA-Z0-9_.-]+$/.test(name)&&!name.includes('..')&&type,'Fayl topilmadi.',404);
    const asset=new URL('assets/'+name,dist);
    check(existsSync(asset),'Fayl topilmadi.',404);
    res.setHeader('Cache-Control','public, max-age=31536000, immutable');
    return send(res,readFileSync(asset),200,type);
  }
  check(existsSync(indexFile),'Frontend uchun npm run build bajaring yoki Vite manzilini oching.',503);
  return send(res,readFileSync(indexFile),200,'text/html; charset=utf-8');
}
const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','same-origin');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader('Cache-Control','no-store');
  let uploading=false;
  try{
    req.setTimeout(60000,()=>req.destroy());
    const parsedUrl=new URL(req.url,'http://localhost');
    const path=parsedUrl.pathname;
    const token=req.headers.cookie?.match(/(?:^|;\s*)sh_session=([^;]+)/)?.[1]||'';
    check(['GET','POST'].includes(req.method),'Metod qo‘llanmaydi.',405);
    if(path!=='/api' && !path.startsWith('/api/')){
      check(req.method==='GET','Sahifa topilmadi.',404);
      return frontend(path,res);
    }
    const action=path.slice(5);
    if(action!=='health')limit('api:'+clientIp(req),300);
    if(req.method==='GET' && action==='health') {
      try {
        get('SELECT 1 AS ok');
        return send(res,{ok:true,status:'healthy',service:'startuphub-uz',db:'connected',uptime:Math.floor(process.uptime()),timestamp:new Date().toISOString()});
      } catch {
        return send(res,{ok:false,status:'unhealthy',error:'Ma’lumotlar bazasi bilan aloqa yo‘q.'},503);
      }
    }
    if(req.method==='POST'){
      check(req.headers['sec-fetch-site']!=='cross-site');
      if(production && req.headers.origin) {
        const allowedOrigin=process.env.STARTUPHUB_PUBLIC_ORIGIN || 'https://'+req.headers.host;
        const renderOrigin=process.env.RENDER_EXTERNAL_URL;
        const directDemo=values.demo && process.env.RENDER==='true' &&
          /^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(renderOrigin) && req.headers.origin===renderOrigin;
        check(req.headers.origin===allowedOrigin || directDemo);
      }
      if(action==='upload'){
        const uploader=account(token);
        check(uploader,'Avval hisobga kiring.',401);
        check(uploader.role==='founder');
        limit('pdf:'+uploader.id,6);
        check(uploadsInFlight<1,'Boshqa fayl yuklanmoqda. Qayta urinib ko‘ring.',429);
        uploadsInFlight++;
        uploading=true;
      }
      const body=await readJson(req,action==='upload'?29*1024*1024:64*1024);
      if(['login','register'].includes(action)){
        return send(res,await authenticate(action,body,token,clientIp(req),res));
      }
      const result=transaction(()=>{
        const user=account(token);
        check(user,'Avval hisobga kiring.',401);
        return mutations(action,body,user,token,res);
      });
      return send(res,result);
    }
    const u=account(token);
    if(action==='bootstrap') {
      const user=u?Object.fromEntries(['id','email','name','role','contact','bio','city'].map(key=>[key,u[key]??''])):null;
      const projects=all("SELECT p.id,p.owner,p.live,p.state,p.created FROM projects p JOIN users u ON u.id=p.owner WHERE p.live IS NOT NULL AND p.state NOT IN ('archived','hidden') AND u.active=1 ORDER BY p.id DESC").map(p=>projectView(p));
      return send(res,{user,projects,categories,stages,regions,temporaryDemo:!!values.demo && production});
    }
    if(/^pdf\/\d+$/.test(action))return download(action.slice(4),u,res);
    if(action==='investors')return send(res,directory());
    check(u,'Avval hisobga kiring.',401);
    if(action==='chats')return send(res,chatList(u));
    if(/^chat\/\d+$/.test(action)){
      const rid=id(action.slice(5));
      chatAccess(rid,u);
      const afterRaw=parsedUrl.searchParams.get('after');
      if(afterRaw!==null&&/^\d+$/.test(afterRaw)) {
        const after=Number(afterRaw);
        return send(res,all('SELECT id,sender,body,created FROM chat_messages WHERE request_id=? AND id>? ORDER BY id LIMIT 100',rid,after));
      }
      return send(res,all('SELECT * FROM (SELECT id,sender,body,created FROM chat_messages WHERE request_id=? ORDER BY id DESC LIMIT 100) ORDER BY id',rid));
    }
    if(action==='cabinet')return send(res,cabinet(u));
    if(action==='notices')return send(res,all('SELECT * FROM notices WHERE uid=? ORDER BY id DESC LIMIT 100',u.id));
    check(false,'Sahifa topilmadi.',404);
  }catch(error){
    if(error.status===413)res.setHeader('Connection','close');
    if(!error.status)console.error('API xatosi',error.code||error.name);
    if(!res.headersSent&&!res.destroyed)send(res,{error:error.status?error.message:'Server xatosi. Qayta urinib ko‘ring.'},error.status||500);
  } finally {
    if(uploading)uploadsInFlight--;
  }
});

const port = Number(values.port ?? process.env.PORT ?? 8000);
const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1');
server.listen(port,host,()=>console.log(`StartupHub UZ → http://${host}:${server.address().port}`));

function shutdown() {
  server.close(()=>{
    try{db.close();}catch{}
    process.exit(0);
  });
}
process.on('SIGTERM',shutdown);
process.on('SIGINT',shutdown);
