import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Paperclip } from 'lucide-react';
import { api, errorText, money } from './data';
import { evaluateReadiness } from './intelligence';
import { Chip, Empty, ErrorLine, Heading, ReadinessPanel, useWorkspace } from './ui';

const steps = ['Asosiy ma’lumot', 'Muammo va yechim', 'Jamoa va mablag‘', 'Materiallar', 'Oldindan ko‘rish'];
const limits = {
  title: 80,
  summary: 160,
  city: 80,
  problem: 2000,
  solution: 2000,
  market: 2000,
  business_model: 2000,
  team: 1000,
  plan: 2000,
  demo: 500,
};
const labels = {
  title: 'Loyiha nomi',
  summary: 'Qisqa tavsif',
  city: 'Hudud',
  problem: 'Muammo',
  solution: 'Yechim',
  market: 'Bozor va natijalar',
  business_model: 'Biznes model (daromad manbalari)',
  team: 'Jamoa va rollar',
  plan: 'Mablag‘dan foydalanish rejasi',
  demo: 'Demo havolasi (HTTPS)',
};

type Field = keyof typeof limits;
type Draft = Record<Field, string> & {
  category: string;
  stage: string;
  currency: 'USD' | 'UZS';
  funding: boolean;
  amount: string;
  asset: string;
  public_pdf: boolean;
};

