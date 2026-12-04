import {useDeferredValue,useMemo,useState} from 'react';
import type {FormEvent} from 'react';
import {Link,useLocation,useNavigate,useParams,useSearchParams} from 'react-router-dom';
import {ArrowDownToLine,ArrowLeft,ArrowRight,ArrowUpRight,Bookmark,ChartNoAxesCombined,Globe2,Layers3,Link2,MapPin,Search,SlidersHorizontal,UsersRound,Zap} from 'lucide-react';
import {api,errorText,funding,money,normalize,status} from './data';
import type {Investor} from './data';
import {Chip,Empty,ErrorLine,Heading,Modal,ProjectCard,ProjectIcon,useRemote,useWorkspace} from './ui';
import type {ModalSpec} from './ui';

export function Home(){
  const {projects,user}=useWorkspace();
  const {data:investors}=useRemote<Investor[]>('investors');
  const [q,setQ]=useState('');
  const navigate=useNavigate();
  const featured=projects.find(p=>p.funding)??projects[0];
  const founderLink=user?.role==='founder'?'/kabinet/loyihalar/yangi':user?'/kabinet':'/royxatdan-otish?role=founder';
  return <>
    <section className="hero"><div className="frame hero-grid">
      <div className="hero-copy"><div className="kicker"><Globe2 size={16}/> O‘zbekiston startap ekotizimi</div>
        <h1>Startaplar va investorlar <em>bir joyda.</em></h1>
        <p>Investitsiyaga ochiq loyihalarni toping. Mos investor bilan tanishing va ilk suhbatni platformada boshlang.</p>
        <form className="hero-search" onSubmit={e=>{e.preventDefault();navigate('/startaplar'+(q.trim()?'?q='+encodeURIComponent(q.trim()):''));}}>
          <Search size={20}/><input aria-label="Startap qidirish" placeholder="Startap nomi yoki sohasini yozing" value={q} onChange={e=>setQ(e.target.value)}/>
          <button className="btn primary">Qidirish <ArrowRight size={17}/></button>
        </form>
        <div className="flex flex-wrap items-center gap-3"><Link className="btn ghost" to={founderLink}>Loyiha joylash <ArrowUpRight size={17}/></Link><Link className="btn quiet" to="/investorlar">Investorlarni ko‘rish <ArrowRight size={16}/></Link></div>
      </div>
      <div className="hero-board">
        <div className="board-header"><div className="flex items-center gap-3"><span className="board-icon"><Layers3 size={20}/></span><div><strong>Startaplar sharhi</strong><small>Katalogdagi ochiq loyihalar</small></div></div><ChartNoAxesCombined size={23}/></div>
        <div className="board-stats"><div><strong>{projects.length}</strong><span>Ochiq loyiha</span></div><div><strong>{investors?.length??'—'}</strong><span>Ochiq investor profili</span></div><div><strong>{new Set(projects.map(p=>p.category)).size}</strong><span>Yo‘nalish</span></div></div>
        {featured?<Link to={'/startaplar/'+featured.id} className="board-feature"><ProjectIcon category={featured.category}/><div><small>E’lon qilingan startap</small><strong>{featured.title}</strong><span>{featured.category} · {featured.stage}</span></div><div className="board-amount"><strong>{funding(featured)}</strong><ArrowUpRight size={19}/></div></Link>:<div className="board-feature">Hozircha ochiq loyihalar yo‘q.</div>}
        <div className="board-footer"><span><i/> Katalogdagi joriy ma’lumotlar</span><Link to="/startaplar">Katalogni ochish <ArrowUpRight size={16}/></Link></div>
      </div>
    </div></section>
    <section className="frame section"><div className="section-title flex flex-wrap items-end justify-between gap-4"><div><h2>So‘nggi startaplar</h2><p>Yaqinda e’lon qilingan loyihalarni ko‘rib chiqing.</p></div><Link className="btn ghost" to="/startaplar">Barcha startaplar <ArrowRight size={17}/></Link></div>
      <div className="cards">{projects.slice(0,4).map(p=><ProjectCard project={p} key={p.id}/>)}{projects.length===0&&<Empty>Hozircha startap e’lon qilinmagan.</Empty>}</div></section>
    <section id="qanday" className="frame section workflow"><h2>Qanday ishlaydi?</h2><div className="workflow-grid">
      <article className="panel"><Layers3/><h3>Loyihani taqdim eting</h3><p>Muammo, yechim va investitsiya maqsadini yozing. Taqdimotni biriktiring.</p></article>
      <article className="panel"><UsersRound/><h3>Mos hamkorni toping</h3><p>Startap va investorlarni soha hamda rivojlanish bosqichi bo‘yicha saralang.</p></article>
      <article className="panel"><Zap/><h3>Suhbatni boshlang</h3><p>Taklif yuboring. Ikkinchi tomon qabul qilgach, saytda yozishishni boshlang.</p></article>
    </div></section>
  </>;
}
export function Catalog(){
  const {projects,categories,stages,user,cabinet}=useWorkspace();
  const [params,setParams]=useSearchParams();
  const [filters,setFilters]=useState(false);
  const [compare,setCompare]=useState<number[]>([]);
  const search=params.get('q')??'';
  const q=useDeferredValue(normalize(search));
  const cat=params.get('category')??'', stage=params.get('stage')??'', city=params.get('city')??'', cur=params.get('currency')??'', sort=params.get('sort')??'';
  const min=params.get('min')??'', max=params.get('max')??'', fund=params.get('funding')??'';
  const invalid=Boolean((!cur&&(min||max||sort))||(min&&max&&Number(min)>Number(max))||Number(min)<0||Number(max)<0);
  const results=useMemo(()=>{
    if(invalid)return [];
    const list=projects.filter(p=>(!q||normalize(p.title+' '+p.summary+' '+p.category).includes(q))&&(!cat||p.category===cat)&&(!stage||p.stage===stage)&&(!city||p.city===city)&&(!cur||p.currency===cur)&&(!fund||p.funding===(fund==='yes'))&&
      (!(min||max)||(p.amount!=null&&(!min||p.amount>=Number(min))&&(!max||p.amount<=Number(max)))));
    return sort?list.sort((a,b)=>a.amount==null?(b.amount==null?0:1):b.amount==null?-1:(a.amount-b.amount)*(sort==='up'?1:-1)):list;
  },[projects,q,cat,stage,city,cur,sort,min,max,fund,invalid]);
  const pages=Math.max(1,Math.ceil(results.length/12));
  const page=Math.min(pages,Math.max(1,Math.floor(Number(params.get('page'))||1)));
  function change(key:string,value:string){setParams(previous=>{const next=new URLSearchParams(previous);if(value)next.set(key,value);else next.delete(key);if(key!=='page')next.delete('page');return next;},{replace:key!=='page'});}
  const select=(label:string,key:string,values:string[]) => <label>{label}<select aria-label={label} value={params.get(key)??''} onChange={e=>change(key,e.target.value)}><option value="">Barchasi</option>{values.map(x=><option key={x}>{x}</option>)}</select></label>;
  const selected=compare.map(id=>projects.find(p=>p.id===id)).filter(p=>p!==undefined);
  return <div className="frame section"><Heading title="Startaplar katalogi" description="Mos loyihani qidiring, saralang va hamkorlikni boshlang."/>
    <div className="catalog-layout"><aside className="filter-column"><button className="btn ghost filter-toggle" aria-expanded={filters} aria-controls="filters" onClick={()=>setFilters(!filters)}><SlidersHorizontal size={17}/> Filtrlar</button>
      <div id="filters" className={'panel filter-panel '+(filters?'expanded':'')}><div className="flex items-center justify-between gap-2"><h2>Filtrlar</h2><button className="text-btn" onClick={()=>setParams({}, {replace:true})}>Tozalash</button></div>
        {select('Yo‘nalish','category',categories)}{select('Bosqich','stage',stages)}{select('Hudud','city',[...new Set(projects.map(p=>p.city))].sort())}{select('Valyuta','currency',['USD','UZS'])}
        <label>Investitsiya holati<select value={fund} onChange={e=>change('funding',e.target.value)}><option value="">Barchasi</option><option value="yes">Izlayapti</option><option value="no">Izlamayapti</option></select></label>
        <div className="grid grid-cols-2 gap-2"><label>Min<input type="number" min="0" value={min} onChange={e=>change('min',e.target.value)}/></label><label>Maks<input type="number" min="0" value={max} onChange={e=>change('max',e.target.value)}/></label></div>
        <button className="btn primary filter-toggle" onClick={()=>setFilters(false)}>Natijalarni ko‘rish</button></div></aside>
      <div className="stack min-w-0"><div className="catalog-top"><label className="search-control"><Search size={19}/><input aria-label="Startap qidirish" value={search} placeholder="Startap yoki yo‘nalishni qidiring…" onChange={e=>change('q',e.target.value)}/></label>
        <select aria-label="Saralash" value={sort} onChange={e=>change('sort',e.target.value)}><option value="">Eng yangi</option><option value="up">Summa ↑</option><option value="down">Summa ↓</option></select></div>
        <div className="flex flex-wrap gap-2">{Array.from(params).filter(([k,v])=>v&&!['q','page','sort'].includes(k)).map(([k,v])=><button key={k} className="chip removable" onClick={()=>change(k,'')} aria-label={v+' filtrini olib tashlash'}>{v==='yes'?'Investitsiya izlayapti':v==='no'?'Investitsiya izlamayapti':v} ×</button>)}</div>
        <p aria-live="polite">{invalid?'Summa bo‘yicha qidirish uchun valyuta va to‘g‘ri diapazon tanlang.':results.length+' ta startap'}</p>
        {selected.length>0&&<section className="panel stack compare"><div className="flex items-center justify-between"><h2>Taqqoslash</h2><button className="text-btn" onClick={()=>setCompare([])}>Tozalash</button></div><div className="compare-grid">
          {selected.map(p=><div key={p.id}><h3><Link to={'/startaplar/'+p.id}>{p.title}</Link></h3><p>{p.category} · {p.stage}</p><strong>{funding(p)}</strong><p>{p.summary}</p><button className="text-btn" onClick={()=>setCompare(compare.filter(id=>id!==p.id))}>Olib tashlash</button></div>)}</div></section>}
        <div className="cards catalog-cards">{results.slice((page-1)*12,page*12).map(p=><div key={p.id} className="compare-card"><ProjectCard project={p}/>{user?.role==='investor'&&cabinet.favorites.includes(p.id)&&
          <button className="text-btn compare-button" aria-pressed={compare.includes(p.id)} disabled={compare.length>=3&&!compare.includes(p.id)} onClick={()=>setCompare(compare.includes(p.id)?compare.filter(id=>id!==p.id):[...compare,p.id])}>{compare.includes(p.id)?'✓ Taqqoslashda':'+ Taqqoslash'}</button>}</div>)}
          {!results.length&&!invalid&&<Empty>Mos startap topilmadi. <button className="text-btn" onClick={()=>setParams({})}>Filtrlarni tozalash</button></Empty>}</div>
        {pages>1&&<div className="flex items-center gap-3"><button className="btn ghost" disabled={page===1} onClick={()=>change('page',String(page-1))}>Orqaga</button><span>{page} / {pages}</span><button className="btn ghost" disabled={page===pages} onClick={()=>change('page',String(page+1))}>Keyingi</button></div>}
      </div></div></div>;
}

