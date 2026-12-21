import { Component, createContext, memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ErrorInfo, FormEvent, ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  Building2,
  CheckCircle2,
  Code2,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  Leaf,
  MinusCircle,
  Rocket,
  Sparkles,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, errorText, funding } from './data';
import type { Bootstrap, Cabinet, Project } from './data';
import { evaluateReadiness } from './intelligence';
import type { MatchResult, ReadinessResult } from './intelligence';

export interface Workspace extends Bootstrap {
  cabinet: Cabinet;
  reload: () => Promise<void>;
  toast: (text: string) => void;
  saveFavorite: (id: number) => Promise<void>;
}

export const Context = createContext<Workspace | null>(null);

export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error('Workspace missing');
  return value;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Kutilmagan interfeys xatosi.' };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="frame section">
          <div className="panel stack">
            <div className="flex items-center gap-3">
              <AlertTriangle size={24} className="text-amber-400" />
              <h1>Sahifani ko‘rsatishda xatolik yuz berdi</h1>
            </div>
            <p>{this.state.message}</p>
            <div className="flex flex-wrap gap-3">
              <button className="btn primary" onClick={() => window.location.reload()}>
                Sahifani yangilash
              </button>
              <button
                className="btn ghost"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                }}
              >
                Qayta urinish
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function Heading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="page-heading flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty panel">
      <Sparkles size={22} />
      <div>{children}</div>
    </div>
  );
}

export function ErrorLine({ text }: { text: string }) {
  return text ? (
    <p className="error" role="alert">
      {text}
    </p>
  ) : null;
}

export function Chip({ children, tone }: { children: ReactNode; tone?: 'emerald' | 'lime' | 'warn' | 'danger' }) {
  return <span className={'chip' + (tone ? ' ' + tone : '')}>{children}</span>;
}

const categoryIcons = {
  AgroTech: Leaf,
  EdTech: GraduationCap,
  FinTech: Building2,
  HealthTech: HeartPulse,
  AI: Sparkles,
  SaaS: Code2,
};

export function ProjectIcon({ category }: { category: string }) {
  const Icon = categoryIcons[category as keyof typeof categoryIcons] ?? Rocket;
  return (
    <div className={'tile-icon ' + category}>
      <Icon size={21} />
    </div>
  );
}

