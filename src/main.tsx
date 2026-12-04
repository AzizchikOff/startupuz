import {lazy,Suspense,useCallback,useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Link,NavLink,Route,Routes,useLocation,useNavigate,Navigate} from 'react-router-dom';
import {ArrowUpRight,Bell,Command,Layers3,LogOut,Menu,X} from 'lucide-react';
import {api,errorText} from './data';
import type {Bootstrap,Cabinet,Notice} from './data';
import {Context,Empty,ErrorLine} from './ui';
import {Home,Catalog,Investors,Detail,Auth,returnAfterLogin} from './public';
import './style.css';

const Dashboard=lazy(()=>import('./dashboard'));
const emptyCabinet:Cabinet={mine:[],favorites:[],requests:[],notices:[]};
function Brand(){return <Link to="/" className="brand"><span><Command size={21}/></span><strong>StartupHub</strong><small>UZ</small></Link>;}
function App(){
  const [boot,setBoot]=useState<Bootstrap|null>(null);
  const [cabinet,setCabinet]=useState<Cabinet>(emptyCabinet);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [open,setOpen]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const navigate=useNavigate();
  const location=useLocation();
  const reload=useCallback(async()=>{
    const data=await api<Bootstrap>('bootstrap');
    const next=data.user?await api<Cabinet>('cabinet'):emptyCabinet;
    setBoot(data);setCabinet(next);setError('');
  },[]);
  useEffect(()=>{reload().catch(err=>setError(errorText(err)));},[reload]);
  useEffect(()=>{setOpen(false);window.scrollTo(0,0);if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();},[location.pathname,location.hash]);
  useEffect(()=>{
    if(!boot?.user)return;
    let stopped=false;
    const interval=setInterval(()=>{
      if(document.hidden)return;
      api<Notice[]>('notices').then(notices=>{
        if(!stopped)setCabinet(c=>JSON.stringify(c.notices)===JSON.stringify(notices)?c:{...c,notices});
      }).catch(()=>{});
    },5000);
    return ()=>{stopped=true;clearInterval(interval);};
  },[boot?.user?.id]);
  function toast(text:string){setMessage(text);clearTimeout(timer.current);timer.current=setTimeout(()=>setMessage(''),3500);}
  async function saveFavorite(id:number){
    const enabled=!cabinet.favorites.includes(id);
    await api('favorite',{pid:id,enabled});
    setCabinet(c=>({...c,favorites:enabled?[...new Set([...c.favorites,id])]:c.favorites.filter(x=>x!==id)}));
    toast(enabled?'Loyiha saqlandi.':'Loyiha saqlanganlardan olindi.');
  }
  const user=boot?.user;
  const unread=cabinet.notices.filter(n=>!n.seen).length;
  const dashboard=user?.role==='admin'?'/admin':'/kabinet';
  const afterLogin=location.search.includes('return=')?returnAfterLogin(location.search):dashboard;
  return <>
    <a className="skip" href="#main">Kontentga o‘tish</a>
    <header className="site-header"><div className="frame nav-bar"><Brand/>
      <button className="icon-btn nav-toggle" aria-label={open?'Menyuni yopish':'Menyuni ochish'} aria-controls="navigation" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
      <nav id="navigation" aria-label="Asosiy navigatsiya" className={open?'open':''}>
        <NavLink to="/startaplar">Startaplar</NavLink><NavLink to="/investorlar">Investorlar</NavLink>
        {user?<NavLink to={dashboard}>Kabinet</NavLink>:<Link to="/#qanday">Qanday ishlaydi</Link>}
      </nav>
      <div className="nav-actions">
        {user?<><Link to="/kabinet/bildirishnomalar" className="icon-btn" aria-label={'Bildirishnomalar: '+unread}><Bell size={17}/>{unread>0&&<sup>{unread}</sup>}</Link>
          <button type="button" className="icon-btn" aria-label="Chiqish" onClick={async()=>{try{await api('logout',{});await reload();navigate('/');}catch(err){toast(errorText(err));}}}><LogOut size={17}/></button></>:
          <><Link className="btn quiet" to="/kirish">Kirish</Link><Link className="btn primary nav-join" to="/royxatdan-otish">Ro‘yxatdan o‘tish <ArrowUpRight size={17}/></Link></>}
      </div></div></header>
    <main id="main">
      {error?<div className="frame section"><Empty><ErrorLine text={error}/><button className="btn" onClick={()=>reload().catch(err=>setError(errorText(err)))}>Qayta urinish</button></Empty></div>:
      !boot?<div className="frame section"><div className="skeleton" role="status" aria-label="Yuklanmoqda"/></div>:
      <Context.Provider value={{...boot,cabinet,reload,toast,saveFavorite}}><Suspense fallback={<div className="frame section"><div className="skeleton" role="status" aria-label="Yuklanmoqda"/></div>}><Routes>
        <Route path="/" element={<Home/>}/><Route path="/startaplar" element={<Catalog/>}/><Route path="/startaplar/:id" element={<Detail/>}/>
        <Route path="/investorlar" element={<Investors/>}/><Route path="/kirish" element={user?<Navigate to={afterLogin} replace/>:<Auth/>}/>
        <Route path="/royxatdan-otish" element={user?<Navigate to={afterLogin} replace/>:<Auth register/>}/>
        <Route path="/kabinet/*" element={user?<Dashboard/>:<Navigate replace to={'/kirish?return='+encodeURIComponent(location.pathname+location.search)}/>}/>
        <Route path="/admin" element={user?.role==='admin'?<Dashboard/>:<Navigate to={user?'/kabinet':'/kirish'} replace/>}/>
        <Route path="*" element={<div className="frame section"><Empty>Sahifa topilmadi. <Link to="/">Bosh sahifa</Link></Empty></div>}/>
      </Routes></Suspense></Context.Provider>}
    </main>
    <footer><div className="frame footer-row"><Brand/><span><Layers3 size={16}/> O‘zbekiston startaplari va investorlari</span><Link to="/startaplar">Startaplar katalogi <ArrowUpRight size={16}/></Link></div></footer>
    {message&&<div className="toast" role="status">{message}</div>}
  </>;
}
createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>);