export function Investors(){
  const {user,projects,categories,stages,toast}=useWorkspace();
  const {data,error,refresh}=useRemote<Investor[]>('investors');
  const [params,setParams]=useSearchParams();
  const [modal,setModal]=useState<ModalSpec|null>(null);
  const own=projects.filter(p=>p.owner===user?.id);
  const q=useDeferredValue(normalize(params.get('q')??''));
  const category=params.get('category')??'',stage=params.get('stage')??'',currency=params.get('currency')??'';
  const matching=data?.filter(i=>(!q||normalize(i.name+' '+i.bio).includes(q))&&(!category||i.sectors.includes(category))&&(!stage||!i.stage||i.stage===stage)&&(!currency||i.currency===currency));
  function filter(key:string,value:string){setParams(prev=>{const next=new URLSearchParams(prev);if(value)next.set(key,value);else next.delete(key);return next;},{replace:true});}
  function invite(i:Investor){
    if(!own.length){toast('Avval loyihangizni e’lon qiling.');return;}
    if(!user?.contact){toast('Profil sozlamalarida aloqa manzilini kiriting.');return;}
    setModal({title:i.name+' uchun taklif',submit:'Taklif yuborish',
      content:<><p>Taklif qabul qilingach, {user.contact} investorga ochiladi.</p><label>Loyiha<select name="pid" required>{own.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label>Xabar<textarea name="message" required minLength={20} maxLength={1000}/></label></>,
      run:async fd=>{await api('invite',{pid:Number(fd.get('pid')),investor:i.id,message:fd.get('message')});toast('Taklif yuborildi.');}});
  }
  return <div className="frame section"><Heading title="Investorlar katalogi" description="Qiziqishi va investitsiya maqsadi startapingizga mos hamkorni toping."
    action={user?.role==='investor'&&<Link className="btn ghost" to="/kabinet/investor-profili">Katalogdagi profilim</Link>}/>
    <div className="panel investor-filters"><label className="search-control"><Search size={19}/><input aria-label="Investor qidirish" placeholder="Investor qidiring…" value={params.get('q')??''} onChange={e=>filter('q',e.target.value)}/></label>
      {([['category','Yo‘nalish',categories],['stage','Bosqich',stages],['currency','Valyuta',['USD','UZS']]] as const).map(([key,label,options])=><label key={key}>{label}<select value={params.get(key)??''} onChange={e=>filter(key,e.target.value)}><option value="">Barchasi</option>{options.map(x=><option key={x}>{x}</option>)}</select></label>)}</div>
    {error?<Empty><ErrorLine text={error}/><button className="btn ghost" onClick={refresh}>Qayta urinish</button></Empty>:!matching?<div className="skeleton" aria-label="Yuklanmoqda" role="status"/>:
      <><p className="my-4" aria-live="polite">{matching.length} ta investor</p><div className="cards">{matching.map(i=><article key={i.id} className="panel project-card">
        <div className="tile-icon">{i.name.slice(0,1).toUpperCase()}</div><h3>{i.name}</h3>{i.bio&&<p>{i.bio}</p>}
        <div className="flex flex-wrap gap-2">{i.sectors.map(s=><Chip key={s}>{s}</Chip>)}</div>
        <p>{i.stage||'Barcha bosqichlar'}</p><strong>{i.min_amount!==null&&i.max_amount!==null?money(i.min_amount,'').trim()+' – '+money(i.max_amount,i.currency):i.min_amount!==null?money(i.min_amount,i.currency)+' dan':i.max_amount!==null?money(i.max_amount,i.currency)+' gacha':'Kelishuv asosida'}</strong>
        {user?.role==='founder'&&<button className="btn primary" onClick={()=>invite(i)}>Loyiha taklif qilish <ArrowUpRight size={17}/></button>}
        {!user&&<Link className="btn ghost" to="/kirish?return=%2Finvestorlar">Bog‘lanish uchun kiring</Link>}</article>)}
        {matching.length===0&&<Empty>Bu mezonlarga mos investor topilmadi.</Empty>}</div></>}
    {modal&&<Modal spec={modal} close={()=>setModal(null)}/>}
  </div>;
}
export function Detail(){
  const {id}=useParams();
  const {projects,user,cabinet,reload,toast,saveFavorite}=useWorkspace();
  const [modal,setModal]=useState<ModalSpec|null>(null);
  const [busy,setBusy]=useState(false);
  const p=projects.find(item=>item.id===Number(id));
  if(!p)return <div className="frame section"><Empty>Loyiha topilmadi. <Link to="/startaplar">Katalogga qaytish</Link></Empty></div>;
  const request=cabinet.requests.find(r=>r.pid===p.id&&['pending','accepted'].includes(r.state));
  const saved=cabinet.favorites.includes(p.id);
  const pdf=p.asset&&(p.public_pdf||request?.state==='accepted'||user?.role==='admin'||user?.id===p.owner);
  function contact(){
    if(!user?.contact){toast('Avval profil sozlamalarida aloqa manzilini kiriting.');return;}
    setModal({title:'Asoschi bilan bog‘lanish',submit:'So‘rov yuborish',content:<><p>So‘rov qabul qilinsa, {user.contact} manzili asoschiga ochiladi.</p><label>Xabar<textarea name="message" minLength={20} maxLength={1000} required/></label></>,run:async fd=>{await api('request',{pid:Number(id),message:fd.get('message')});await reload();toast('So‘rov yuborildi.');}});
  }
  return <div className="frame section"><Link className="back" to="/startaplar"><ArrowLeft size={17}/> Katalogga qaytish</Link>
    <div className="detail-heading panel"><ProjectIcon category={p.category}/><div><Heading title={p.title} description={p.summary}/>
      <div className="flex flex-wrap gap-2"><Chip>{p.category}</Chip><Chip>{p.stage}</Chip><Chip><MapPin size={13}/> {p.city}</Chip></div></div></div>
    <div className="detail-layout"><div className="stack">{[['Muammo',p.problem],['Yechim',p.solution],['Bozor va natijalar',p.market],['Jamoa',p.team],['Investitsiya rejasi',p.plan]].map(([label,text])=>text&&<article key={label} className="panel body-panel"><h2>{label}</h2><p className="whitespace-pre-wrap">{text}</p></article>)}</div>
    <aside className="panel stack detail-aside"><h2>Investitsiya</h2><strong className="big-amount">{funding(p)}</strong>
      {!user&&<Link className="btn primary" to={'/kirish?return='+encodeURIComponent('/startaplar/'+p.id)}>Asoschi bilan bog‘lanish <ArrowUpRight size={17}/></Link>}
      {user?.role==='investor'&&!request&&<button className="btn primary" onClick={contact}>Asoschi bilan bog‘lanish <ArrowUpRight size={17}/></button>}
      {request&&<Chip>{status[request.state]}</Chip>}
      {request?.contact&&<><p>{request.contact}</p><Link className="btn primary" to={'/kabinet/chat?id='+request.id}>Suhbatni ochish</Link></>}
      {pdf?<a className="btn ghost" href={'/api/pdf/'+p.id}><ArrowDownToLine size={17}/> Taqdimot PDF</a>:p.asset?<p>PDF so‘rov qabul qilingach ochiladi.</p>:null}
      {p.demo&&<a className="btn ghost" href={p.demo} target="_blank" rel="noreferrer">Demo <ArrowUpRight size={17}/></a>}
      <button className="btn ghost" onClick={async()=>{try{await navigator.clipboard.writeText(location.href);toast('Havola nusxalandi.');}catch{toast('Havolani brauzer manzil satridan nusxalang.');}}}><Link2 size={17}/> Havolani nusxalash</button>
      {user?.role==='investor'&&<button className="btn ghost" disabled={busy} aria-pressed={saved} onClick={async()=>{setBusy(true);try{await saveFavorite(p.id);}catch(err){toast(errorText(err));}finally{setBusy(false);}}}><Bookmark size={17} fill={saved?'currentColor':'none'}/>{saved?'Saqlangan':'Saqlash'}</button>}
      {user&&<button className="text-btn" onClick={()=>setModal({title:'Shikoyat yuborish',submit:'Yuborish',content:<label>Sabab<textarea name="reason" minLength={5} maxLength={500} required/></label>,
        run:async fd=>{await api('report',{pid:p.id,reason:fd.get('reason')});toast('Shikoyat qabul qilindi.');}})}>Shikoyat yuborish</button>}
    </aside></div>{modal&&<Modal spec={modal} close={()=>setModal(null)}/>}</div>;
}
export function returnAfterLogin(search:string){
  const candidate=new URLSearchParams(search).get('return')??'';
  if(!candidate.startsWith('/')||candidate.startsWith('//')||candidate.includes('\\')||
    [...candidate].some(c=>c.charCodeAt(0)<=32)||/^\/(kirish|royxatdan-otish)(\/|\?|$)/.test(candidate))return '/kabinet';
  return candidate;
}
export function Auth({register=false}:{register?:boolean}){
  const {reload}=useWorkspace();
  const {search}=useLocation();
  const query=new URLSearchParams(search);
  const returnPath=returnAfterLogin(search);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setError('');setBusy(true);
    try{await api(register?'register':'login',Object.fromEntries(new FormData(e.currentTarget)));await reload();}
    catch(err){setError(errorText(err));}finally{setBusy(false);}
  }
  return <div className="frame section"><div className="auth-grid"><div className="auth-copy"><div className="kicker"><Globe2 size={16}/> StartupHub UZ</div><h2>Keyingi hamkorligingiz shu yerdan boshlanadi.</h2><p>Loyiha yarating yoki o‘zingizga mos startapni toping.</p></div>
  <form className="panel stack auth-form" onSubmit={submit}><Heading title={register?'Hisob yaratish':'Hisobga kirish'}/>
    {register&&<><label>Ism yoki tashkilot<input name="name" autoComplete="name" required minLength={2} maxLength={100}/></label>
      <label>Rol<select name="role" defaultValue={query.get('role')==='investor'?'investor':'founder'}><option value="founder">Startap asoschisi</option><option value="investor">Investor</option></select></label></>}
    <label>Email<input name="email" type="email" autoComplete="email" required maxLength={180}/></label>
    <label>Parol<input name="password" type="password" autoComplete={register?'new-password':'current-password'} required minLength={8} maxLength={128}/></label>
    <ErrorLine text={error}/><button className="btn primary" disabled={busy}>{busy?'Kuting…':register?'Ro‘yxatdan o‘tish':'Kirish'} <ArrowRight size={17}/></button>
    <p>{register?'Hisobingiz bormi?':'Hisobingiz yo‘qmi?'} <Link className="text-btn" to={(register?'/kirish':'/royxatdan-otish')+'?return='+encodeURIComponent(returnPath)}>{register?'Kirish':'Hisob yaratish'}</Link></p>
  </form></div></div>;
}
