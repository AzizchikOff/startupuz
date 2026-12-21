import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  ChartNoAxesCombined,
  Globe2,
  Layers3,
  Link2,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  UsersRound,
  Zap,
} from 'lucide-react';
import { amountRange, api, errorText, funding, normalize, status } from './data';
import type { Investor } from './data';
import { evaluateReadiness, matchStartupInvestor } from './intelligence';
import {
  Chip,
  Empty,
  ErrorLine,
  Heading,
  MatchPanel,
  Modal,
  ProjectCard,
  ProjectIcon,
  ReadinessPanel,
  useRemote,
  useWorkspace,
} from './ui';
import type { ModalSpec } from './ui';

export function Home() {
  const { projects, user } = useWorkspace();
  const { data: investors } = useRemote<Investor[]>('investors');
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const featured = projects.find((p) => p.funding) ?? projects[0];
  const featuredReadiness = useMemo(() => (featured ? evaluateReadiness(featured) : null), [featured]);
  const founderLink =
    user?.role === 'founder'
      ? '/kabinet/loyihalar/yangi'
      : user
        ? '/kabinet'
        : '/royxatdan-otish?role=founder';

  return (
    <>
      <section className="hero">
        <div className="frame hero-grid">
          <div className="hero-copy">
            <div className="kicker">
              <Globe2 size={15} /> O‘zbekiston startap ekotizimi · Startup OS
            </div>
            <h1>
              Startaplar va investorlar <em>bir joyda.</em>
            </h1>
            <p>
              Investitsiyaga tayyor loyihalarni baholang, mos investorlarni intellektual mezonlar asosida toping va
              xavfsiz suhbatni boshlang.
            </p>
            <form
              className="hero-search"
              onSubmit={(e) => {
                e.preventDefault();
                navigate('/startaplar' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''));
              }}
            >
              <Search size={20} />
              <input
                aria-label="Startap qidirish"
                placeholder="Startap nomi yoki sohasini yozing"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <button className="btn primary">
                Qidirish <ArrowRight size={17} />
              </button>
            </form>
            <div className="flex flex-wrap items-center gap-3">
              <Link className="btn ghost" to={founderLink}>
                Loyiha joylash <ArrowUpRight size={17} />
              </Link>
              <Link className="btn emerald" to="/investorlar">
                Investorlarni ko‘rish <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          <div className="hero-board">
            <div className="board-header">
              <div className="flex items-center gap-3">
                <span className="board-icon">
                  <Layers3 size={20} />
                </span>
                <div>
                  <strong>Ekotizim holati</strong>
                  <small>Ma’lumotlar bazasidagi real ko‘rsatkichlar</small>
                </div>
              </div>
              <ChartNoAxesCombined size={22} />
            </div>
            <div className="board-stats">
              <div>
                <strong>{projects.length}</strong>
                <span>Ochiq loyiha</span>
              </div>
              <div>
                <strong>{investors?.length ?? '—'}</strong>
                <span>Faol investor</span>
              </div>
              <div>
                <strong>{new Set(projects.map((p) => p.category)).size}</strong>
                <span>Yo‘nalish</span>
              </div>
            </div>
            {featured ? (
              <Link to={'/startaplar/' + featured.id} className="board-feature">
                <ProjectIcon category={featured.category} />
                <div>
                  <small>
                    E’lon qilingan startap · {featuredReadiness?.score ?? 0}/100 tayyorlik
                  </small>
                  <strong>{featured.title}</strong>
                  <span>
                    {featured.category} · {featured.stage} · {featured.city}
                  </span>
                </div>
                <div className="board-amount">
                  <strong>{funding(featured)}</strong>
                  <ArrowUpRight size={18} />
                </div>
              </Link>
            ) : (
              <div className="board-feature">Hozircha ochiq loyihalar yo‘q.</div>
            )}
            <div className="board-footer">
              <span>
                <i /> Katalogdagi joriy ma’lumotlar
              </span>
              <Link to="/startaplar">
                Katalogni ochish <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="frame section">
        <div className="section-title flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2>So‘nggi startaplar</h2>
            <p>Yaqinda e’lon qilingan loyihalar va ularning tayyorlik darajasi.</p>
          </div>
          <Link className="btn ghost" to="/startaplar">
            Barcha startaplar <ArrowRight size={17} />
          </Link>
        </div>
        <div className="cards">
          {projects.slice(0, 4).map((p) => (
            <ProjectCard project={p} key={p.id} showReadiness />
          ))}
          {projects.length === 0 && <Empty>Hozircha startap e’lon qilinmagan.</Empty>}
        </div>
      </section>

      <section id="qanday" className="frame section workflow">
        <h2>Platforma qanday ishlaydi?</h2>
        <div className="workflow-grid">
          <article className="panel">
            <Layers3 size={24} />
            <h3>1. Loyihani tayyorlang</h3>
            <p>Muammo, yechim, biznes model va jamoa ma’lumotlarini kiriting. 100 ballik tayyorlik tahlilini oling.</p>
          </article>
          <article className="panel">
            <UsersRound size={24} />
            <h3>2. Shaffof moslik</h3>
            <p>Soha (35%), bosqich (25%), summa (25%) va hudud (15%) bo‘yicha mos investor yoki loyihani toping.</p>
          </article>
          <article className="panel">
            <Zap size={24} />
            <h3>3. Himoyalangan muloqot</h3>
            <p>Bog‘lanish so‘rovi yuboring. Ikkinchi tomon qabul qilgach, kontakt va chat ochiladi.</p>
          </article>
        </div>
      </section>
    </>
  );
}