export default function Editor({ id }: { id: number | null }) {
  const { cabinet, categories, stages, regions, reload, toast } = useWorkspace();
  const [searchParams] = useSearchParams();
  const p = cabinet.mine.find((item) => item.id === id);

  const [draft, setDraft] = useState<Draft>(() => ({
    title: p?.title ?? '',
    summary: p?.summary ?? '',
    city: p?.city ?? '',
    problem: p?.problem ?? '',
    solution: p?.solution ?? '',
    market: p?.market ?? '',
    business_model: p?.business_model ?? '',
    team: p?.team ?? '',
    plan: p?.plan ?? '',
    demo: p?.demo ?? '',
    category: p?.category ?? '',
    stage: p?.stage ?? '',
    currency: p?.currency ?? 'USD',
    funding: p?.funding ?? false,
    amount: p?.amount != null ? String(p.amount) : '',
    asset: typeof p?.asset === 'string' ? p.asset : '',
    public_pdf: p?.public_pdf ?? false,
  }));

  const initialStep = (() => {
    const q = searchParams.get('qadam');
    if (q !== null && /^[0-4]$/.test(q)) return Number(q);
    return p?.step ?? 0;
  })();

  const [step, setStep] = useState(initialStep);
  const [currentId, setCurrentId] = useState(id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [invalid, setInvalid] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const upload = useRef<{ cancel: () => void } | null>(null);
  const navigate = useNavigate();

  useEffect(() => () => upload.current?.cancel(), []);
  useEffect(() => {
    if (invalid) form.current?.querySelector<HTMLElement>('[name="' + invalid + '"]')?.focus();
  }, [invalid, step]);

  const liveReadiness = useMemo(
    () =>
      evaluateReadiness({
        problem: draft.problem,
        solution: draft.solution,
        stage: draft.stage,
        demo: draft.demo,
        business_model: draft.business_model,
        plan: draft.plan,
        funding: draft.funding,
        amount: draft.amount ? Number(draft.amount) : null,
        team: draft.team,
        market: draft.market,
        asset: draft.asset || undefined,
      }),
    [draft]
  );

  if ((id && !p) || (p && !['draft', 'changes', 'published', 'archived'].includes(p.state))) {
    return (
      <Empty>
        Bu loyihani hozir tahrirlab bo‘lmaydi. <Link to="/kabinet/loyihalar">Loyihalarim</Link>
      </Empty>
    );
  }

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setSaved(false);
    if (key === invalid) {
      setInvalid('');
      setError('');
    }
  }

  function check(index: number): [string, string] | null {
    const need: Partial<Record<Field, number>> =
      index === 0 ? { title: 3, summary: 20, city: 2 } : index === 1 ? { problem: 30, solution: 30 } : index === 2 ? { team: 3 } : {};
    if (index === 0 && !draft.category) return ['category', 'Yo‘nalishni tanlang.'];
    if (index === 0 && !draft.stage) return ['stage', 'Bosqichni tanlang.'];
    for (const [k, length] of Object.entries(need)) {
      if (draft[k as Field].trim().length < length) {
        return [k, labels[k as Field] + ' kamida ' + length + ' belgi bo‘lsin.'];
      }
    }
    if (index === 2 && draft.funding && (!/^\d{1,12}$/.test(draft.amount.trim()) || Number(draft.amount.trim()) < 1)) {
      return ['amount', 'Musbat butun summa kiriting.'];
    }
    if (index === 3 && draft.demo) {
      try {
        const url = new URL(draft.demo);
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
      } catch {
        return ['demo', 'To‘g‘ri HTTPS havola kiriting.'];
      }
    }
    return null;
  }

  function validate(index: number) {
    const result = check(index);
    if (!result) return true;
    setInvalid(result[0]);
    setError(result[1]);
    setStep(index);
    return false;
  }

  async function save(submitFlag: boolean) {
    if (busy || progress !== null) return;
    setError('');
    setInvalid('');
    if (submitFlag && ![0, 1, 2, 3].every(validate)) return;
    setBusy(true);
    try {
      const result = await api<{ id: number }>('save', { ...draft, id: currentId, step, submit: submitFlag });
      setCurrentId(result.id);
      await reload();
      if (submitFlag) {
        toast('Loyiha tekshiruvga yuborildi.');
        navigate('/kabinet/loyihalar');
      } else {
        setSaved(true);
        if (!id) navigate('/kabinet/loyihalar/' + result.id, { replace: true });
        toast('Qoralama saqlandi.');
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  function attach(file: File) {
    setError('');
    if (!/\.pdf$/i.test(file.name) || file.size > 20 * 1024 * 1024) {
      setError('20 MB gacha PDF fayl tanlang.');
      return;
    }
    const reader = new FileReader();
    const xhr = new XMLHttpRequest();
    setProgress(0);
    function finish(message?: string) {
      upload.current = null;
      setProgress(null);
      if (message) setError(message);
    }
    upload.current = {
      cancel: () => {
        if (reader.readyState === 1) reader.abort();
        else xhr.abort();
      },
    };
    reader.onabort = () => finish('Yuklash bekor qilindi.');
    reader.onerror = () => finish('Faylni o‘qib bo‘lmadi.');
    reader.onload = () => {
      xhr.open('POST', '/api/upload');
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        let parsed: { asset?: string; error?: string } | null = null;
        try {
          parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          parsed = null;
        }
        if (xhr.status === 200 && parsed?.asset) {
          change('asset', parsed.asset);
          finish();
          toast('PDF yuklandi.');
        } else {
          finish(parsed?.error || `Yuklashda xato (${xhr.status}).`);
        }
      };
      xhr.onerror = () => finish('Ulanish uzildi. Qayta urinib ko‘ring.');
      xhr.onabort = () => finish('Yuklash bekor qilindi.');
      xhr.send(JSON.stringify({ data: String(reader.result).split(',')[1] }));
    };
    reader.readAsDataURL(file);
  }

  const field = (name: Field, multi = false, listId?: string) => (
    <label>
      {labels[name]}
      {multi ? (
        <textarea
          name={name}
          maxLength={limits[name]}
          value={draft[name]}
          aria-invalid={invalid === name}
          onChange={(e) => change(name, e.target.value)}
        />
      ) : (
        <input
          name={name}
          list={listId}
          maxLength={limits[name]}
          value={draft[name]}
          aria-invalid={invalid === name}
          onChange={(e) => change(name, e.target.value)}
        />
      )}
    </label>
  );

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step === 4) save(true);
  }

  return (
    <>
      <Heading
        title={id ? 'Loyihani tahrirlash' : 'Yangi loyiha'}
        description="Loyihani qoralama saqlang yoki tayyor bo‘lganda tekshiruvga yuboring."
        action={<Chip tone={liveReadiness.score >= 75 ? 'lime' : 'emerald'}>Tayyorlik: {liveReadiness.score}/100</Chip>}
      />
      {p?.reason && (
        <div className="panel" style={{ borderColor: 'rgba(251, 191, 36, 0.4)' }}>
          <strong>Moderator izohi</strong>
          <p>{p.reason}</p>
        </div>
      )}
      <ol className="step-track">
        {steps.map((name, index) => (
          <li key={name} aria-current={index === step ? 'step' : undefined}>
            <button
              type="button"
              className="flex items-center gap-2 text-left w-full"
              style={{ background: 'transparent', border: 'none', color: 'inherit', padding: 0 }}
              onClick={() => {
                if (index <= step) {
                  setStep(index);
                  setError('');
                  setInvalid('');
                  return;
                }
                for (let i = step; i < index; i++) {
                  if (!validate(i)) return;
                }
                setStep(index);
                setError('');
                setInvalid('');
              }}
            >
              <span>{index < step ? <Check size={14} /> : index + 1}</span>
              {name}
            </button>
          </li>
        ))}
      </ol>

      <form ref={form} onSubmit={submit} className="panel stack editor" noValidate>
        <h2>{steps[step]}</h2>
        {step === 0 && (
          <>
            {field('title')}
            {field('summary', true)}
            <div className="form-grid">
              <label>
                Yo‘nalish
                <select name="category" value={draft.category} onChange={(e) => change('category', e.target.value)}>
                  <option value="">Tanlang</option>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Bosqich
                <select name="stage" value={draft.stage} onChange={(e) => change('stage', e.target.value)}>
                  <option value="">Tanlang</option>
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            {field('city', false, 'uz-regions')}
            <datalist id="uz-regions">
              {regions.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </>
        )}
        {step === 1 && (
          <>
            {field('problem', true)}
            {field('solution', true)}
            {field('market', true)}
          </>
        )}
        {step === 2 && (
          <>
            {field('team', true)}
            {field('business_model', true)}
            <label className="check">
              <input type="checkbox" checked={draft.funding} onChange={(e) => change('funding', e.target.checked)} />
              Investitsiya izlayapmiz
            </label>
            {draft.funding && (
              <div className="form-grid">
                <label>
                  Summa
                  <input
                    name="amount"
                    type="number"
                    min="1"
                    max="999999999999"
                    value={draft.amount}
                    onChange={(e) => change('amount', e.target.value)}
                  />
                </label>
                <label>
                  Valyuta
                  <select value={draft.currency} onChange={(e) => change('currency', e.target.value as 'USD' | 'UZS')}>
                    <option>USD</option>
                    <option>UZS</option>
                  </select>
                </label>
              </div>
            )}
            {field('plan', true)}
          </>
        )}
        {step === 3 && (
          <>
            {field('demo')}
            <label>
              <span className="flex items-center gap-2">
                <Paperclip size={16} /> Pitch deck PDF · 20 MB gacha · hisob uchun jami 60 MB
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={progress !== null}
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  if (file) attach(file);
                  e.currentTarget.value = '';
                }}
              />
            </label>
            {progress !== null && (
              <div className="stack">
                <progress max={100} value={progress} />
                <button className="btn ghost" type="button" onClick={() => upload.current?.cancel()}>
                  Bekor qilish
                </button>
              </div>
            )}
            {draft.asset && (
              <div className="flex flex-wrap items-center gap-3">
                <Chip tone="emerald">PDF biriktirilgan</Chip>
                <button className="text-btn" type="button" onClick={() => change('asset', '')}>
                  Olib tashlash
                </button>
              </div>
            )}
            <label className="check">
              <input type="checkbox" checked={draft.public_pdf} onChange={(e) => change('public_pdf', e.target.checked)} />
              PDF hammaga ochiq bo‘lsin
            </label>
          </>
        )}
        {step === 4 && (
          <div className="stack">
            <article className="preview stack">
              <div className="flex flex-wrap gap-2">
                {draft.category && <Chip>{draft.category}</Chip>}
                {draft.stage && <Chip>{draft.stage}</Chip>}
                {draft.city && <Chip>{draft.city}</Chip>}
              </div>
              <h3>{draft.title || 'Nomsiz loyiha'}</h3>
              {draft.summary && <p>{draft.summary}</p>}
              <strong>
                {draft.funding && draft.amount
                  ? money(Number(draft.amount), draft.currency)
                  : 'Investitsiya izlamayapti'}
              </strong>
              {(['problem', 'solution', 'market', 'business_model', 'team', 'plan', 'demo'] as const).map(
                (k) =>
                  draft[k] && (
                    <div key={k}>
                      <h3>{labels[k]}</h3>
                      <p className="whitespace-pre-wrap">{draft[k]}</p>
                    </div>
                  )
              )}
              {draft.asset && <Chip tone="emerald">PDF biriktirilgan</Chip>}
            </article>
            <ReadinessPanel readiness={liveReadiness} />
          </div>
        )}
        <ErrorLine text={error} />
        <div className="flex flex-wrap gap-2">
          {step > 0 && (
            <button
              className="btn ghost"
              type="button"
              onClick={() => {
                setStep(step - 1);
                setError('');
                setInvalid('');
              }}
            >
              <ArrowLeft size={17} /> Orqaga
            </button>
          )}
          <button className="btn ghost" type="button" disabled={busy || progress !== null} onClick={() => save(false)}>
            {busy ? 'Saqlanmoqda…' : 'Qoralama saqlash'}
          </button>
          {step < 4 ? (
            <button
              className="btn primary"
              type="button"
              disabled={busy || progress !== null}
              onClick={() => {
                if (validate(step)) {
                  setStep(step + 1);
                  setError('');
                  setInvalid('');
                }
              }}
            >
              Keyingisi <ArrowRight size={17} />
            </button>
          ) : (
            <button className="btn primary" disabled={busy || progress !== null}>
              Tekshiruvga yuborish <ArrowRight size={17} />
            </button>
          )}
        </div>
        {saved && <p role="status">Qoralama saqlandi.</p>}
      </form>
    </>
  );
}