export const ProjectCard = memo(function ProjectCard({
  project,
  matchScore,
  showReadiness = false,
}: {
  project: Project;
  matchScore?: number;
  showReadiness?: boolean;
}) {
  const { user, cabinet, saveFavorite, toast } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const saved = cabinet.favorites.includes(project.id);
  const readiness = useMemo(() => (showReadiness ? evaluateReadiness(project).score : null), [project, showReadiness]);

  return (
    <article className="project-card panel">
      <div className="flex items-start justify-between gap-3">
        <ProjectIcon category={project.category} />
        <div className="flex items-center gap-2">
          {typeof matchScore === 'number' && (
            <Chip tone={matchScore >= 70 ? 'lime' : matchScore >= 45 ? 'emerald' : undefined}>{matchScore}% mos</Chip>
          )}
          {readiness !== null && <Chip tone="emerald">{readiness}/100 ball</Chip>}
          {user?.role === 'investor' && (
            <button
              className={'icon-btn ' + (saved ? 'selected' : '')}
              disabled={busy}
              aria-pressed={saved}
              aria-label={saved ? 'Saqlanganlardan olish' : 'Loyihani saqlash'}
              onClick={async () => {
                setBusy(true);
                try {
                  await saveFavorite(project.id);
                } catch (error) {
                  toast(errorText(error));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip>{project.category}</Chip>
        <Chip>{project.stage}</Chip>
        {project.asset && <Chip tone="emerald">PDF</Chip>}
      </div>
      <div>
        <h3>
          <Link to={'/startaplar/' + project.id}>{project.title}</Link>
        </h3>
        <p>{project.summary}</p>
      </div>
      <div className="card-end flex items-center justify-between gap-3">
        <div>
          <small>{project.city}</small>
          <strong>{funding(project)}</strong>
        </div>
        <Link className="icon-btn" aria-label={project.title + ' tafsilotlari'} to={'/startaplar/' + project.id}>
          <ArrowUpRight size={18} />
        </Link>
      </div>
    </article>
  );
});

export function ScoreRing({ score, max = 100, label }: { score: number; max?: number; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round((score / max) * 100)));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;
  return (
    <div className="score-ring" role="img" aria-label={`${label}: ${score} / ${max}`}>
      <svg width="112" height="112" viewBox="0 0 112 112">
        <circle cx="56" cy="56" r={radius} fill="none" stroke="#1b2b40" strokeWidth="9" />
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke={pct >= 75 ? '#b5f878' : pct >= 50 ? '#34d399' : '#fbbf24'}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="score-ring-val">
        <strong>{score}</strong>
        <small>/ {max}</small>
      </div>
    </div>
  );
}

export function ReadinessPanel({
  readiness,
  editProjectId,
}: {
  readiness: ReadinessResult;
  editProjectId?: number;
}) {
  return (
    <section className="panel glass stack" aria-label="Startap tayyorlik bahosi">
      <div className="score-ring-wrap">
        <ScoreRing score={readiness.score} label="Tayyorlik bali" />
        <div className="stack" style={{ gap: 6, flex: 1, minWidth: 200 }}>
          <div className="flex flex-wrap items-center gap-2">
            <h2>Investitsiyaga tayyorlik bahosi</h2>
            <Chip tone={readiness.score >= 75 ? 'lime' : readiness.score >= 50 ? 'emerald' : 'warn'}>
              {readiness.level}
            </Chip>
          </div>
          <p>6 mezon, jami 100 ball. Matnlar hajmi, bosqich va biriktirilgan materiallar hisobga olinadi.</p>
        </div>
      </div>

      <div className="dash-cards-2">
        {readiness.criteria.map((c) => {
          const pct = Math.round((c.score / c.maxScore) * 100);
          return (
            <div key={c.key} className="bar-row">
              <div className="bar-row-head">
                <strong>{c.label}</strong>
                <span>
                  {c.score} / {c.maxScore}
                </span>
              </div>
              <div className="progress-track">
                <div
                  className={'progress-fill' + (pct < 40 ? ' danger' : pct < 75 ? ' warn' : '')}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <small>{c.detail}</small>
            </div>
          );
        })}
      </div>

      {readiness.recommendations.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <h3>Ballni oshirish bo‘yicha tavsiyalar</h3>
          <div className="stack" style={{ gap: 8 }}>
            {readiness.recommendations.slice(0, 4).map((rec) => (
              <div
                key={rec.criterion}
                className="flex flex-wrap items-center justify-between gap-2"
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: '#0a1320',
                  border: '1px solid var(--line)',
                }}
              >
                <div style={{ flex: 1, minWidth: 200 }}>
                  <strong style={{ fontSize: 13 }}>{rec.criterion}</strong>
                  <p style={{ fontSize: 13 }}>{rec.tip}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Chip tone="lime">+{rec.gain} ball</Chip>
                  {editProjectId && (
                    <Link className="btn ghost sm" to={`/kabinet/loyihalar/${editProjectId}?qadam=${rec.stepIndex}`}>
                      Tuzatish
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="disclaimer-note">{readiness.disclaimer}</p>
    </section>
  );
}

export function MatchPanel({ match, title }: { match: MatchResult; title?: string }) {
  const statusIcon = {
    match: <CheckCircle2 size={15} className="text-emerald-400" />,
    partial: <Sparkles size={15} className="text-amber-300" />,
    mismatch: <MinusCircle size={15} className="text-rose-400" />,
    missing: <HelpCircle size={15} className="text-slate-400" />,
  };

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{title || 'Moslik tahlili'}</strong>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={match.score >= 70 ? 'lime' : match.score >= 45 ? 'emerald' : 'warn'}>
            {match.score}% · {match.summary}
          </Chip>
          {match.missingCount > 0 && <Chip>{match.missingCount} ta mezon kiritilmagan</Chip>}
        </div>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <small>Baholangan mezonlar vazni {match.knownWeight}/100. Ma’lumot yetishmagan mezonlar 0 ball oladi.</small>
        {match.factors.map((f) => {
          const pct = Math.round((f.score / f.weight) * 100);
          return (
            <div key={f.key} className="bar-row">
              <div className="bar-row-head">
                <span className="flex items-center gap-1.5">
                  {statusIcon[f.status]}
                  <strong>{f.label}</strong>
                </span>
                <span>
                  {f.score} / {f.weight}%
                </span>
              </div>
              <div className="progress-track">
                <div
                  className={'progress-fill' + (f.status === 'missing' || f.status === 'mismatch' ? ' danger' : f.status === 'partial' ? ' warn' : '')}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <small>{f.detail}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DistributionChart({
  title,
  items,
  emptyText = 'Ma’lumot yo‘q.',
}: {
  title: string;
  items: { label: string; value: number; hint?: string }[];
  emptyText?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <article className="panel stack">
      <h3>{title}</h3>
      {items.length === 0 ? (
        <p>{emptyText}</p>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {items.map((item) => (
            <div key={item.label} className="bar-row">
              <div className="bar-row-head">
                <span>{item.label}</span>
                <strong>
                  {item.value}
                  {item.hint ? ` (${item.hint})` : ''}
                </strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${Math.round((item.value / max) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export interface ModalSpec {
  title: string;
  content?: ReactNode;
  submit: string;
  run: (data: FormData) => Promise<unknown>;
}

export function Modal({ spec, close }: { spec: ModalSpec; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await spec.run(new FormData(e.currentTarget));
      close();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} onCancel={close} className="modal">
      <form onSubmit={submit} className="stack">
        <div className="flex items-center justify-between gap-3">
          <h2>{spec.title}</h2>
          <button className="icon-btn" type="button" aria-label="Yopish" onClick={close}>
            <X size={18} />
          </button>
        </div>
        {spec.content}
        <ErrorLine text={error} />
        <button className="btn primary" disabled={busy}>
          {busy ? 'Bajarilmoqda…' : spec.submit}
        </button>
      </form>
    </dialog>
  );
}

export function useRemote<T>(path: string | null) {
  const [result, setResult] = useState<{ path: string; data: T } | null>(null);
  const [failure, setFailure] = useState<{ path: string; text: string } | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, undefined, controller.signal)
      .then((data) => {
        setFailure(null);
        setResult({ path, data });
      })
      .catch((err) => {
        if (!controller.signal.aborted) setFailure({ path, text: errorText(err) });
      });
    return () => controller.abort();
  }, [path, revision]);

  return {
    data: path === result?.path ? result.data : null,
    error: path === failure?.path ? failure.text : '',
    refresh: () => setRevision((n) => n + 1),
  };
}