export function Catalog() {
  const { projects, categories, stages, user, cabinet } = useWorkspace();
  const { data: investors } = useRemote<Investor[]>(user?.role === 'investor' ? 'investors' : null);
  const myInvestorProfile = useMemo(
    () => (user?.role === 'investor' ? investors?.find((i) => i.id === user.id) ?? null : null),
    [investors, user]
  );

  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState(false);
  const [compare, setCompare] = useState<number[]>([]);
  const search = params.get('q') ?? '';
  const q = useDeferredValue(normalize(search));
  const cat = params.get('category') ?? '';
  const stage = params.get('stage') ?? '';
  const city = params.get('city') ?? '';
  const cur = params.get('currency') ?? '';
  const sort = params.get('sort') ?? '';
  const min = params.get('min') ?? '';
  const max = params.get('max') ?? '';
  const fund = params.get('funding') ?? '';
  const hasPdf = params.get('pdf') ?? '';
  const invalid = Boolean(
    (!cur && (min || max || sort === 'up' || sort === 'down')) ||
      (min !== '' && (!Number.isFinite(Number(min)) || Number(min) < 0)) ||
      (max !== '' && (!Number.isFinite(Number(max)) || Number(max) < 0)) ||
      (min && max && Number(min) > Number(max))
  );

  const enriched = useMemo(() => {
    return projects.map((p) => ({
      project: p,
      readiness: evaluateReadiness(p).score,
      match: myInvestorProfile ? matchStartupInvestor(p, myInvestorProfile).score : undefined,
    }));
  }, [projects, myInvestorProfile]);

  const results = useMemo(() => {
    if (invalid) return [];
    const list = enriched.filter(({ project: p }) => {
      return (
        (!q || normalize(p.title + ' ' + p.summary + ' ' + p.category + ' ' + p.city).includes(q)) &&
        (!cat || p.category === cat) &&
        (!stage || p.stage === stage) &&
        (!city || p.city === city) &&
        (!cur || p.currency === cur) &&
        (!fund || p.funding === (fund === 'yes')) &&
        (!hasPdf || (hasPdf === 'yes' ? Boolean(p.asset) : !p.asset)) &&
        (!(min || max) || (p.amount != null && (!min || p.amount >= Number(min)) && (!max || p.amount <= Number(max))))
      );
    });
    if (sort === 'readiness') return [...list].sort((a, b) => b.readiness - a.readiness);
    if (sort === 'match' && myInvestorProfile) return [...list].sort((a, b) => (b.match ?? 0) - (a.match ?? 0));
    if (sort === 'up' || sort === 'down') {
      return [...list].sort((a, b) =>
        a.project.amount == null
          ? b.project.amount == null
            ? 0
            : 1
          : b.project.amount == null
            ? -1
            : (a.project.amount - b.project.amount) * (sort === 'up' ? 1 : -1)
      );
    }
    return list;
  }, [enriched, q, cat, stage, city, cur, sort, min, max, fund, hasPdf, invalid, myInvestorProfile]);

  const pages = Math.max(1, Math.ceil(results.length / 12));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.get('page')) || 1)));

  function change(key: string, value: string) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: key !== 'page' }
    );
  }

  const select = (label: string, key: string, values: string[]) => (
    <label>
      {label}
      <select aria-label={label} value={params.get(key) ?? ''} onChange={(e) => change(key, e.target.value)}>
        <option value="">Barchasi</option>
        {values.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );

  const selected = compare
    .map((id) => enriched.find((item) => item.project.id === id))
    .filter((item): item is (typeof enriched)[number] => item !== undefined);

  return (
    <div className="frame section">
      <Heading
        title="Startaplar katalogi"
        description="Mos loyihani qidiring, tayyorlik balini ko‘ring va hamkorlikni boshlang."
      />
      <div className="catalog-layout">
        <aside className="filter-column">
          <button
            className="btn ghost filter-toggle"
            aria-expanded={filters}
            aria-controls="filters"
            onClick={() => setFilters(!filters)}
          >
            <SlidersHorizontal size={17} /> Filtrlar
          </button>
          <div id="filters" className={'panel filter-panel ' + (filters ? 'expanded' : '')}>
            <div className="flex items-center justify-between gap-2">
              <h2>Filtrlar</h2>
              <button className="text-btn" onClick={() => setParams({}, { replace: true })}>
                Tozalash
              </button>
            </div>
            {select('Yo‘nalish', 'category', categories)}
            {select('Bosqich', 'stage', stages)}
            {select('Hudud', 'city', [...new Set(projects.map((p) => p.city))].sort())}
            {select('Valyuta', 'currency', ['USD', 'UZS'])}
            <label>
              Investitsiya holati
              <select value={fund} onChange={(e) => change('funding', e.target.value)}>
                <option value="">Barchasi</option>
                <option value="yes">Izlayapti</option>
                <option value="no">Izlamayapti</option>
              </select>
            </label>
            <label>
              Pitch deck PDF
              <select value={hasPdf} onChange={(e) => change('pdf', e.target.value)}>
                <option value="">Barchasi</option>
                <option value="yes">PDF mavjud</option>
                <option value="no">PDF yo‘q</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label>
                Min
                <input type="number" min="0" value={min} onChange={(e) => change('min', e.target.value)} />
              </label>
              <label>
                Maks
                <input type="number" min="0" value={max} onChange={(e) => change('max', e.target.value)} />
              </label>
            </div>
            <button className="btn primary filter-toggle" onClick={() => setFilters(false)}>
              Natijalarni ko‘rish
            </button>
          </div>
        </aside>

        <div className="stack min-w-0">
          <div className="catalog-top">
            <label className="search-control">
              <Search size={19} />
              <input
                aria-label="Startap qidirish"
                value={search}
                placeholder="Startap, yo‘nalish yoki shaharni qidiring…"
                onChange={(e) => change('q', e.target.value)}
              />
            </label>
            <select aria-label="Saralash" value={sort} onChange={(e) => change('sort', e.target.value)}>
              <option value="">Eng yangi</option>
              <option value="readiness">Tayyorlik bali ↓</option>
              {myInvestorProfile && <option value="match">Moslik darajasi ↓</option>}
              <option value="up">Summa ↑</option>
              <option value="down">Summa ↓</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {Array.from(params)
              .filter(([k, v]) => v && !['q', 'page', 'sort'].includes(k))
              .map(([k, v]) => (
                <button
                  key={k}
                  className="chip removable"
                  onClick={() => change(k, '')}
                  aria-label={v + ' filtrini olib tashlash'}
                >
                  {k === 'funding'
                    ? v === 'yes'
                      ? 'Investitsiya izlayapti'
                      : 'Investitsiya izlamayapti'
                    : k === 'pdf'
                      ? v === 'yes'
                        ? 'PDF mavjud'
                        : 'PDF yo‘q'
                      : k === 'min'
                        ? 'Min: ' + v
                        : k === 'max'
                          ? 'Maks: ' + v
                          : v}{' '}
                  ×
                </button>
              ))}
          </div>

          <p aria-live="polite">
            {invalid
              ? 'Summa bo‘yicha qidirish yoki saralash uchun avval valyuta va to‘g‘ri diapazon tanlang.'
              : results.length + ' ta startap'}
          </p>

          {selected.length > 0 && (
            <section className="panel glass stack compare">
              <div className="flex items-center justify-between gap-2">
                <h2>Yonma-yon taqqoslash ({selected.length}/3)</h2>
                <button className="text-btn" onClick={() => setCompare([])}>
                  Tozalash
                </button>
              </div>
              <div className="compare-grid">
                {selected.map(({ project: p, readiness, match }) => (
                  <div key={p.id}>
                    <div className="flex items-center justify-between gap-2">
                      <h3>
                        <Link to={'/startaplar/' + p.id}>{p.title}</Link>
                      </h3>
                      <Chip tone="emerald">{readiness}/100</Chip>
                    </div>
                    <p>
                      {p.category} · {p.stage} · {p.city}
                    </p>
                    <strong>{funding(p)}</strong>
                    {typeof match === 'number' && <Chip tone="lime">{match}% moslik</Chip>}
                    <small>Muammo: {p.problem.slice(0, 90)}…</small>
                    <small>Jamoa: {p.team}</small>
                    <small>Materiallar: {p.asset ? 'PDF bor' : 'PDF yo‘q'}{p.demo ? ' · Demo bor' : ''}</small>
                    <button
                      className="text-btn"
                      onClick={() => setCompare(compare.filter((id) => id !== p.id))}
                    >
                      Olib tashlash
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="cards catalog-cards">
            {results.slice((page - 1) * 12, page * 12).map(({ project: p, match }) => (
              <div key={p.id} className="compare-card">
                <ProjectCard project={p} matchScore={match} showReadiness />
                {user?.role === 'investor' && cabinet.favorites.includes(p.id) && (
                  <button
                    className="text-btn compare-button"
                    aria-pressed={compare.includes(p.id)}
                    disabled={compare.length >= 3 && !compare.includes(p.id)}
                    onClick={() =>
                      setCompare(compare.includes(p.id) ? compare.filter((id) => id !== p.id) : [...compare, p.id])
                    }
                  >
                    {compare.includes(p.id) ? '✓ Taqqoslashda' : '+ Taqqoslash'}
                  </button>
                )}
              </div>
            ))}
            {!results.length && !invalid && (
              <Empty>
                Mos startap topilmadi.{' '}
                <button className="text-btn" onClick={() => setParams({})}>
                  Filtrlarni tozalash
                </button>
              </Empty>
            )}
          </div>

          {pages > 1 && (
            <div className="flex items-center gap-3">
              <button className="btn ghost" disabled={page === 1} onClick={() => change('page', String(page - 1))}>
                Orqaga
              </button>
              <span>
                {page} / {pages}
              </span>
              <button
                className="btn ghost"
                disabled={page === pages}
                onClick={() => change('page', String(page + 1))}
              >
                Keyingi
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Investors() {
  const { user, projects, cabinet, categories, stages, reload, toast } = useWorkspace();
  const { data, error, refresh } = useRemote<Investor[]>('investors');
  const [params, setParams] = useSearchParams();
  const [modal, setModal] = useState<ModalSpec | null>(null);
  const ownPublished = useMemo(() => projects.filter((p) => p.owner === user?.id), [projects, user?.id]);
  const ownAll = useMemo(
    () => (user?.role === 'founder' ? cabinet.mine.filter((p) => ['published', 'review', 'draft', 'changes'].includes(p.state)) : []),
    [cabinet.mine, user?.role]
  );
  const [selectedPid, setSelectedPid] = useState<string>('');
  const activeProject = useMemo(() => {
    const pid = Number(selectedPid);
    return ownAll.find((p) => p.id === pid) ?? ownPublished[0] ?? ownAll[0] ?? null;
  }, [ownAll, ownPublished, selectedPid]);

  const q = useDeferredValue(normalize(params.get('q') ?? ''));
  const category = params.get('category') ?? '';
  const stage = params.get('stage') ?? '';
  const currency = params.get('currency') ?? '';

  const matching = useMemo(() => {
    if (!data) return null;
    const filtered = data.filter(
      (i) =>
        (!q || normalize(i.name + ' ' + i.bio + ' ' + (i.regions || []).join(' ')).includes(q)) &&
        (!category || i.sectors.includes(category)) &&
        (!stage || !i.stage || i.stage === stage) &&
        (!currency || i.currency === currency)
    );
    if (activeProject) {
      return filtered
        .map((investor) => ({ investor, match: matchStartupInvestor(activeProject, investor) }))
        .sort((a, b) => b.match.score - a.match.score);
    }
    return filtered.map((investor) => ({ investor, match: null }));
  }, [data, q, category, stage, currency, activeProject]);

  function filter(key: string, value: string) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  }

  function invite(i: Investor) {
    if (!ownPublished.length) {
      toast('Taklif yuborish uchun avval loyihangiz moderatsiyadan o‘tib e’lon qilinishi kerak.');
      return;
    }
    if (!user?.contact) {
      toast('Profil sozlamalarida aloqa manzilini kiriting.');
      return;
    }
    setModal({
      title: i.name + ' uchun taklif',
      submit: 'Taklif yuborish',
      content: (
        <>
          <p>Taklif qabul qilingach, {user.contact} manzili investorga ochiladi.</p>
          <label>
            Loyiha
            <select
              name="pid"
              required
              defaultValue={ownPublished.some((p) => p.id === activeProject?.id) ? activeProject!.id : ownPublished[0].id}
            >
              {ownPublished.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Xabar
            <textarea name="message" required minLength={20} maxLength={1000} />
          </label>
        </>
      ),
      run: async (fd) => {
        await api('invite', { pid: Number(fd.get('pid')), investor: i.id, message: fd.get('message') });
        await reload();
        toast('Taklif yuborildi.');
      },
    });
  }

  return (
    <div className="frame section stack">
      <Heading
        title="Investorlar katalogi"
        description="Qiziqishi, bosqichi va investitsiya diapazoni startapingizga mos hamkorni toping."
        action={
          user?.role === 'investor' && (
            <Link className="btn ghost" to="/kabinet/investor-profili">
              Katalogdagi profilim
            </Link>
          )
        }
      />

      {user?.role === 'founder' && ownAll.length > 0 && (
        <div className="panel glass flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-emerald-400" />
            <span>Moslik tahlili uchun loyihangizni tanlang:</span>
          </div>
          <select
            aria-label="Moslik uchun loyiha"
            className="compact-field"
            value={activeProject?.id ?? ''}
            onChange={(e) => setSelectedPid(e.target.value)}
          >
            {ownAll.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title || 'Nomsiz loyiha'} ({status[p.state]})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="panel investor-filters">
        <label className="search-control">
          <Search size={19} />
          <input
            aria-label="Investor qidirish"
            placeholder="Investor yoki hudud…"
            value={params.get('q') ?? ''}
            onChange={(e) => filter('q', e.target.value)}
          />
        </label>
        {(
          [
            ['category', 'Yo‘nalish', categories],
            ['stage', 'Bosqich', stages],
            ['currency', 'Valyuta', ['USD', 'UZS']],
          ] as const
        ).map(([key, label, options]) => (
          <label key={key}>
            {label}
            <select value={params.get(key) ?? ''} onChange={(e) => filter(key, e.target.value)}>
              <option value="">Barchasi</option>
              {options.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {error ? (
        <Empty>
          <ErrorLine text={error} />
          <button className="btn ghost" onClick={refresh}>
            Qayta urinish
          </button>
        </Empty>
      ) : !matching ? (
        <div className="skeleton" aria-label="Yuklanmoqda" role="status" />
      ) : (
        <>
          <p aria-live="polite">{matching.length} ta investor</p>
          <div className="cards dash-cards">
            {matching.map(({ investor: i, match }) => (
              <article key={i.id} className="panel project-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="tile-icon">{i.name.slice(0, 1).toUpperCase()}</div>
                  {match && (
                    <Chip tone={match.score >= 70 ? 'lime' : match.score >= 45 ? 'emerald' : 'warn'}>
                      {match.score}% moslik
                    </Chip>
                  )}
                </div>
                <h3>{i.name}</h3>
                {i.bio && <p>{i.bio}</p>}
                <div className="flex flex-wrap gap-2">
                  {i.sectors.map((s) => (
                    <Chip key={s}>{s}</Chip>
                  ))}
                </div>
                <p>
                  Bosqich: {i.stage || 'Barcha bosqichlar'} · Hudud:{' '}
                  {i.regions?.length ? i.regions.join(', ') : i.city || 'Ko‘rsatilmagan'}
                </p>
                <strong>{amountRange(i.min_amount, i.max_amount, i.currency)}</strong>

                {match && (
                  <details>
                    <summary className="text-btn">Moslik tahlili ({match.score}%)</summary>
                    <div style={{ marginTop: 10 }}>
                      <MatchPanel match={match} />
                    </div>
                  </details>
                )}

                {user?.role === 'founder' && (
                  <button className="btn primary" onClick={() => invite(i)}>
                    Loyiha taklif qilish <ArrowUpRight size={17} />
                  </button>
                )}
                {!user && (
                  <Link className="btn ghost" to="/kirish?return=%2Finvestorlar">
                    Bog‘lanish uchun kiring
                  </Link>
                )}
              </article>
            ))}
            {matching.length === 0 && <Empty>Bu mezonlarga mos investor topilmadi.</Empty>}
          </div>
        </>
      )}
      {modal && <Modal spec={modal} close={() => setModal(null)} />}
    </div>
  );
}

export function Detail() {
  const { id } = useParams();
  const { projects, user, cabinet, reload, toast, saveFavorite } = useWorkspace();
  const { data: investors } = useRemote<Investor[]>(user?.role === 'investor' ? 'investors' : null);
  const [modal, setModal] = useState<ModalSpec | null>(null);
  const [busy, setBusy] = useState(false);

  const p = projects.find((item) => item.id === Number(id));
  const readiness = useMemo(() => (p ? evaluateReadiness(p) : null), [p]);
  const myInvestorProfile = useMemo(
    () => (user?.role === 'investor' ? investors?.find((i) => i.id === user.id) ?? null : null),
    [investors, user]
  );
  const match = useMemo(
    () => (p && myInvestorProfile ? matchStartupInvestor(p, myInvestorProfile) : null),
    [p, myInvestorProfile]
  );

  if (!p) {
    return (
      <div className="frame section">
        <Empty>
          Loyiha topilmadi. <Link to="/startaplar">Katalogga qaytish</Link>
        </Empty>
      </div>
    );
  }

  const request =
    user?.role === 'investor'
      ? cabinet.requests.find((r) => r.pid === p.id && ['pending', 'accepted'].includes(r.state))
      : undefined;
  const saved = cabinet.favorites.includes(p.id);
  const pdf = p.asset && (p.public_pdf || request?.state === 'accepted' || user?.role === 'admin' || user?.id === p.owner);

  function contact() {
    if (!user?.contact) {
      toast('Avval profil sozlamalarida aloqa manzilini kiriting.');
      return;
    }
    setModal({
      title: 'Asoschi bilan bog‘lanish',
      submit: 'So‘rov yuborish',
      content: (
        <>
          <p>So‘rov qabul qilinsa, {user.contact} manzili asoschiga ochiladi.</p>
          <label>
            Xabar
            <textarea name="message" minLength={20} maxLength={1000} required />
          </label>
        </>
      ),
      run: async (fd) => {
        await api('request', { pid: Number(id), message: fd.get('message') });
        await reload();
        toast('So‘rov yuborildi.');
      },
    });
  }

  return (
    <div className="frame section">
      <Link className="back" to="/startaplar">
        <ArrowLeft size={17} /> Katalogga qaytish
      </Link>
      <div className="detail-heading panel">
        <ProjectIcon category={p.category} />
        <div>
          <Heading title={p.title} description={p.summary} />
          <div className="flex flex-wrap gap-2">
            <Chip>{p.category}</Chip>
            <Chip>{p.stage}</Chip>
            <Chip>
              <MapPin size={13} /> {p.city}
            </Chip>
            {readiness && <Chip tone="emerald">Tayyorlik: {readiness.score}/100</Chip>}
          </div>
        </div>
      </div>

      <div className="detail-layout">
        <div className="stack">
          {(
            [
              ['Muammo', p.problem],
              ['Yechim', p.solution],
              ['Bozor va natijalar', p.market],
              ['Biznes model', p.business_model],
              ['Jamoa', p.team],
              ['Investitsiya rejasi', p.plan],
            ] as const
          ).map(
            ([label, text]) =>
              text && (
                <article key={label} className="panel body-panel">
                  <h2>{label}</h2>
                  <p className="whitespace-pre-wrap">{text}</p>
                </article>
              )
          )}
          {readiness && <ReadinessPanel readiness={readiness} />}
        </div>

        <aside className="panel stack detail-aside">
          <h2>Investitsiya</h2>
          <strong className="big-amount">{funding(p)}</strong>
          {match && (
            <div className="panel" style={{ background: '#0a1320' }}>
              <MatchPanel match={match} title="Sizning profilga mosligi" />
            </div>
          )}
          {!user && (
            <Link className="btn primary" to={'/kirish?return=' + encodeURIComponent('/startaplar/' + p.id)}>
              Asoschi bilan bog‘lanish <ArrowUpRight size={17} />
            </Link>
          )}
          {user?.role === 'investor' && !request && (
            <button className="btn primary" onClick={contact}>
              Asoschi bilan bog‘lanish <ArrowUpRight size={17} />
            </button>
          )}
          {request && <Chip tone={request.state === 'accepted' ? 'lime' : 'emerald'}>{status[request.state]}</Chip>}
          {request?.contact && (
            <>
              <p>Aloqa: {request.contact}</p>
              <Link className="btn primary" to={'/kabinet/chat?id=' + request.id}>
                Suhbatni ochish
              </Link>
            </>
          )}
          {pdf ? (
            <a className="btn ghost" href={'/api/pdf/' + p.id}>
              <ArrowDownToLine size={17} /> Taqdimot PDF
            </a>
          ) : p.asset ? (
            <p>PDF so‘rov qabul qilingach ochiladi.</p>
          ) : null}
          {p.demo && (
            <a className="btn ghost" href={p.demo} target="_blank" rel="noreferrer">
              Demo <ArrowUpRight size={17} />
            </a>
          )}
          <button
            className="btn ghost"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href);
                toast('Havola nusxalandi.');
              } catch {
                toast('Havolani brauzer manzil satridan nusxalang.');
              }
            }}
          >
            <Link2 size={17} /> Havolani nusxalash
          </button>
          {user?.role === 'investor' && (
            <button
              className="btn ghost"
              disabled={busy}
              aria-pressed={saved}
              onClick={async () => {
                setBusy(true);
                try {
                  await saveFavorite(p.id);
                } catch (err) {
                  toast(errorText(err));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
              {saved ? 'Saqlangan' : 'Saqlash'}
            </button>
          )}
          {user && (
            <button
              className="text-btn"
              onClick={() =>
                setModal({
                  title: 'Shikoyat yuborish',
                  submit: 'Yuborish',
                  content: (
                    <label>
                      Sabab
                      <textarea name="reason" minLength={5} maxLength={500} required />
                    </label>
                  ),
                  run: async (fd) => {
                    await api('report', { pid: p.id, reason: fd.get('reason') });
                    toast('Shikoyat qabul qilindi.');
                  },
                })
              }
            >
              Shikoyat yuborish
            </button>
          )}
        </aside>
      </div>
      {modal && <Modal spec={modal} close={() => setModal(null)} />}
    </div>
  );
}

export function returnAfterLogin(search: string) {
  const candidate = new URLSearchParams(search).get('return') ?? '';
  if (
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.includes('\\') ||
    [...candidate].some((c) => c.charCodeAt(0) <= 32) ||
    /^\/(kirish|royxatdan-otish)(\/|\?|$)/.test(candidate)
  )
    return '/kabinet';
  return candidate;
}

export function Auth({ register = false }: { register?: boolean }) {
  const { reload, regions, temporaryDemo } = useWorkspace();
  const { search } = useLocation();
  const query = new URLSearchParams(search);
  const returnPath = returnAfterLogin(search);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError('');
  }, [register]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api(register ? 'register' : 'login', Object.fromEntries(new FormData(e.currentTarget)));
      await reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="frame section">
      <div className="auth-grid">
        <div className="auth-copy">
          <div className="kicker">
            <Globe2 size={16} /> StartupHub UZ
          </div>
          <h2>Keyingi hamkorligingiz shu yerdan boshlanadi.</h2>
          <p>Loyiha yarating, tayyorlik balini oshiring yoki o‘zingizga mos startapni toping.</p>
        </div>
        <form className="panel stack auth-form" onSubmit={submit}>
          <Heading title={register ? 'Hisob yaratish' : 'Hisobga kirish'} />
          {register && (
            <>
              <label>
                Ism yoki tashkilot
                <input name="name" autoComplete="name" required minLength={2} maxLength={100} />
              </label>
              <div className="form-grid">
                <label>
                  Rol
                  <select name="role" defaultValue={query.get('role') === 'investor' ? 'investor' : 'founder'}>
                    <option value="founder">Startap asoschisi</option>
                    <option value="investor">Investor</option>
                  </select>
                </label>
                <label>
                  Hudud (ixtiyoriy)
                  <select name="city" defaultValue="">
                    <option value="">Tanlanmagan</option>
                    {regions.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          )}
          <label>
            Email
            {register && temporaryDemo && <small>Faqat @example.test manzili, taxallus va sinov parolidan foydalaning.</small>}
            <input name="email" type="email" autoComplete="email" required maxLength={180} />
          </label>
          <label>
            Parol
            <input
              name="password"
              type="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              required
              minLength={8}
              maxLength={128}
            />
          </label>
          <ErrorLine text={error} />
          <button className="btn primary" disabled={busy}>
            {busy ? 'Kuting…' : register ? 'Ro‘yxatdan o‘tish' : 'Kirish'} <ArrowRight size={17} />
          </button>
          <p>
            {register ? 'Hisobingiz bormi?' : 'Hisobingiz yo‘qmi?'}{' '}
            <Link
              className="text-btn"
              to={(register ? '/kirish' : '/royxatdan-otish') + '?return=' + encodeURIComponent(returnPath)}
            >
              {register ? 'Kirish' : 'Hisob yaratish'}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
