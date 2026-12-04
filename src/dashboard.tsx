import {useEffect,useRef,useState} from 'react';
import type {FormEvent,ReactNode} from 'react';
import {Link,NavLink,useLocation,useSearchParams} from 'react-router-dom';
import {ArrowUpRight,Bell,Bookmark,LayoutDashboard,MessageCircle,Plus,Rocket,Send,Settings,Shield,UsersRound} from 'lucide-react';
import {api,errorText,funding,roles,status} from './data';
import type {Chat,Inquiry,Investor,Message,Project} from './data';
import {Chip,Empty,ErrorLine,Heading,Modal,ProjectCard,useRemote,useWorkspace} from './ui';
import type {ModalSpec} from './ui';
import Editor from './editor';

export default function Dashboard(){
  const {user}=useWorkspace();
  const path=useLocation().pathname;
  if(!user)return null;
  const links=[['/kabinet','Umumiy ko‘rinish',LayoutDashboard] as const,
    ...(user.role==='founder'?[['/kabinet/loyihalar','Loyihalarim',Rocket] as const]:user.role==='investor'?[['/kabinet/saqlangan','Saqlanganlar',Bookmark] as const,['/kabinet/investor-profili','Investor profili',UsersRound] as const]:[['/admin','Moderatsiya',Shield] as const]),
    ...(user.role==='admin'?[]:[['/kabinet/sorovlar','So‘rovlar',Send] as const,['/kabinet/chat','Suhbatlar',MessageCircle] as const]),
    ['/kabinet/bildirishnomalar','Bildirishnomalar',Bell] as const,['/kabinet/sozlamalar','Sozlamalar',Settings] as const];
  let content:ReactNode=<Empty>Sahifa topilmadi.</Empty>;
  if(path==='/kabinet')content=<Overview/>;
  if(path==='/kabinet/bildirishnomalar')content=<Notices/>;
  if(path==='/kabinet/sozlamalar')content=<Profile/>;
  if(user.role!=='admin'&&path==='/kabinet/sorovlar')content=<Requests/>;
  if(user.role!=='admin'&&path==='/kabinet/chat')content=<Chats/>;
  if(user.role==='founder'&&path==='/kabinet/loyihalar')content=<MyProjects/>;
  if(user.role==='founder'&&/^\/kabinet\/loyihalar\/(yangi|\d+)$/.test(path))content=<Editor key={path} id={Number(path.split('/').at(-1))||null}/>;
  if(user.role==='investor'&&path==='/kabinet/saqlangan')content=<Saved/>;
  if(user.role==='investor'&&path==='/kabinet/investor-profili')content=<InvestorSettings/>;
  if(user.role==='admin'&&path==='/admin')content=<Admin/>;
  return <div className="frame section dashboard"><aside className="panel side-nav">
    <div className="profile-head"><span className="tile-icon">{user.name.charAt(0).toUpperCase()}</span><div><strong>{user.name}</strong><small>{roles[user.role]}</small></div></div>
    <nav aria-label="Kabinet navigatsiyasi">{links.map(([to,label,Icon])=><NavLink end={to==='/kabinet'} to={to} key={to}><Icon size={18}/>{label}</NavLink>)}</nav>
  </aside><section className="stack min-w-0">{content}</section></div>;
}
function Overview(){
  const {user,cabinet}=useWorkspace();
  if(!user)return null;
  const stats=user.role==='founder'?[['Loyihalar',cabinet.mine.length],['Qoralamalar',cabinet.mine.filter(p=>p.state==='draft').length],['Tekshiruvdagi loyihalar',cabinet.mine.filter(p=>p.state==='review').length]]:
    user.role==='investor'?[['Saqlanganlar',cabinet.favorites.length],['Kutilayotgan so‘rovlar',cabinet.requests.filter(r=>r.state==='pending').length],['Faol suhbatlar',cabinet.requests.filter(r=>r.state==='accepted'&&r.contact).length]]:
    [['Tekshiruv navbati',cabinet.queue?.filter(p=>p.state==='review').length??0],['Ochiq shikoyatlar',cabinet.reports?.length??0],['Hisoblar',cabinet.users?.length??0]];
  return <><Heading title={'Salom, '+user.name} description="Loyihalaringiz va hamkorlik so‘rovlaringizni boshqaring."/><div className="stats-grid">{stats.map(([label,n])=><article className="panel metric" key={label}><strong>{n}</strong><p>{label}</p></article>)}</div>
    <div className="flex flex-wrap gap-3">{user.role==='founder'?<><Link className="btn primary" to="/kabinet/loyihalar/yangi"><Plus size={18}/> Loyiha joylash</Link><Link className="btn ghost" to="/investorlar">Investorlarni ko‘rish</Link></>:user.role==='investor'?<Link className="btn primary" to="/startaplar">Startaplarni topish <ArrowUpRight size={17}/></Link>:<Link className="btn primary" to="/admin">Moderatsiyani ochish</Link>}</div></>;
}
function MyProjects(){
  const {cabinet,reload,toast}=useWorkspace();
  const [filter,setFilter]=useState('');
  const [modal,setModal]=useState<ModalSpec|null>(null);
  const list=cabinet.mine.filter(p=>!filter||p.state===filter);
  return <><Heading title="Loyihalarim" action={<Link to="/kabinet/loyihalar/yangi" className="btn primary"><Plus size={19}/> Yangi loyiha</Link>}/>
    <label className="compact-field">Holat<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Barchasi</option>{[...new Set(cabinet.mine.map(p=>p.state))].map(s=><option key={s} value={s}>{status[s]}</option>)}</select></label>
    <div className="cards dash-cards">{list.map(p=><article className="panel stack" key={p.id}><div className="flex flex-wrap gap-2"><Chip>{status[p.state]}</Chip>{p.category&&<Chip>{p.category}</Chip>}</div>
      <h2>{p.title||'Nomsiz qoralama'}</h2><p>{p.summary}</p>{p.reason&&<p>{p.reason}</p>}
      <div className="flex flex-wrap gap-2">{['draft','changes','published','archived'].includes(p.state)&&<Link className="btn ghost" to={'/kabinet/loyihalar/'+p.id}>Tahrirlash</Link>}
      {p.state==='published'&&<Link className="btn ghost" to={'/startaplar/'+p.id}>Ko‘rish <ArrowUpRight size={17}/></Link>}
      {!['archived','hidden'].includes(p.state)&&<button className="text-btn" onClick={()=>setModal({title:'Loyihani arxivlash',content:<p>Loyiha katalogdan olinadi. Faol suhbatlar va PDF ruxsati yopiladi.</p>,submit:'Arxivlash',run:async()=>{await api('archive',{pid:p.id});await reload();toast('Loyiha arxivlandi.');}})}>Arxivlash</button>}</div></article>)}
      {list.length===0&&<Empty>Bu holatda loyiha yo‘q.</Empty>}</div>{modal&&<Modal spec={modal} close={()=>setModal(null)}/>}</>;
}
function Saved(){
  const {cabinet,projects,saveFavorite,toast}=useWorkspace();
  return <><Heading title="Saqlangan startaplar"/><div className="cards dash-cards">{cabinet.favorites.map(id=>{
    const project=projects.find(p=>p.id===id);
    return project?<ProjectCard key={id} project={project}/>:<div key={id} className="panel stack"><p>Loyiha hozir mavjud emas.</p><button className="btn ghost" onClick={()=>saveFavorite(id).catch(err=>toast(errorText(err)))}>Olib tashlash</button></div>;
  })}{cabinet.favorites.length===0&&<Empty>Saqlangan startaplar yo‘q. <Link to="/startaplar">Katalogga o‘tish</Link></Empty>}</div></>;
}
function Requests(){
  const {cabinet,user,reload,toast}=useWorkspace();
  const [params,setParams]=useSearchParams();
  const choice=params.get('holat')??'';
  const [modal,setModal]=useState<ModalSpec|null>(null);
  const list=cabinet.requests.filter(r=>!choice||r.state===choice);
  function decide(r:Inquiry,action:'accepted'|'declined'|'cancelled'){
    setModal({title:{accepted:'So‘rovni qabul qilish',declined:'So‘rovni rad etish',cancelled:'So‘rovni bekor qilish'}[action],submit:'Tasdiqlash',
      content:action==='accepted'?<p>Ikkinchi tomonga ochiladigan aloqa manzili <strong>{user?.contact||'kiritilmagan'}</strong>.</p>:
      action==='declined'?<label>Sabab (ixtiyoriy)<textarea name="reason" maxLength={500}/></label>:<p>So‘rovni bekor qilasizmi?</p>,
      run:async data=>{await api('decide',{id:r.id,action,reason:data.get('reason')??''});await reload();toast('So‘rov yangilandi.');}});
  }
  return <><Heading title="Bog‘lanish so‘rovlari"/><div className="flex flex-wrap gap-2">{(['','pending','accepted','declined','cancelled','expired'] as const).map(key=><button className={'chip removable '+(key===choice?'selected':'')} key={key} onClick={()=>setParams(key?{holat:key}:{})}>
    {key?status[key]:'Barchasi'} · {cabinet.requests.filter(r=>!key||r.state===key).length}</button>)}</div>
    {list.map(r=>{const recipient=(user?.role==='founder')!==r.invitation;return <article key={r.id} className="panel stack">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2>{r.title}</h2><Chip>{status[r.state]}</Chip></div>
      <small>{recipient?'Kiruvchi':'Chiquvchi'} · {user?.role==='founder'?r.investor_name:r.founder_name} · {new Date(r.created*1000).toLocaleDateString('uz-UZ')}</small>
      {user?.role==='founder'&&r.investor_bio&&<p>{r.investor_bio}</p>}<p className="whitespace-pre-wrap">{r.message}</p>{r.reason&&<p>{r.reason}</p>}
      {r.contact&&<div className="flex flex-wrap items-center gap-3"><Chip>{r.contact}</Chip><Link className="btn ghost" to={'/kabinet/chat?id='+r.id}><MessageCircle size={17}/> Suhbatni ochish</Link></div>}
      {r.state==='pending'&&<div className="flex flex-wrap gap-2">{recipient?<><button className="btn primary" onClick={()=>decide(r,'accepted')}>Qabul qilish</button><button className="btn ghost" onClick={()=>decide(r,'declined')}>Rad etish</button></>:<button className="btn ghost" onClick={()=>decide(r,'cancelled')}>Bekor qilish</button>}</div>}</article>;})}
    {!list.length&&<Empty>Bu holatda so‘rov yo‘q.</Empty>}{modal&&<Modal spec={modal} close={()=>setModal(null)}/>}</>;
}
function Notices(){
  const {cabinet,reload,toast}=useWorkspace();
  return <><Heading title="Bildirishnomalar" action={<button className="btn ghost" onClick={async()=>{try{await api('seen',{});await reload();}catch(err){toast(errorText(err));}}}>Hammasini o‘qilgan qilish</button>}/>
    {cabinet.notices.map(n=><div className="panel notice flex items-center gap-3" key={n.id}><span className={n.seen?'seen':''}/><p>{n.text}</p></div>)}
    {!cabinet.notices.length&&<Empty>Bildirishnomalar yo‘q.</Empty>}</>;
}
function Profile(){
  const {user,reload,toast}=useWorkspace();
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  if(!user)return null;
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError('');
    try{await api('profile',Object.fromEntries(new FormData(e.currentTarget)));await reload();toast('Profil saqlandi.');}catch(err){setError(errorText(err));}finally{setBusy(false);}
  }
  return <><Heading title="Profil sozlamalari"/><form className="panel stack" onSubmit={save}>
    <label>Ism<input name="name" defaultValue={user.name} required minLength={2} maxLength={100}/></label>
    <label>Aloqa manzili<input name="contact" defaultValue={user.contact} placeholder="Email yoki @telegram" maxLength={180}/></label>
    <label>Qisqa bio<textarea name="bio" defaultValue={user.bio} maxLength={1000}/></label>
    <ErrorLine text={error}/><button className="btn primary" disabled={busy}>Saqlash</button></form></>;
}
function InvestorSettings(){
  const {user,categories,stages,toast}=useWorkspace();
  const {data,error,refresh}=useRemote<Investor[]>('investors');
  const [failure,setFailure]=useState(''),[busy,setBusy]=useState(false);
  const match=data?.find(i=>i.id===user?.id);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setFailure('');
    const fd=new FormData(e.currentTarget);
    try{await api('directory',{...Object.fromEntries(fd),visible:fd.has('visible'),sectors:fd.getAll('sector')});toast('Investor profili saqlandi.');}
    catch(err){setFailure(errorText(err));}finally{setBusy(false);}
  }
  return <><Heading title="Investor profili" description="Asoschilar sizni qidiruv orqali qanday topishini sozlang."/>
    {error?<Empty><ErrorLine text={error}/><button className="btn ghost" onClick={refresh}>Qayta urinish</button></Empty>:!data?<div className="skeleton" role="status" aria-label="Yuklanmoqda"/>:
    <form className="panel stack" onSubmit={submit}><label className="check"><input type="checkbox" name="visible" defaultChecked={!!match}/> Katalogda ko‘rinish va taklif qabul qilish</label>
      <fieldset><legend>Qiziqish sohalari</legend><div className="check-grid">{categories.map(c=><label key={c} className="check"><input type="checkbox" name="sector" value={c} defaultChecked={match?.sectors.includes(c)}/> {c}</label>)}</div></fieldset>
      <div className="form-grid"><label>Bosqich<select name="stage" defaultValue={match?.stage??''}><option value="">Barchasi</option>{stages.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Valyuta<select name="currency" defaultValue={match?.currency??'USD'}><option>USD</option><option>UZS</option></select></label>
        <label>Minimal summa<input name="min_amount" type="number" min="0" max="999999999999" defaultValue={match?.min_amount??''}/></label>
        <label>Maksimal summa<input name="max_amount" type="number" min="0" max="999999999999" defaultValue={match?.max_amount??''}/></label></div>
      <ErrorLine text={failure}/><button className="btn primary" disabled={busy}>Saqlash</button></form>}</>;
}

