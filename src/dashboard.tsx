import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bookmark,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  MessageCircle,
  Plus,
  Rocket,
  Send,
  Settings,
  Shield,
  SlidersHorizontal,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { amountRange, api, errorText, funding, roles, status } from './data';
import type { Chat, Inquiry, Investor, Message, Project } from './data';
import { evaluateReadiness, matchStartupInvestor } from './intelligence';
import {
  Chip,
  DistributionChart,
  Empty,
  ErrorLine,
  Heading,
  MatchPanel,
  Modal,
  ProjectCard,
  ReadinessPanel,
  useRemote,
  useWorkspace,
} from './ui';
import type { ModalSpec } from './ui';

const Editor = lazy(() => import('./editor'));

export default function Dashboard() {
  const { user, cabinet } = useWorkspace();
  const path = useLocation().pathname;
  if (!user) return null;

  const unreadNotices = cabinet.notices.filter((n) => !n.seen).length;
  const pendingRequests = cabinet.requests.filter((r) => r.state === 'pending').length;

  const links = [
    ['/kabinet', 'Umumiy ko‘rinish', LayoutDashboard] as const,
    ...(user.role === 'founder'
      ? [['/kabinet/loyihalar', 'Loyihalarim', Rocket] as const]
      : user.role === 'investor'
        ? [
            ['/kabinet/saqlangan', 'Saqlanganlar', Bookmark] as const,
            ['/kabinet/investor-profili', 'Investor profili', UsersRound] as const,
          ]
        : [['/admin', 'Admin va tahlil', Shield] as const]),
    ...(user.role === 'admin'
      ? []
      : [
          ['/kabinet/sorovlar', `So‘rovlar${pendingRequests ? ` (${pendingRequests})` : ''}`, Send] as const,
          ['/kabinet/chat', 'Suhbatlar', MessageCircle] as const,
        ]),
    ['/kabinet/bildirishnomalar', `Bildirishnomalar${unreadNotices ? ` (${unreadNotices})` : ''}`, Bell] as const,
    ['/kabinet/sozlamalar', 'Sozlamalar', Settings] as const,
  ];

  let content: ReactNode = <Empty>Sahifa topilmadi.</Empty>;
  if (path === '/kabinet') content = <Overview />;
  if (path === '/kabinet/bildirishnomalar') content = <Notices />;
  if (path === '/kabinet/sozlamalar') content = <Profile />;
  if (user.role !== 'admin' && path === '/kabinet/sorovlar') content = <Requests />;
  if (user.role !== 'admin' && path === '/kabinet/chat') content = <Chats />;
  if (user.role === 'founder' && path === '/kabinet/loyihalar') content = <MyProjects />;
  if (user.role === 'founder' && /^\/kabinet\/loyihalar\/(yangi|\d+)$/.test(path)) {
    content = (
      <Suspense fallback={<div className="skeleton" role="status" aria-label="Tahrirlovchi yuklanmoqda" />}>
        <Editor key={path} id={Number(path.split('/').at(-1)) || null} />
      </Suspense>
    );
  }
  if (user.role === 'investor' && path === '/kabinet/saqlangan') content = <Saved />;
  if (user.role === 'investor' && path === '/kabinet/investor-profili') content = <InvestorSettings />;
  if (user.role === 'admin' && path === '/admin') content = <Admin />;

  return (
    <div className="frame section dashboard">
      <aside className="panel side-nav">
        <div className="profile-head">
          <span className="tile-icon">{user.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <strong className="block truncate">{user.name}</strong>
            <small>
              {roles[user.role]}
              {user.city ? ' · ' + user.city : ''}
            </small>
          </div>
        </div>
        <nav aria-label="Kabinet navigatsiyasi">
          {links.map(([to, label, Icon]) => (
            <NavLink end={to === '/kabinet'} to={to} key={to}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <section className="stack min-w-0">{content}</section>
    </div>
  );
}

function Overview() {
  const { user } = useWorkspace();
  if (!user) return null;
  if (user.role === 'founder') return <FounderCommandCenter />;
  if (user.role === 'investor') return <InvestorIntelligence />;
  return <AdminOverview />;
}

const ROADMAP_STAGES = [
  { key: 'G‘oya', title: 'G‘oya', desc: 'Muammo va yechimni asoslash' },
  { key: 'Prototip', title: 'Prototip', desc: 'Ilk model va demo tayyorlash' },
  { key: 'MVP', title: 'MVP', desc: 'Asosiy funksiyalar bilan ishga tushirish' },
  { key: 'Ilk mijozlar', title: 'Ilk mijozlar', desc: 'Bozorda sinov va dastlabki savdo' },
  { key: 'O‘sish', title: 'O‘sish', desc: 'Kengaytirish va investitsiya raundi' },
];

function FounderCommandCenter() {
  const { user, cabinet, reload, toast } = useWorkspace();
  const { data: investors, error: invError, refresh: refreshInv } = useRemote<Investor[]>('investors');
  const [selectedPid, setSelectedPid] = useState<number | null>(null);
  const [modal, setModal] = useState<ModalSpec | null>(null);

  const activeProjects = useMemo(
    () => cabinet.mine.filter((p) => !['archived', 'hidden'].includes(p.state)),
    [cabinet.mine]
  );

  const currentProject = useMemo(() => {
    if (selectedPid) {
      const found = cabinet.mine.find((p) => p.id === selectedPid);
      if (found) return found;
    }
    return activeProjects[0] ?? cabinet.mine[0] ?? null;
  }, [cabinet.mine, activeProjects, selectedPid]);

  const readiness = useMemo(() => (currentProject ? evaluateReadiness(currentProject) : null), [currentProject]);

  const recommendedInvestors = useMemo(() => {
    if (!currentProject || !investors) return [];
    return investors
      .map((inv) => ({ investor: inv, match: matchStartupInvestor(currentProject, inv) }))
      .sort((a, b) => b.match.score - a.match.score);
  }, [currentProject, investors]);

  const reqStats = useMemo(() => {
    const reqs = cabinet.requests;
    return {
      total: reqs.length,
      pending: reqs.filter((r) => r.state === 'pending').length,
      accepted: reqs.filter((r) => r.state === 'accepted').length,
      closed: reqs.filter((r) => ['declined', 'cancelled', 'expired'].includes(r.state)).length,
    };
  }, [cabinet.requests]);

  const nextSteps = useMemo(() => {
    const items: { label: string; to: string; tone: 'primary' | 'ghost' }[] = [];
    if (!user?.contact) {
      items.push({ label: 'Aloqa manzilingizni kiriting (so‘rov qabul qilish uchun zarur)', to: '/kabinet/sozlamalar', tone: 'primary' });
    }
    if (cabinet.mine.length === 0) {
      items.push({ label: 'Birinchi startap loyihangizni yarating', to: '/kabinet/loyihalar/yangi', tone: 'primary' });
    } else {
      const needFix = cabinet.mine.find((p) => p.state === 'changes');
      if (needFix) items.push({ label: `«${needFix.title}» loyihasiga tuzatish kiriting`, to: `/kabinet/loyihalar/${needFix.id}`, tone: 'primary' });
      const draftProj = cabinet.mine.find((p) => p.state === 'draft');
      if (draftProj) items.push({ label: `«${draftProj.title || 'Qoralama'}» loyihasini yakunlab tekshiruvga yuboring`, to: `/kabinet/loyihalar/${draftProj.id}`, tone: 'ghost' });
      if (readiness && readiness.recommendations.length > 0 && currentProject) {
        const top = readiness.recommendations[0];
        items.push({
          label: `Tayyorlik balini +${top.gain} ballga oshiring: ${top.criterion}`,
          to: `/kabinet/loyihalar/${currentProject.id}?qadam=${top.stepIndex}`,
          tone: 'ghost',
        });
      }
      if (reqStats.pending > 0) {
        items.push({ label: `${reqStats.pending} ta kutilayotgan so‘rovni ko‘rib chiqing`, to: '/kabinet/sorovlar?holat=pending', tone: 'primary' });
      }
    }
    return items.slice(0, 4);
  }, [user, cabinet.mine, readiness, currentProject, reqStats.pending]);

  function sendInvite(inv: Investor) {
    if (!currentProject || currentProject.state !== 'published') {
      toast('Taklif yuborish uchun loyiha e’lon qilingan bo‘lishi kerak.');
      return;
    }
    if (!user?.contact) {
      toast('Avval profil sozlamalarida aloqa manzilini kiriting.');
      return;
    }
    setModal({
      title: inv.name + ' uchun taklif',
      submit: 'Taklif yuborish',
      content: (
        <>
          <p>
            Loyiha: <strong>{currentProject.title}</strong>. Qabul qilingach, {user.contact} manzili investorga ochiladi.
          </p>
          <label>
            Xabar
            <textarea name="message" required minLength={20} maxLength={1000} />
          </label>
        </>
      ),
      run: async (fd) => {
        await api('invite', { pid: currentProject.id, investor: inv.id, message: fd.get('message') });
        await reload();
        toast('Taklif yuborildi.');
      },
    });
  }

  if (!user) return null;

  const currentStageIdx = currentProject ? ROADMAP_STAGES.findIndex((s) => s.key === currentProject.stage) : -1;

  return (
    <div className="stack">
      <Heading
        title={'Asoschi boshqaruv markazi'}
        description={`Salom, ${user.name}. Loyihalar tayyorligi, yo‘l xaritasi va mos investorlarni boshqaring.`}
        action={
          <Link className="btn primary" to="/kabinet/loyihalar/yangi">
            <Plus size={18} /> Yangi loyiha
          </Link>
        }
      />

      {/* Top KPI Cards */}
      <div className="stats-grid four">
        <article className="panel metric">
          <strong>{cabinet.mine.length}</strong>
          <p>Jami loyihalar</p>
          <small>
            {cabinet.mine.filter((p) => p.state === 'published').length} e’lon qilingan ·{' '}
            {cabinet.mine.filter((p) => p.state === 'draft').length} qoralama
          </small>
        </article>
        <article className="panel metric">
          <strong>{readiness ? `${readiness.score}/100` : '—'}</strong>
          <p>Tayyorlik bali</p>
          <small>{currentProject ? currentProject.title || 'Nomsiz loyiha' : 'Loyiha yo‘q'}</small>
        </article>
        <article className="panel metric">
          <strong>{reqStats.pending}</strong>
          <p>Kutilayotgan so‘rovlar</p>
          <small>
            {reqStats.accepted} qabul qilindi · {reqStats.total} jami
          </small>
        </article>
        <article className="panel metric">
          <strong>{investors && !invError && currentProject ? recommendedInvestors.filter((x) => x.match.score >= 55).length : '—'}</strong>
          <p>Mos investorlar</p>
          <small>Kamida 55% moslik</small>
        </article>
      </div>

      {/* Project Selector */}
      {cabinet.mine.length > 1 && (
        <div className="panel flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Compass size={18} className="text-emerald-400" />
            <strong>Tahlil uchun loyiha:</strong>
          </span>
          <select
            aria-label="Tahlil uchun loyiha"
            className="compact-field"
            value={currentProject?.id ?? ''}
            onChange={(e) => setSelectedPid(Number(e.target.value))}
          >
            {cabinet.mine.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title || 'Nomsiz qoralama'} ({status[p.state]})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Startup Development Roadmap */}
      {currentProject && (
        <section className="panel stack">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Rocket size={19} className="text-emerald-400" />
              <h2>Startap rivojlanish yo‘l xaritasi</h2>
            </div>
            <Chip tone="emerald">
              Joriy bosqich: {currentProject.stage || 'Tanlanmagan'} · {status[currentProject.state]}
            </Chip>
          </div>
          <div className="roadmap-steps">
            {ROADMAP_STAGES.map((st, idx) => {
              const done = currentStageIdx > idx;
              const current = currentStageIdx === idx;
              return (
                <div key={st.key} className={'roadmap-node' + (done ? ' done' : current ? ' current' : '')}>
                  <div className="flex items-center justify-between gap-1">
                    <strong>
                      {idx + 1}. {st.title}
                    </strong>
                    {done && <CheckCircle2 size={15} className="text-emerald-400" />}
                    {current && <Sparkles size={15} className="text-lime-300" />}
                  </div>
                  <small>{st.desc}</small>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Readiness Score */}
      {readiness && currentProject && <ReadinessPanel readiness={readiness} editProjectId={currentProject.id} />}

      {/* Recommended Investors */}
      <section className="panel stack">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2>Tavsiya etilgan investorlar</h2>
            <p>
              {currentProject
                ? `«${currentProject.title || 'Loyiha'}» profiliga soha, bosqich, summa va hudud bo‘yicha moslik.`
                : 'Avval loyiha yarating.'}
            </p>
          </div>
          <Link className="btn ghost sm" to="/investorlar">
            Barcha investorlar <ArrowUpRight size={16} />
          </Link>
        </div>

        {invError ? (
          <Empty>
            <ErrorLine text={invError} />
            <button className="btn ghost sm" onClick={refreshInv}>
              Qayta urinish
            </button>
          </Empty>
        ) : !investors ? (
          <div className="skeleton" style={{ height: 120 }} />
        ) : !currentProject ? (
          <Empty>Mos investorlarni ko‘rish uchun loyiha yarating.</Empty>
        ) : recommendedInvestors.length === 0 ? (
          <Empty>Hozircha katalogda ochiq investorlar yo‘q.</Empty>
        ) : (
          <div className="dash-cards-2">
            {recommendedInvestors.slice(0, 4).map(({ investor, match }) => (
              <article key={investor.id} className="panel stack" style={{ background: '#0a1320' }}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3>{investor.name}</h3>
                    <small>{investor.sectors.join(', ')}</small>
                  </div>
                  <Chip tone={match.score >= 70 ? 'lime' : match.score >= 45 ? 'emerald' : 'warn'}>
                    {match.score}% mos
                  </Chip>
                </div>
                {investor.bio && <p style={{ fontSize: 13 }}>{investor.bio}</p>}
                <MatchPanel match={match} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <small>{amountRange(investor.min_amount, investor.max_amount, investor.currency, 'Summa kelishuv asosida')}</small>
                  {currentProject.state === 'published' ? (
                    <button className="btn primary sm" onClick={() => sendInvite(investor)}>
                      Taklif yuborish
                    </button>
                  ) : (
                    <Chip>E’lon qilingandan so‘ng taklif mumkin</Chip>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Actionable Next Steps & Recent Activity */}
      <div className="dash-cards-2">
        <article className="panel stack">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-lime-300" />
            <h2>Keyingi amaliy qadamlar</h2>
          </div>
          {nextSteps.length === 0 ? (
            <p>Barcha asosiy qadamlar bajarilgan. Yangi so‘rovlar va suhbatlarni kuzating.</p>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {nextSteps.map((stepItem) => (
                <Link key={stepItem.to + stepItem.label} to={stepItem.to} className={`btn ${stepItem.tone}`}>
                  {stepItem.label} <ArrowUpRight size={16} />
                </Link>
              ))}
            </div>
          )}
        </article>

        <article className="panel stack">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity size={18} className="text-emerald-400" />
              <h2>So‘nggi faoliyat</h2>
            </div>
            <Link className="text-btn" to="/kabinet/bildirishnomalar">
              Barchasi
            </Link>
          </div>
          {cabinet.requests.length === 0 && cabinet.notices.length === 0 ? (
            <p>Hali so‘rovlar yoki bildirishnomalar yo‘q.</p>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {cabinet.requests.slice(0, 3).map((r) => (
                <div
                  key={'r-' + r.id}
                  className="flex items-center justify-between gap-2"
                  style={{ padding: '8px 10px', borderRadius: 9, background: '#0a1320', border: '1px solid var(--line)' }}
                >
                  <div className="min-w-0">
                    <strong className="block truncate" style={{ fontSize: 13 }}>
                      {r.title} · {r.investor_name}
                    </strong>
                    <small>{new Date(r.created * 1000).toLocaleDateString('uz-UZ')}</small>
                  </div>
                  <Chip>{status[r.state]}</Chip>
                </div>
              ))}
              {cabinet.notices.slice(0, 3).map((n) => (
                <div
                  key={'n-' + n.id}
                  className="flex items-center gap-2"
                  style={{ padding: '8px 10px', borderRadius: 9, background: '#0a1320', border: '1px solid var(--line)' }}
                >
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: n.seen ? 'var(--muted)' : 'var(--accent)', flexShrink: 0 }} />
                  <small style={{ color: 'var(--text)' }}>{n.text}</small>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>

      {modal && <Modal spec={modal} close={() => setModal(null)} />}
    </div>
  );
}

function InvestorIntelligence() {
  const { user, cabinet, projects, categories, stages, regions } = useWorkspace();
  const { data: investors, error: invError, refresh: refreshInv } = useRemote<Investor[]>('investors');
  const [minMatch, setMinMatch] = useState(0);
  const [minReadiness, setMinReadiness] = useState(0);
  const [catFilter, setCatFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [compare, setCompare] = useState<number[]>([]);

  const myProfile = useMemo(() => investors?.find((i) => i.id === user?.id) ?? null, [investors, user?.id]);

  const evaluated = useMemo(() => {
    return projects.map((p) => ({
      project: p,
      readiness: evaluateReadiness(p),
      match: myProfile ? matchStartupInvestor(p, myProfile) : null,
    }));
  }, [projects, myProfile]);

  const filtered = useMemo(() => {
    return evaluated
      .filter(({ project: p, readiness, match }) => {
        if (catFilter && p.category !== catFilter) return false;
        if (stageFilter && p.stage !== stageFilter) return false;
        if (regionFilter && p.city !== regionFilter) return false;
        if (readiness.score < minReadiness) return false;
        if (myProfile && match && match.score < minMatch) return false;
        return true;
      })
      .sort((a, b) => {
        if (myProfile && a.match && b.match && b.match.score !== a.match.score) {
          return b.match.score - a.match.score;
        }
        return b.readiness.score - a.readiness.score;
      });
  }, [evaluated, catFilter, stageFilter, regionFilter, minReadiness, minMatch, myProfile]);

  const selectedCompare = useMemo(
    () =>
      compare
        .map((id) => evaluated.find((e) => e.project.id === id))
        .filter((e): e is (typeof evaluated)[number] => e !== undefined),
    [compare, evaluated]
  );

  if (!user) return null;

  return (
    <div className="stack">
      <Heading
        title="Investor tahlil markazi"
        description="Investitsiya mezonlaringizga mos startaplar, taqqoslash va hamkorlik boshqaruvi."
        action={
          <Link className="btn primary" to="/startaplar">
            Katalogni ochish <ArrowUpRight size={17} />
          </Link>
        }
      />

      {/* KPI Metrics */}
      <div className="stats-grid four">
        <article className="panel metric">
          <strong>{projects.length}</strong>
          <p>Ochiq startaplar</p>
          <small>{myProfile ? evaluated.filter(item => (item.match?.score ?? 0) >= 55).length + ' tasi kamida 55% mos' : 'Katalogdagi faol loyihalar'}</small>
        </article>
        <article className="panel metric">
          <strong>{cabinet.favorites.length}</strong>
          <p>Saqlangan loyihalar</p>
          <small>{projects.filter(p => cabinet.favorites.includes(p.id)).length} ta ochiq loyiha</small>
        </article>
        <article className="panel metric">
          <strong>{cabinet.requests.filter((r) => r.state === 'pending').length}</strong>
          <p>Kutilayotgan so‘rovlar</p>
          <small>{cabinet.requests.filter((r) => r.invitation && r.state === 'pending').length} ta kiruvchi taklif</small>
        </article>
        <article className="panel metric">
          <strong>{cabinet.requests.filter((r) => r.state === 'accepted' && r.contact).length}</strong>
          <p>Faol suhbatlar</p>
          <small>Ochilgan kontaktlar</small>
        </article>
      </div>

      {/* Investment Preferences Summary */}
      <section className="panel glass flex flex-wrap items-center justify-between gap-4">
        <div className="stack" style={{ gap: 6, flex: 1, minWidth: 240 }}>
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={18} className="text-emerald-400" />
            <h2>Investitsiya afzalliklaringiz</h2>
          </div>
          {invError ? (
            <ErrorLine text={invError} />
          ) : !investors ? (
            <p>Yuklanmoqda…</p>
          ) : myProfile ? (
            <div className="flex flex-wrap gap-2">
              {myProfile.sectors.map((s) => (
                <Chip key={s} tone="emerald">
                  {s}
                </Chip>
              ))}
              <Chip>{myProfile.stage || 'Barcha bosqichlar'}</Chip>
              <Chip>
                {myProfile.min_amount !== null || myProfile.max_amount !== null
                  ? amountRange(myProfile.min_amount, myProfile.max_amount, myProfile.currency)
                  : `${myProfile.currency} (kelishuv asosida)`}
              </Chip>
              <Chip>{myProfile.regions?.length ? myProfile.regions.join(', ') : 'Hudud belgilanmagan'}</Chip>
            </div>
          ) : (
            <p>
              Siz hali investor profilini katalogda faollashtirmagansiz. Aniq moslik foizlarini olish uchun soha,
              bosqich, summa va hudud afzalliklarini kiriting.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {invError && (
            <button className="btn ghost sm" onClick={refreshInv}>
              Qayta urinish
            </button>
          )}
          <Link className="btn emerald" to="/kabinet/investor-profili">
            {myProfile ? 'Afzalliklarni tahrirlash' : 'Profilni sozlash'}
          </Link>
        </div>
      </section>

      {/* Advanced Filtering */}
      <section className="panel stack">
        <h2>Tavsiya etilgan startaplarni filtrlash</h2>
        <div className="investor-filters">
          <label>
            Yo‘nalish
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="">Barchasi</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Bosqich
            <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
              <option value="">Barchasi</option>
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Hudud
            <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
              <option value="">Barchasi</option>
              {[...new Set([...regions, ...projects.map((p) => p.city)])].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Min. tayyorlik bali: {minReadiness}
            <input type="range" min={0} max={90} step={10} value={minReadiness} onChange={(e) => setMinReadiness(Number(e.target.value))} />
          </label>
        </div>
        {myProfile && (
          <label className="compact-field">
            Minimal moslik darajasi: {minMatch}%
            <input type="range" min={0} max={90} step={10} value={minMatch} onChange={(e) => setMinMatch(Number(e.target.value))} />
          </label>
        )}
      </section>

      {/* Side-by-side Startup Comparison */}
      {selectedCompare.length > 0 && (
        <section className="panel glass stack">
          <div className="flex items-center justify-between gap-2">
            <h2>Startaplarni taqqoslash ({selectedCompare.length}/3)</h2>
            <button className="text-btn" onClick={() => setCompare([])}>
              Tozalash
            </button>
          </div>
          <div className="compare-grid">
            {selectedCompare.map(({ project: p, readiness, match }) => (
              <div key={p.id}>
                <div className="flex items-center justify-between gap-2">
                  <h3>
                    <Link to={'/startaplar/' + p.id}>{p.title}</Link>
                  </h3>
                  <Chip tone="emerald">{readiness.score}/100</Chip>
                </div>
                {match && <Chip tone="lime">{match.score}% moslik</Chip>}
                <p>
                  {p.category} · {p.stage} · {p.city}
                </p>
                <strong>{funding(p)}</strong>
                <small>Muammo: {p.problem.slice(0, 95)}…</small>
                <small>Yechim: {p.solution.slice(0, 95)}…</small>
                <small>Jamoa: {p.team}</small>
                <small>
                  Hujjat: {p.asset ? 'PDF mavjud' : 'PDF yo‘q'}
                  {p.demo ? ' · Demo mavjud' : ''}
                </small>
                <button className="text-btn" onClick={() => setCompare(compare.filter((id) => id !== p.id))}>
                  Olib tashlash
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Startups List */}
      <section className="stack">
        <div className="flex items-center justify-between gap-2">
          <h2>{myProfile ? 'Sizga mos startaplar' : 'Katalogdagi startaplar'}</h2>
          <span>{filtered.length} ta natija</span>
        </div>
        {filtered.length === 0 ? (
          <Empty>Tanlangan filtrlarga mos loyiha topilmadi.</Empty>
        ) : (
          <div className="dash-cards-2">
            {filtered.slice(0, 8).map(({ project: p, readiness, match }) => (
              <article key={p.id} className="panel stack">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3>
                      <Link to={'/startaplar/' + p.id}>{p.title}</Link>
                    </h3>
                    <small>
                      {p.category} · {p.stage} · {p.city}
                    </small>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Chip tone="emerald">{readiness.score}/100 ball</Chip>
                    {match && (
                      <Chip tone={match.score >= 70 ? 'lime' : match.score >= 45 ? 'emerald' : 'warn'}>
                        {match.score}% mos
                      </Chip>
                    )}
                  </div>
                </div>
                <p>{p.summary}</p>
                <strong>{funding(p)}</strong>
                {match && <MatchPanel match={match} />}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link className="btn primary sm" to={'/startaplar/' + p.id}>
                    Loyihani ko‘rish <ArrowUpRight size={15} />
                  </Link>
                  <button
                    className="btn ghost sm"
                    disabled={compare.length >= 3 && !compare.includes(p.id)}
                    onClick={() =>
                      setCompare(compare.includes(p.id) ? compare.filter((id) => id !== p.id) : [...compare, p.id])
                    }
                  >
                    {compare.includes(p.id) ? '✓ Taqqoslashda' : '+ Taqqoslash'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function AdminOverview() {
  const { cabinet } = useWorkspace();
  const a = cabinet.analytics;
  return (
    <div className="stack">
      <Heading
        title="Platforma tahlili va nazorat"
        description="Ma’lumotlar bazasidagi real ko‘rsatkichlar va moderatsiya holati."
        action={
          <Link className="btn primary" to="/admin">
            Moderatsiyani ochish <ArrowUpRight size={17} />
          </Link>
        }
      />
      {a ? (
        <AdminAnalyticsView analytics={a} />
      ) : (
        <Empty>Analitika ma’lumotlari yuklanmadi.</Empty>
      )}
    </div>
  );
}

function AdminAnalyticsView({ analytics: a }: { analytics: NonNullable<ReturnType<typeof useWorkspace>['cabinet']['analytics']> }) {
  const actionLabels: Record<string, string> = {
    approve: 'Tasdiqlangan',
    changes: 'Tuzatish so‘ralgan',
    hide: 'Yashirilgan',
    'report-close': 'Yopilgan shikoyat',
    'user-state': 'Hisob holati o‘zgargan',
  };

  return (
    <div className="stack">
      <div className="stats-grid four">
        <article className="panel metric">
          <strong>{a.users.activeFounders}</strong>
          <p>Faol asoschilar</p>
          <small>Jami ro‘yxatdan o‘tgan: {a.users.founders}</small>
        </article>
        <article className="panel metric">
          <strong>{a.users.activeInvestors}</strong>
          <p>Faol investorlar</p>
          <small>
            Jami: {a.users.investors} · Katalogda: {a.engagement.directoryInvestors}
          </small>
        </article>
        <article className="panel metric">
          <strong>{a.projects.visible}</strong>
          <p>E’lon qilingan startaplar</p>
          <small>
            Investitsiya izlayapti: {a.projects.fundingSeeking} · Navbatda: {a.projects.review} · Qoralama: {a.projects.draft} · Jami: {a.projects.total}
          </small>
        </article>
        <article className="panel metric">
          <strong>{a.requests.accepted}</strong>
          <p>Qabul qilingan so‘rovlar</p>
          <small>
            Kutilmoqda: {a.requests.pending} · Jami: {a.requests.total}
          </small>
        </article>
      </div>

      <div className="dash-cards-2">
        <DistributionChart
          title="Kategoriyalar bo‘yicha startaplar"
          items={a.categories.map((c) => ({
            label: c.name,
            value: c.total,
            hint: `${c.published} e’lon qilingan`,
          }))}
        />
        <DistributionChart
          title="Hududlar bo‘yicha taqsimot"
          items={a.regions.map((r) => ({
            label: r.name,
            value: r.total,
            hint: `${r.published} e’lon qilingan`,
          }))}
        />
      </div>

      <div className="dash-cards-2">
        <DistributionChart
          title="Bog‘lanish so‘rovlari statistikasi"
          items={[
            { label: 'Kutilmoqda', value: a.requests.pending },
            { label: 'Qabul qilingan', value: a.requests.accepted },
            { label: 'Rad etilgan', value: a.requests.declined },
            { label: 'Bekor qilingan', value: a.requests.cancelled },
            { label: 'Muddati tugagan', value: a.requests.expired },
          ]}
        />
        <DistributionChart
          title="Moderatsiya va audit statistikasi"
          items={[
            { label: 'Ochiq shikoyatlar', value: a.moderation.openReports },
            { label: 'Yopilgan shikoyatlar', value: a.moderation.closedReports },
            ...Object.entries(a.moderation.actions).map(([key, count]) => ({
              label: actionLabels[key] || key,
              value: count,
            })),
          ]}
          emptyText="Hozircha moderatsiya yozuvlari yo‘q."
        />
      </div>

      <p className="disclaimer-note">
        <BarChart3 size={14} style={{ display: 'inline', marginRight: 6 }} />
        Barcha ko‘rsatkichlar ma’lumotlar bazasidagi haqiqiy foydalanuvchi, loyiha, so‘rov va moderatsiya yozuvlari
        asosida hisoblangan.
      </p>
    </div>
  );
}

function MyProjects() {
  const { cabinet, reload, toast } = useWorkspace();
  const [filter, setFilter] = useState('');
  const [modal, setModal] = useState<ModalSpec | null>(null);
  const list = cabinet.mine.filter((p) => !filter || p.state === filter);

  return (
    <>
      <Heading
        title="Loyihalarim"
        action={
          <Link to="/kabinet/loyihalar/yangi" className="btn primary">
            <Plus size={19} /> Yangi loyiha
          </Link>
        }
      />
      <label className="compact-field">
        Holat
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Barchasi</option>
          {[...new Set(cabinet.mine.map((p) => p.state))].map((s) => (
            <option key={s} value={s}>
              {status[s]}
            </option>
          ))}
        </select>
      </label>
      <div className="cards dash-cards">
        {list.map((p) => {
          const score = evaluateReadiness(p).score;
          return (
            <article className="panel stack" key={p.id}>
              <div className="flex flex-wrap gap-2">
                <Chip tone={p.state === 'published' ? 'lime' : p.state === 'changes' ? 'warn' : undefined}>
                  {status[p.state]}
                </Chip>
                {p.category && <Chip>{p.category}</Chip>}
                <Chip tone="emerald">{score}/100 ball</Chip>
              </div>
              <h2>{p.title || 'Nomsiz qoralama'}</h2>
              <p>{p.summary}</p>
              {p.reason && <p className="error">{p.reason}</p>}
              <div className="flex flex-wrap gap-2">
                {['draft', 'changes', 'published', 'archived'].includes(p.state) && (
                  <Link className="btn ghost" to={'/kabinet/loyihalar/' + p.id}>
                    Tahrirlash
                  </Link>
                )}
                {p.state === 'published' && (
                  <Link className="btn ghost" to={'/startaplar/' + p.id}>
                    Ko‘rish <ArrowUpRight size={17} />
                  </Link>
                )}
                {!['archived', 'hidden'].includes(p.state) && (
                  <button
                    className="text-btn"
                    onClick={() =>
                      setModal({
                        title: 'Loyihani arxivlash',
                        content: <p>Loyiha katalogdan olinadi. Faol suhbatlar va PDF ruxsati yopiladi.</p>,
                        submit: 'Arxivlash',
                        run: async () => {
                          await api('archive', { pid: p.id });
                          await reload();
                          toast('Loyiha arxivlandi.');
                        },
                      })
                    }
                  >
                    Arxivlash
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {list.length === 0 && <Empty>Bu holatda loyiha yo‘q.</Empty>}
      </div>
      {modal && <Modal spec={modal} close={() => setModal(null)} />}
    </>
  );
}

function Saved() {
  const { cabinet, projects, saveFavorite, toast } = useWorkspace();
  return (
    <>
      <Heading title="Saqlangan startaplar" />
      <div className="cards dash-cards">
        {cabinet.favorites.map((id) => {
          const project = projects.find((p) => p.id === id);
          return project ? (
            <ProjectCard key={id} project={project} showReadiness />
          ) : (
            <div key={id} className="panel stack">
              <p>Loyiha hozir mavjud emas.</p>
              <button className="btn ghost" onClick={() => saveFavorite(id).catch((err) => toast(errorText(err)))}>
                Olib tashlash
              </button>
            </div>
          );
        })}
        {cabinet.favorites.length === 0 && (
          <Empty>
            Saqlangan startaplar yo‘q. <Link to="/startaplar">Katalogga o‘tish</Link>
          </Empty>
        )}
      </div>
    </>
  );
}

function Requests() {
  const { cabinet, user, reload, toast } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const choice = params.get('holat') ?? '';
  const [modal, setModal] = useState<ModalSpec | null>(null);
  const list = cabinet.requests.filter((r) => !choice || r.state === choice);

  function decide(r: Inquiry, action: 'accepted' | 'declined' | 'cancelled') {
    setModal({
      title: {
        accepted: 'So‘rovni qabul qilish',
        declined: 'So‘rovni rad etish',
        cancelled: 'So‘rovni bekor qilish',
      }[action],
      submit: 'Tasdiqlash',
      content:
        action === 'accepted' ? (
          <p>
            Ikkinchi tomonga ochiladigan aloqa manzili: <strong>{user?.contact || 'kiritilmagan'}</strong>.
          </p>
        ) : action === 'declined' ? (
          <label>
            Sabab (ixtiyoriy)
            <textarea name="reason" maxLength={500} />
          </label>
        ) : (
          <p>So‘rovni bekor qilasizmi?</p>
        ),
      run: async (data) => {
        await api('decide', { id: r.id, action, reason: data.get('reason') ?? '' });
        await reload();
        toast('So‘rov yangilandi.');
      },
    });
  }

  return (
    <>
      <Heading title="Bog‘lanish so‘rovlari" />
      <div className="flex flex-wrap gap-2">
        {(['', 'pending', 'accepted', 'declined', 'cancelled', 'expired'] as const).map((key) => (
          <button
            className={'chip removable ' + (key === choice ? 'selected' : '')}
            key={key}
            onClick={() => setParams(key ? { holat: key } : {})}
          >
            {key ? status[key] : 'Barchasi'} · {cabinet.requests.filter((r) => !key || r.state === key).length}
          </button>
        ))}
      </div>
      {list.map((r) => {
        const recipient = (user?.role === 'founder') !== r.invitation;
        return (
          <article key={r.id} className="panel stack">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2>{r.title}</h2>
              <Chip tone={r.state === 'accepted' ? 'lime' : r.state === 'pending' ? 'emerald' : undefined}>
                {status[r.state]}
              </Chip>
            </div>
            <small>
              {recipient ? 'Kiruvchi' : 'Chiquvchi'} · {user?.role === 'founder' ? r.investor_name : r.founder_name} ·{' '}
              {new Date(r.created * 1000).toLocaleDateString('uz-UZ')}
            </small>
            {user?.role === 'founder' && r.investor_bio && <p>{r.investor_bio}</p>}
            <p className="whitespace-pre-wrap">{r.message}</p>
            {r.reason && <p>{r.reason}</p>}
            {r.contact && (
              <div className="flex flex-wrap items-center gap-3">
                <Chip tone="emerald">{r.contact}</Chip>
                <Link className="btn ghost" to={'/kabinet/chat?id=' + r.id}>
                  <MessageCircle size={17} /> Suhbatni ochish
                </Link>
              </div>
            )}
            {r.state === 'pending' && (
              <div className="flex flex-wrap gap-2">
                {recipient ? (
                  <>
                    <button className="btn primary" onClick={() => decide(r, 'accepted')}>
                      Qabul qilish
                    </button>
                    <button className="btn ghost" onClick={() => decide(r, 'declined')}>
                      Rad etish
                    </button>
                  </>
                ) : (
                  <button className="btn ghost" onClick={() => decide(r, 'cancelled')}>
                    Bekor qilish
                  </button>
                )}
              </div>
            )}
          </article>
        );
      })}
      {!list.length && <Empty>Bu holatda so‘rov yo‘q.</Empty>}
      {modal && <Modal spec={modal} close={() => setModal(null)} />}
    </>
  );
}

function Notices() {
  const { cabinet, reload, toast } = useWorkspace();
  return (
    <>
      <Heading
        title="Bildirishnomalar"
        action={
          <button
            className="btn ghost"
            onClick={async () => {
              try {
                await api('seen', {});
                await reload();
              } catch (err) {
                toast(errorText(err));
              }
            }}
          >
            Hammasini o‘qilgan qilish
          </button>
        }
      />
      {cabinet.notices.map((n) => (
        <div className="panel notice flex items-center gap-3" key={n.id}>
          <span className={n.seen ? 'seen' : ''} />
          <p>{n.text}</p>
        </div>
      ))}
      {!cabinet.notices.length && <Empty>Bildirishnomalar yo‘q.</Empty>}
    </>
  );
}

function Profile() {
  const { user, regions, reload, toast } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!user) return null;

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('profile', Object.fromEntries(new FormData(e.currentTarget)));
      await reload();
      toast('Profil saqlandi.');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading title="Profil sozlamalari" />
      <form className="panel stack" onSubmit={save}>
        <label>
          Ism
          <input name="name" defaultValue={user.name} required minLength={2} maxLength={100} />
        </label>
        <div className="form-grid">
          <label>
            Aloqa manzili
            <input name="contact" defaultValue={user.contact} placeholder="Email yoki @telegram" maxLength={180} />
          </label>
          <label>
            Hudud
            <select name="city" defaultValue={user.city ?? ''}>
              <option value="">Tanlanmagan</option>
              {regions.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Qisqa bio
          <textarea name="bio" defaultValue={user.bio} maxLength={1000} />
        </label>
        <ErrorLine text={error} />
        <button className="btn primary" disabled={busy}>
          {busy ? 'Saqlanmoqda…' : 'Saqlash'}
        </button>
      </form>
    </>
  );
}

function InvestorSettings() {
  const { user, categories, stages, regions, toast } = useWorkspace();
  const { data, error, refresh } = useRemote<Investor[]>('investors');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const match = data?.find((i) => i.id === user?.id);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setFailure('');
    const fd = new FormData(e.currentTarget);
    try {
      await api('directory', {
        ...Object.fromEntries(fd),
        visible: fd.has('visible'),
        sectors: fd.getAll('sector'),
        regions: fd.getAll('region'),
      });
      refresh();
      toast('Investor profili saqlandi.');
    } catch (err) {
      setFailure(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading
        title="Investor profili"
        description="Asoschilar sizni qidiruv orqali qanday topishini va moslik hisoblanishini sozlang."
      />
      {error ? (
        <Empty>
          <ErrorLine text={error} />
          <button className="btn ghost" onClick={refresh}>
            Qayta urinish
          </button>
        </Empty>
      ) : !data ? (
        <div className="skeleton" role="status" aria-label="Yuklanmoqda" />
      ) : (
        <form className="panel stack" onSubmit={submit}>
          <label className="check">
            <input type="checkbox" name="visible" defaultChecked={!!match} /> Katalogda ko‘rinish va taklif qabul qilish
          </label>
          {!user?.contact && (
            <p className="disclaimer-note">
              Takliflarni qabul qilish uchun <Link to="/kabinet/sozlamalar" className="text-btn">Profil sozlamalarida</Link> aloqa manzilini kiriting.
            </p>
          )}
          <fieldset>
            <legend>Qiziqish sohalari</legend>
            <div className="check-grid">
              {categories.map((c) => (
                <label key={c} className="check">
                  <input type="checkbox" name="sector" value={c} defaultChecked={match?.sectors.includes(c)} /> {c}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Maqsadli hududlar (ixtiyoriy)</legend>
            <div className="check-grid">
              {regions.map((r) => (
                <label key={r} className="check">
                  <input type="checkbox" name="region" value={r} defaultChecked={match?.regions?.includes(r)} /> {r}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="form-grid">
            <label>
              Bosqich
              <select name="stage" defaultValue={match?.stage ?? ''}>
                <option value="">Barchasi</option>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Valyuta
              <select name="currency" defaultValue={match?.currency ?? 'USD'}>
                <option>USD</option>
                <option>UZS</option>
              </select>
            </label>
            <label>
              Minimal summa
              <input name="min_amount" type="number" min="0" max="999999999999" defaultValue={match?.min_amount ?? ''} />
            </label>
            <label>
              Maksimal summa
              <input name="max_amount" type="number" min="0" max="999999999999" defaultValue={match?.max_amount ?? ''} />
            </label>
          </div>
          <ErrorLine text={failure} />
          <button className="btn primary" disabled={busy}>
            {busy ? 'Saqlanmoqda…' : 'Saqlash'}
          </button>
        </form>
      )}
    </>
  );
}

function Chats() {
  const [params] = useSearchParams();
  const id = Number(params.get('id')) || 0;
  const { data, error, refresh } = useRemote<Chat[]>('chats');
  const chat = data?.find((c) => c.id === id);

  return (
    <>
      <Heading title="Suhbatlar" />
      {error ? (
        <Empty>
          <ErrorLine text={error} />
          <button onClick={refresh} className="btn ghost">
            Qayta urinish
          </button>
        </Empty>
      ) : !data ? (
        <div className="skeleton" aria-label="Yuklanmoqda" role="status" />
      ) : (
        <div className="chat-grid">
          <div className="stack">
            {data.map((c) => (
              <Link
                aria-current={c.id === id ? 'page' : undefined}
                className="panel chat-link"
                key={c.id}
                to={'/kabinet/chat?id=' + c.id}
              >
                <strong>{c.peer}</strong>
                <small>{c.title}</small>
                {c.unread > 0 && <Chip tone="lime">{c.unread} yangi</Chip>}
              </Link>
            ))}
            {!data.length && <Empty>Qabul qilingan so‘rovlar shu yerda chiqadi.</Empty>}
          </div>
          {chat ? <ChatRoom key={chat.id} chat={chat} onRead={refresh} /> : <Empty>Suhbatni tanlang.</Empty>}
        </div>
      )}
    </>
  );
}

function ChatRoom({ chat, onRead }: { chat: Chat; onRead: () => void }) {
  const { user } = useWorkspace();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sendError, setSendError] = useState('');
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const pane = useRef<HTMLDivElement>(null);
  const lastIdRef = useRef(0);
  const readRef = useRef(0);
  const onReadRef = useRef(onRead);
  const stick = useRef(true);
  const key = useRef<{ body: string; id: string } | null>(null);
  onReadRef.current = onRead;

  useEffect(() => {
    lastIdRef.current = 0;
    readRef.current = 0;
    setMessages([]);
  }, [chat.id]);

  useEffect(() => {
    let live = true;
    let loading = false;
    const controller = new AbortController();

    async function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const after = lastIdRef.current;
        const path = after > 0 ? `chat/${chat.id}?after=${after}` : `chat/${chat.id}`;
        const data = await api<Message[]>(path, undefined, controller.signal);
        if (!live) return;
        if (after === 0) {
          setMessages(data);
        } else if (data.length > 0) {
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            const next = data.filter((m) => !seen.has(m.id));
            return next.length ? [...prev, ...next] : prev;
          });
        }
        const latest = data.at(-1)?.id ?? after;
        if (latest > lastIdRef.current) lastIdRef.current = latest;
        if (latest > readRef.current) {
          await api('chat-read', { id: chat.id, last: latest }, controller.signal);
          if (!live) return;
          readRef.current = latest;
          onReadRef.current();
        }
        setError('');
      } catch (err) {
        if (live) {
          const msg = errorText(err);
          if (msg) setError(msg);
        }
      } finally {
        loading = false;
      }
    }

    const onVisibility = () => {
      if (!document.hidden) refresh();
    };

    refresh();
    const interval = setInterval(refresh, 3000);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      live = false;
      controller.abort();
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [chat.id, version]);

  useEffect(() => {
    if (pane.current && stick.current) pane.current.scrollTop = pane.current.scrollHeight;
  }, [messages]);

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || busy) return;
    setBusy(true);
    setSendError('');
    if (key.current?.body !== body) key.current = { body, id: crypto.randomUUID() };
    try {
      await api('message', { id: chat.id, body, key: key.current.id });
      setDraft((current) => (current.trim() === body ? '' : current));
      key.current = null;
      stick.current = true;
      setVersion((v) => v + 1);
    } catch (err) {
      setSendError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="panel stack">
      <div>
        <h2>{chat.peer}</h2>
        <p>{chat.title}</p>
      </div>
      <div
        className="chat-messages"
        ref={pane}
        role="log"
        aria-label="Suhbat xabarlari"
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 50;
        }}
      >
        {messages.map((m) => (
          <article key={m.id} className={'bubble ' + (m.sender === user?.id ? 'mine' : '')}>
            <p className="whitespace-pre-wrap">{m.body}</p>
            <time>{new Date(m.created * 1000).toLocaleString('uz-UZ')}</time>
          </article>
        ))}
        {!messages.length && <p>Hali xabar yo‘q.</p>}
      </div>
      <ErrorLine text={error} />
      <form onSubmit={send} className="stack">
        <label>
          Xabar
          <textarea name="body" value={draft} onChange={(e) => setDraft(e.target.value)} required maxLength={2000} rows={2} />
        </label>
        <ErrorLine text={sendError} />
        <button className="btn primary" disabled={busy}>
          Yuborish <Send size={17} />
        </button>
      </form>
    </article>
  );
}

function Admin() {
  const { cabinet, reload, toast, projects } = useWorkspace();
  const [modal, setModal] = useState<ModalSpec | null>(null);
  const queue = cabinet.queue?.filter((p) => p.state === 'review') ?? [];

  function action(title: string, endpoint: string, body: object, reason = true) {
    setModal({
      title,
      submit: 'Tasdiqlash',
      content: reason ? (
        <label>
          Sabab
          <textarea name="reason" required minLength={2} maxLength={500} />
        </label>
      ) : (
        <p>Tasdiqlangan loyiha katalogda chiqadi.</p>
      ),
      run: async (fd) => {
        await api(endpoint, { ...body, reason: fd.get('reason') ?? '' });
        await reload();
        toast('Amal bajarildi.');
      },
    });
  }

  const facts = (p: Project) => [
    ['Yo‘nalish', p.category],
    ['Hudud', p.city],
    ['Muammo', p.problem],
    ['Yechim', p.solution],
    ['Biznes model', p.business_model],
    ['Jamoa', p.team],
    ['Mablag‘', funding(p)],
    ['Bozor', p.market],
    ['Reja', p.plan],
    ['Demo', p.demo],
  ];

  return (
    <div className="stack">
      <Heading title="Admin: Analitika va moderatsiya" description="Haqiqiy baza statistikasi, loyihalar, shikoyatlar va hisoblarni boshqaring." />

      {cabinet.analytics && <AdminAnalyticsView analytics={cabinet.analytics} />}

      <h2>Tekshiruv navbati ({queue.length})</h2>
      {queue.map((p) => (
        <article className="panel stack" key={p.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3>{p.title}</h3>
            <Chip tone="emerald">{evaluateReadiness(p).score}/100 tayyorlik</Chip>
          </div>
          <p>{p.summary}</p>
          <details>
            <summary>Tafsilotlar</summary>
            <dl>
              {facts(p).map(
                ([label, value]) =>
                  value && (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  )
              )}
            </dl>
            {p.asset && (
              <a href={'/api/pdf/' + p.id} className="btn ghost">
                PDF yuklash
              </a>
            )}
          </details>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn primary"
              onClick={() => action('Loyihani e’lon qilish', 'moderate', { pid: p.id, action: 'approve' }, false)}
            >
              E’lon qilish
            </button>
            <button
              className="btn ghost"
              onClick={() => action('Tuzatish so‘rash', 'moderate', { pid: p.id, action: 'changes' })}
            >
              Tuzatish so‘rash
            </button>
          </div>
        </article>
      ))}
      {!queue.length && <Empty>Tekshiruv navbati bo‘sh.</Empty>}

      <h2>E’lon qilingan loyihalar ({projects.length})</h2>
      {projects.map((p) => (
        <article className="panel flex flex-wrap items-center justify-between gap-3" key={p.id}>
          <div className="flex items-center gap-3">
            <Link to={'/startaplar/' + p.id}>
              <strong>{p.title}</strong>
            </Link>
            <Chip>{p.category}</Chip>
            <Chip>{p.city}</Chip>
          </div>
          <button
            className="btn ghost sm"
            onClick={() => action('Loyihani yashirish', 'moderate', { pid: p.id, action: 'hide' })}
          >
            Yashirish
          </button>
        </article>
      ))}
      {!projects.length && <Empty>E’lon qilingan loyiha yo‘q.</Empty>}

      <h2>Shikoyatlar ({cabinet.reports?.length ?? 0})</h2>
      {cabinet.reports?.map((r) => {
        const reported = cabinet.queue?.find((p) => p.id === r.pid);
        return (
          <article className="panel stack" key={r.id}>
            <Link to={'/startaplar/' + r.pid}>
              {reported?.title ? `${reported.title} (#${r.pid})` : `Loyiha #${r.pid}`}
            </Link>
            <p>{r.reason}</p>
            <button
              className="btn ghost sm"
              onClick={() => action('Shikoyatni yopish', 'report-close', { id: r.id })}
            >
              Ishni yopish
            </button>
          </article>
        );
      })}
      {!cabinet.reports?.length && <Empty>Ochiq shikoyat yo‘q.</Empty>}

      <h2>Hisoblar ({cabinet.users?.length ?? 0})</h2>
      {cabinet.users?.map((u) => (
        <article className="panel flex flex-wrap items-center justify-between gap-3" key={u.id}>
          <span>
            <strong>{u.name}</strong> · {roles[u.role]}
            {u.city ? ' · ' + u.city : ''} {!u.active && <Chip tone="danger">Cheklangan</Chip>}
          </span>
          {u.role !== 'admin' && (
            <button
              className="btn ghost sm"
              onClick={() =>
                action(u.active ? 'Hisobni cheklash' : 'Hisobni tiklash', 'user-state', { id: u.id, active: !u.active })
              }
            >
              {u.active ? 'Cheklash' : 'Tiklash'}
            </button>
          )}
        </article>
      ))}

      <h2>Audit jurnali</h2>
      {cabinet.audit?.map((a) => (
        <article className="panel" key={a.id}>
          <strong>
            {({
              approve: 'E’lon qilindi',
              changes: 'Tuzatish so‘raldi',
              hide: 'Yashirildi',
              'report-close': 'Shikoyat yopildi',
              'user-state': 'Hisob holati yangilandi',
            } as Record<string, string>)[a.action] ?? a.action}{' '}
            · #{a.target}
          </strong>
          {a.reason && <p>{a.reason}</p>}
          {a.created && <small>{new Date(a.created * 1000).toLocaleString('uz-UZ')}</small>}
        </article>
      ))}
      {!cabinet.audit?.length && <Empty>Audit yozuvlari yo‘q.</Empty>}
      {modal && <Modal spec={modal} close={() => setModal(null)} />}
    </div>
  );
}
