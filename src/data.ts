export type Role = 'founder' | 'investor' | 'admin';
export type Status = 'draft' | 'review' | 'changes' | 'published' | 'archived' | 'hidden' | 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired';
export interface User { id:number; name:string; email:string; role:Role; contact:string; bio:string }
export interface Project {
  id:number; owner:number; created:number; state:Status; reason?:string;
  title:string; category:string; stage:string; city:string; summary:string; problem:string; solution:string; team:string;
  market?:string; plan?:string; demo?:string; asset?:string|boolean; public_pdf?:boolean; step?:number;
  funding:boolean; amount:number|null; currency:'USD'|'UZS';
}
export interface Investor { id:number; name:string; bio:string; sectors:string[]; stage:string; currency:string; min_amount:number|null; max_amount:number|null }
export interface Inquiry {
  id:number; pid:number; title:string; state:Status; message:string; reason?:string; contact?:string;
  created:number; investor_name:string; founder_name:string; investor_bio:string; invitation:boolean;
}
export interface Notice { id:number; text:string; seen:0|1 }
export interface Cabinet {
  mine:Project[]; favorites:number[]; requests:Inquiry[]; notices:Notice[];
  queue?:Project[]; reports?:{id:number;pid:number;reason:string}[];
  users?:{id:number;name:string;role:Role;active:number}[];
  audit?:{id:number;action:string;target:number;reason:string}[];
}
export interface Bootstrap { user:User|null; projects:Project[]; categories:string[]; stages:string[] }
export interface Chat { id:number; title:string; peer:string; unread:number }
export interface Message { id:number; sender:number; body:string; created:number }
export const status:Record<Status,string> = {
  draft:'Qoralama',review:'Tekshiruvda',changes:'Tuzatish kerak',published:'E’lon qilingan',archived:'Arxivlangan',hidden:'Yashirilgan',
  pending:'Kutilmoqda',accepted:'Qabul qilindi',declined:'Rad etildi',cancelled:'Bekor qilindi',expired:'Muddati tugadi',
};
export const roles = {founder:'Asoschi',investor:'Investor',admin:'Admin'};
export async function api<T=unknown>(route:string, body?:object, signal?:AbortSignal):Promise<T> {
  const response = await fetch('/api/'+route,{signal,...(body===undefined?{}:{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
  })});
  const data = await response.json();
  if(!response.ok) throw new Error(data.error || 'So‘rovni bajarib bo‘lmadi.');
  return data as T;
}
export const normalize = (value:string) => value.toLowerCase().replace(/[‘’`ʻʼ]/g,"'").trim();
export const money = (value:number, currency:string) => new Intl.NumberFormat('uz-UZ').format(value)+' '+currency;
export const funding = (project:Project) => project.funding && project.amount ? money(project.amount,project.currency) : 'Investitsiya izlamayapti';
export const errorText = (error:unknown) => error instanceof Error?error.message:'Xatolik yuz berdi.';