function Chats(){
  const [params]=useSearchParams();
  const id=Number(params.get('id'))||0;
  const {data,error,refresh}=useRemote<Chat[]>('chats');
  const chat=data?.find(c=>c.id===id);
  return <><Heading title="Suhbatlar"/>{error?<Empty><ErrorLine text={error}/><button onClick={refresh} className="btn ghost">Qayta urinish</button></Empty>:!data?<div className="skeleton" aria-label="Yuklanmoqda" role="status"/>:
    <div className="chat-grid"><div className="stack">{data.map(c=><Link aria-current={c.id===id?'page':undefined} className="panel chat-link" key={c.id} to={'/kabinet/chat?id='+c.id}><strong>{c.peer}</strong><small>{c.title}</small>{c.unread>0&&<Chip>{c.unread} yangi</Chip>}</Link>)}
    {!data.length&&<Empty>Qabul qilingan so‘rovlar shu yerda chiqadi.</Empty>}</div>{chat?<ChatRoom key={chat.id} chat={chat} onRead={refresh}/>:<Empty>Suhbatni tanlang.</Empty>}</div>}</>;
}
function ChatRoom({chat,onRead}:{chat:Chat;onRead:()=>void}){
  const {user}=useWorkspace();
  const [messages,setMessages]=useState<Message[]>([]);
  const [draft,setDraft]=useState('');
  const [error,setError]=useState('');
  const [sendError,setSendError]=useState('');
  const [busy,setBusy]=useState(false);
  const [version,setVersion]=useState(0);
  const pane=useRef<HTMLDivElement>(null);
  const read=useRef(0);
  const onReadRef=useRef(onRead);
  const stick=useRef(true);
  const key=useRef<{body:string;id:string}|null>(null);
  onReadRef.current=onRead;
  useEffect(()=>{
    let live=true,loading=false;
    const controller=new AbortController();
    async function refresh(){
      if(loading||document.hidden)return;
      loading=true;
      try{
        const data=await api<Message[]>('chat/'+chat.id,undefined,controller.signal);
        if(!live)return;
        setMessages(prev=>prev.at(-1)?.id===data.at(-1)?.id?prev:data);
        const latest=data.at(-1)?.id??0;
        if(latest>read.current){
          await api('chat-read',{id:chat.id,last:latest},controller.signal);
          if(!live)return;
          read.current=latest;
          onReadRef.current();
        }
        setError('');
      }catch(err){if(live)setError(errorText(err));}
      finally{loading=false;}
    }
    refresh();
    const interval=setInterval(refresh,2500);
    return ()=>{live=false;controller.abort();clearInterval(interval);};
  },[chat.id,version]);
  useEffect(()=>{if(pane.current&&stick.current)pane.current.scrollTop=pane.current.scrollHeight;},[messages]);
  async function send(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const body=draft.trim();if(!body||busy)return;
    setBusy(true);setSendError('');
    if(key.current?.body!==body)key.current={body,id:crypto.randomUUID()};
    try{await api('message',{id:chat.id,body,key:key.current.id});setDraft(current=>current.trim()===body?'':current);key.current=null;stick.current=true;setVersion(v=>v+1);}
    catch(err){setSendError(errorText(err));}finally{setBusy(false);}
  }
  return <article className="panel stack"><div><h2>{chat.peer}</h2><p>{chat.title}</p></div>
    <div className="chat-messages" ref={pane} role="log" aria-label="Suhbat xabarlari" tabIndex={0} onScroll={e=>{const el=e.currentTarget;stick.current=el.scrollHeight-el.scrollTop-el.clientHeight<50;}}>
      {messages.map(m=><article key={m.id} className={'bubble '+(m.sender===user?.id?'mine':'')}><p className="whitespace-pre-wrap">{m.body}</p><time>{new Date(m.created*1000).toLocaleString('uz-UZ')}</time></article>)}
      {!messages.length&&<p>Hali xabar yo‘q.</p>}</div><ErrorLine text={error}/>
    <form onSubmit={send} className="stack"><label>Xabar<textarea name="body" value={draft} onChange={e=>setDraft(e.target.value)} required maxLength={2000} rows={2}/></label><ErrorLine text={sendError}/>
    <button className="btn primary" disabled={busy}>Yuborish <Send size={17}/></button></form></article>;
}
function Admin(){
  const {cabinet,reload,toast,projects}=useWorkspace();
  const [modal,setModal]=useState<ModalSpec|null>(null);
  const queue=cabinet.queue?.filter(p=>p.state==='review')??[];
  function action(title:string,endpoint:string,body:object,reason=true){
    setModal({title,submit:'Tasdiqlash',content:reason?<label>Sabab<textarea name="reason" required minLength={2} maxLength={500}/></label>:<p>Tasdiqlangan loyiha katalogda chiqadi.</p>,
      run:async fd=>{await api(endpoint,{...body,reason:fd.get('reason')??''});await reload();toast('Amal bajarildi.');}});
  }
  const facts=(p:Project)=>[['Yo‘nalish',p.category],['Hudud',p.city],['Muammo',p.problem],['Yechim',p.solution],['Jamoa',p.team],['Mablag‘',funding(p)],['Bozor',p.market],['Reja',p.plan],['Demo',p.demo]];
  return <><Heading title="Moderatsiya" description="Loyihalar, shikoyatlar va hisoblarni boshqaring."/>
    <h2>Tekshiruv navbati</h2>
    {queue.map(p=><article className="panel stack" key={p.id}><h3>{p.title}</h3><p>{p.summary}</p><details><summary>Tafsilotlar</summary><dl>{facts(p).map(([label,value])=>value&&<div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {p.asset&&<a href={'/api/pdf/'+p.id} className="btn ghost">PDF yuklash</a>}</details>
      <div className="flex flex-wrap gap-2"><button className="btn primary" onClick={()=>action('Loyihani e’lon qilish','moderate',{pid:p.id,action:'approve'},false)}>E’lon qilish</button><button className="btn ghost" onClick={()=>action('Tuzatish so‘rash','moderate',{pid:p.id,action:'changes'})}>Tuzatish so‘rash</button></div></article>)}
    {!queue.length&&<Empty>Tekshiruv navbati bo‘sh.</Empty>}
    <h2>E’lon qilingan loyihalar</h2>
    {projects.map(p=><article className="panel flex flex-wrap items-center justify-between gap-3" key={p.id}><Link to={'/startaplar/'+p.id}>{p.title}</Link><button className="btn ghost" onClick={()=>action('Loyihani yashirish','moderate',{pid:p.id,action:'hide'})}>Yashirish</button></article>)}
    {!projects.length&&<Empty>E’lon qilingan loyiha yo‘q.</Empty>}
    <h2>Shikoyatlar</h2>
    {cabinet.reports?.map(r=><article className="panel stack" key={r.id}><Link to={'/startaplar/'+r.pid}>Loyiha #{r.pid}</Link><p>{r.reason}</p><button className="btn ghost" onClick={()=>action('Shikoyatni yopish','report-close',{id:r.id})}>Ishni yopish</button></article>)}
    {!cabinet.reports?.length&&<Empty>Ochiq shikoyat yo‘q.</Empty>}
    <h2>Hisoblar</h2>
    {cabinet.users?.map(u=><article className="panel flex flex-wrap items-center justify-between gap-3" key={u.id}><span>{u.name} · {roles[u.role]}</span>{u.role!=='admin'&&<button className="btn ghost" onClick={()=>action(u.active?'Hisobni cheklash':'Hisobni tiklash','user-state',{id:u.id,active:!u.active})}>{u.active?'Cheklash':'Tiklash'}</button>}</article>)}
    <h2>Audit jurnali</h2>
    {cabinet.audit?.map(a=><article className="panel" key={a.id}><strong>{({approve:'E’lon qilindi',changes:'Tuzatish so‘raldi',hide:'Yashirildi','report-close':'Shikoyat yopildi','user-state':'Hisob holati yangilandi'} as Record<string,string>)[a.action]??a.action} · #{a.target}</strong>{a.reason&&<p>{a.reason}</p>}</article>)}
    {!cabinet.audit?.length&&<Empty>Audit yozuvlari yo‘q.</Empty>}
    {modal&&<Modal spec={modal} close={()=>setModal(null)}/>}</>;
}
