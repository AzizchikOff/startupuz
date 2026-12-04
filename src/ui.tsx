import {createContext,useContext,useEffect,useRef,useState} from 'react';
import type {FormEvent,ReactNode} from 'react';
import {ArrowUpRight, Bookmark, Building2, Code2, GraduationCap, HeartPulse, Leaf, Rocket, Sparkles, X} from 'lucide-react';
import {Link} from 'react-router-dom';
import {api,funding,errorText} from './data';
import type {Bootstrap,Cabinet,Project} from './data';

export interface Workspace extends Bootstrap {
  cabinet:Cabinet;
  reload:()=>Promise<void>;
  toast:(text:string)=>void;
  saveFavorite:(id:number)=>Promise<void>;
}
export const Context = createContext<Workspace|null>(null);
export function useWorkspace() {
  const value=useContext(Context);
  if(!value) throw new Error('Workspace missing');
  return value;
}
export function Heading({title,description,action}:{title:string;description?:string;action?:ReactNode}) {
  return <div className="page-heading flex flex-wrap items-end justify-between gap-4"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</div>;
}
export function Empty({children}:{children:ReactNode}) {return <div className="empty panel"><Sparkles size={24}/><div>{children}</div></div>;}
export function ErrorLine({text}:{text:string}) {return text?<p className="error" role="alert">{text}</p>:null;}
export function Chip({children}:{children:ReactNode}) {return <span className="chip">{children}</span>;}
const categoryIcons={AgroTech:Leaf,EdTech:GraduationCap,FinTech:Building2,HealthTech:HeartPulse,AI:Sparkles,SaaS:Code2};
export function ProjectIcon({category}:{category:string}) {
  const Icon=categoryIcons[category as keyof typeof categoryIcons]??Rocket;
  return <div className={'tile-icon '+category}><Icon size={22}/></div>;
}
export function ProjectCard({project}:{project:Project}) {
  const {user,cabinet,saveFavorite,toast}=useWorkspace();
  const [busy,setBusy]=useState(false);
  const saved=cabinet.favorites.includes(project.id);
  return <article className="project-card panel">
    <div className="flex items-start justify-between gap-3"><ProjectIcon category={project.category}/>{user?.role==='investor'&&
      <button className={'icon-btn '+(saved?'selected':'')} disabled={busy} aria-pressed={saved} aria-label={saved?'Saqlanganlardan olish':'Loyihani saqlash'} onClick={async()=>{
        setBusy(true);try{await saveFavorite(project.id);}catch(error){toast(errorText(error));}finally{setBusy(false);}
      }}><Bookmark size={18} fill={saved?'currentColor':'none'}/></button>}</div>
    <div className="flex flex-wrap gap-2"><Chip>{project.category}</Chip><Chip>{project.stage}</Chip></div>
    <div><h3><Link to={'/startaplar/'+project.id}>{project.title}</Link></h3><p>{project.summary}</p></div>
    <div className="card-end flex items-center justify-between gap-3"><div><small>{project.city}</small><strong>{funding(project)}</strong></div>
      <Link className="icon-btn" aria-label={project.title+' tafsilotlari'} to={'/startaplar/'+project.id}><ArrowUpRight size={18}/></Link></div>
  </article>;
}
export interface ModalSpec {title:string; content?:ReactNode; submit:string; run:(data:FormData)=>Promise<unknown>}
export function Modal({spec,close}:{spec:ModalSpec;close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{ref.current?.showModal();},[]);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();setBusy(true);setError('');
    try{await spec.run(new FormData(e.currentTarget));close();}catch(err){setError(errorText(err));}finally{setBusy(false);}
  }
  return <dialog ref={ref} onCancel={close} className="modal"><form onSubmit={submit} className="stack">
    <div className="flex items-center justify-between gap-3"><h2>{spec.title}</h2><button className="icon-btn" type="button" aria-label="Yopish" onClick={close}><X size={18}/></button></div>
    {spec.content}<ErrorLine text={error}/><button className="btn primary" disabled={busy}>{busy?'Bajarilmoqda…':spec.submit}</button>
  </form></dialog>;
}
export function useRemote<T>(path:string|null) {
  const [result,setResult]=useState<{path:string;data:T}|null>(null);
  const [failure,setFailure]=useState<{path:string;text:string}|null>(null);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    if(!path)return;
    const controller=new AbortController();
    api<T>(path,undefined,controller.signal).then(data=>{setFailure(null);setResult({path,data});}).catch(err=>{
      if(!controller.signal.aborted)setFailure({path,text:errorText(err)});
    });
    return ()=>controller.abort();
  },[path,revision]);
  return {data:path===result?.path?result.data:null,error:path===failure?.path?failure.text:'',refresh:()=>setRevision(n=>n+1)};
}
