export type Role = 'founder' | 'investor' | 'admin';
export type Status = 'draft' | 'review' | 'changes' | 'published' | 'archived' | 'hidden' | 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  contact: string;
  bio: string;
  city: string;
}

export interface Project {
  id: number;
  owner: number;
  created: number;
  state: Status;
  reason?: string;
  title: string;
  category: string;
  stage: string;
  city: string;
  summary: string;
  problem: string;
  solution: string;
  team: string;
  market?: string;
  business_model?: string;
  plan?: string;
  demo?: string;
  asset?: string | boolean;
  public_pdf?: boolean;
  step?: number;
  funding: boolean;
  amount: number | null;
  currency: 'USD' | 'UZS';
}

export interface Investor {
  id: number;
  name: string;
  bio: string;
  city?: string;
  sectors: string[];
  stage: string;
  currency: string;
  min_amount: number | null;
  max_amount: number | null;
  regions: string[];
}

export interface Inquiry {
  id: number;
  pid: number;
  title: string;
  state: Status;
  message: string;
  reason?: string;
  contact?: string;
  created: number;
  investor_name: string;
  founder_name: string;
  investor_bio: string;
  invitation: boolean;
}

export interface Notice {
  id: number;
  text: string;
  seen: 0 | 1;
}

export interface AdminAnalytics {
  users: {
    total: number;
    active: number;
    founders: number;
    activeFounders: number;
    investors: number;
    activeInvestors: number;
    admins: number;
  };
  projects: {
    total: number;
    draft: number;
    review: number;
    changes: number;
    published: number;
    archived: number;
    hidden: number;
    visible: number;
    fundingSeeking: number;
  };
  categories: { name: string; total: number; published: number }[];
  regions: { name: string; total: number; published: number }[];
  requests: {
    total: number;
    pending: number;
    accepted: number;
    declined: number;
    cancelled: number;
    expired: number;
    invitations: number;
    investorRequests: number;
  };
  moderation: {
    openReports: number;
    closedReports: number;
    totalAudit: number;
    actions: Record<string, number>;
  };
  engagement: {
    totalFavorites: number;
    directoryInvestors: number;
  };
}

export interface Cabinet {
  mine: Project[];
  favorites: number[];
  requests: Inquiry[];
  notices: Notice[];
  queue?: Project[];
  reports?: { id: number; pid: number; reason: string }[];
  users?: { id: number; name: string; role: Role; active: number; city?: string }[];
  audit?: { id: number; action: string; target: number; reason: string; created?: number }[];
  analytics?: AdminAnalytics;
}

export interface Bootstrap {
  temporaryDemo?: boolean;
  user: User | null;
  projects: Project[];
  categories: string[];
  stages: string[];
  regions: string[];
}

export interface Chat {
  id: number;
  title: string;
  peer: string;
  unread: number;
}

export interface Message {
  id: number;
  sender: number;
  body: string;
  created: number;
}

export const status: Record<Status, string> = {
  draft: 'Qoralama',
  review: 'Tekshiruvda',
  changes: 'Tuzatish kerak',
  published: 'E’lon qilingan',
  archived: 'Arxivlangan',
  hidden: 'Yashirilgan',
  pending: 'Kutilmoqda',
  accepted: 'Qabul qilindi',
  declined: 'Rad etildi',
  cancelled: 'Bekor qilindi',
  expired: 'Muddati tugadi',
};

export const roles: Record<Role, string> = {
  founder: 'Asoschi',
  investor: 'Investor',
  admin: 'Admin',
};

export async function api<T = unknown>(route: string, body?: object, signal?: AbortSignal): Promise<T> {
  let response: Response;
  let rawText: string | undefined;
  const timeout = AbortSignal.timeout(route === 'bootstrap' || route === 'upload' ? 90000 : 30000);
  try {
    response = await fetch('/api/' + route, {
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      ...(body === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }),
    });
    if (response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() === 'application/json') {
      rawText = await response.text();
    }
  } catch (err) {
    if (timeout.aborted) throw new Error('Server javobi kechikdi. Sahifani yangilab, natijani tekshiring.');
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new Error('Serverga ulanib bo‘lmadi. Internet yoki server holatini tekshiring.');
  }
  if (rawText === undefined) {
    throw new Error('API JSON qaytarmadi (' + response.status + '). Birozdan so‘ng qayta urinib ko‘ring.');
  }

  let data: unknown = null;
  if (rawText.trim()) {
    try {
      data = JSON.parse(rawText);
    } catch {
      if (!response.ok) {
        throw new Error(`Server xatosi (${response.status}). Birozdan so‘ng qayta urinib ko‘ring.`);
      }
      throw new Error('Serverdan noto‘g‘ri JSON javobi keldi.');
    }
  }

  if (!response.ok) {
    const serverMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : '';
    throw new Error(serverMsg || `So‘rovni bajarib bo‘lmadi (${response.status}).`);
  }

  if (data === null || typeof data !== 'object') {
    throw new Error('API javobi kutilgan formatda emas.');
  }
  return data as T;
}

export const normalize = (value: string) => value.toLowerCase().replace(/[‘’`ʻʼ]/g, "'").trim();

const amounts = new Intl.NumberFormat('uz-UZ');
export const money = (value: number, currency: string) =>
  amounts.format(value) + (currency ? ' ' + currency : '');

export const funding = (project: Pick<Project, 'funding' | 'amount' | 'currency'>) =>
  project.funding && project.amount ? money(project.amount, project.currency) : 'Investitsiya izlamayapti';

export const amountRange = (min: number | null, max: number | null, currency: string, fallback = 'Kelishuv asosida') =>
  min !== null && max !== null
    ? `${money(min, '').trim()} – ${money(max, currency)}`
    : min !== null
      ? `${money(min, currency)} dan`
      : max !== null
        ? `${money(max, currency)} gacha`
        : fallback;

export const errorText = (error: unknown) => {
  if (error instanceof DOMException && error.name === 'AbortError') return '';
  if (error instanceof Error) return error.message;
  return 'Kutilmagan xatolik yuz berdi.';
};
