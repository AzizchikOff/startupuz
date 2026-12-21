import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Bell, Command, Layers3, LogOut, Menu, X } from 'lucide-react';
import { api, errorText } from './data';
import type { Bootstrap, Cabinet, Notice } from './data';
import { Context, Empty, ErrorBoundary, ErrorLine } from './ui';
import { Auth, Catalog, Detail, Home, Investors, returnAfterLogin } from './public';
import './style.css';

const Dashboard = lazy(() => import('./dashboard'));
const emptyCabinet: Cabinet = { mine: [], favorites: [], requests: [], notices: [] };

function Brand() {
  return (
    <Link to="/" className="brand">
      <span>
        <Command size={20} />
      </span>
      <strong>StartupHub</strong>
      <small>UZ 5.0</small>
    </Link>
  );
}

function App() {
  const [boot, setBoot] = useState<Bootstrap | null>(null);
  const [cabinet, setCabinet] = useState<Cabinet>(emptyCabinet);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const navigate = useNavigate();
  const location = useLocation();

  const reload = useCallback(async () => {
    const data = await api<Bootstrap>('bootstrap');
    const next = data.user ? await api<Cabinet>('cabinet') : emptyCabinet;
    setBoot(data);
    setCabinet(next);
    setError('');
    setLoading(false);
  }, []);

  useEffect(() => {
    reload().catch((err) => {
      setError(errorText(err));
      setLoading(false);
    });
  }, [reload]);

  useEffect(() => {
    setOpen(false);
    if (!location.hash) {
      window.scrollTo(0, 0);
      return;
    }
    if (!loading) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  }, [location.pathname, location.hash, loading]);

  useEffect(() => {
    if (!boot?.user) return;
    let stopped = false;
    let inflight = false;

    const pollNotices = () => {
      if (document.hidden || inflight) return;
      inflight = true;
      api<Notice[]>('notices')
        .then((notices) => {
          if (!stopped) {
            setCabinet((c) => {
              if (c.notices.length === notices.length && c.notices[0]?.id === notices[0]?.id && c.notices.every((n, i) => n.seen === notices[i]?.seen)) {
                return c;
              }
              return { ...c, notices };
            });
          }
        })
        .catch(() => {})
        .finally(() => {
          inflight = false;
        });
    };

    const onVisibility = () => {
      if (!document.hidden) pollNotices();
    };

    const interval = setInterval(pollNotices, 10000);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [boot?.user?.id]);

  const toast = useCallback((text: string) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), 3500);
  }, []);

  const saveFavorite = useCallback(
    async (id: number) => {
      const enabled = !cabinet.favorites.includes(id);
      await api('favorite', { pid: id, enabled });
      setCabinet((c) => ({
        ...c,
        favorites: enabled ? [...new Set([...c.favorites, id])] : c.favorites.filter((x) => x !== id),
      }));
      toast(enabled ? 'Loyiha saqlandi.' : 'Loyiha saqlanganlardan olindi.');
    },
    [cabinet.favorites, toast]
  );

  useEffect(() => {
    const path = location.pathname;
    const labels: Record<string, string> = {
      '/': 'Startaplar va investorlar ekotizimi', '/startaplar': 'Startaplar katalogi',
      '/investorlar': 'Investorlar katalogi', '/kirish': 'Kirish', '/royxatdan-otish': 'Ro‘yxatdan o‘tish',
      '/admin': 'Analitika va moderatsiya',
    };
    const title = labels[path] ?? (path.startsWith('/kabinet') ? 'Shaxsiy kabinet'
      : boot?.projects.find(p => path === '/startaplar/' + p.id)?.title ?? 'StartupHub UZ');
    document.title = title === 'StartupHub UZ' ? title : title + ' · StartupHub UZ';
  }, [location.pathname, boot?.projects]);

  const user = boot?.user;
  const unread = cabinet.notices.filter((n) => !n.seen).length;
  const dashboard = user?.role === 'admin' ? '/admin' : '/kabinet';
  const afterLogin = location.search.includes('return=') ? returnAfterLogin(location.search) : dashboard;

  const workspaceValue = useMemo(
    () => (boot ? { ...boot, cabinet, reload, toast, saveFavorite } : null),
    [boot, cabinet, reload, toast, saveFavorite]
  );

  return (
    <>
      <a className="skip" href="#main">
        Kontentga o‘tish
      </a>
      <header className="site-header">
        <div className="frame nav-bar">
          <Brand />
          <button
            className="icon-btn nav-toggle"
            aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
            aria-controls="navigation"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <nav id="navigation" aria-label="Asosiy navigatsiya" className={open ? 'open' : ''}>
            <NavLink to="/startaplar">Startaplar</NavLink>
            <NavLink to="/investorlar">Investorlar</NavLink>
            {user ? <NavLink to={dashboard}>Kabinet</NavLink> : <Link to="/#qanday">Qanday ishlaydi</Link>}
          </nav>
          <div className="nav-actions">
            {user ? (
              <>
                <Link
                  to="/kabinet/bildirishnomalar"
                  className="icon-btn"
                  aria-label={'Bildirishnomalar: ' + unread}
                >
                  <Bell size={17} />
                  {unread > 0 && <sup>{unread}</sup>}
                </Link>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Chiqish"
                  onClick={async () => {
                    try {
                      await api('logout', {});
                      await reload();
                      navigate('/');
                    } catch (err) {
                      toast(errorText(err));
                    }
                  }}
                >
                  <LogOut size={17} />
                </button>
              </>
            ) : (
              <>
                <Link className="btn quiet" to="/kirish">
                  Kirish
                </Link>
                <Link className="btn primary nav-join" to="/royxatdan-otish">
                  Ro‘yxatdan o‘tish <ArrowUpRight size={17} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {boot?.temporaryDemo && <p role="note" className="frame demo-note">Vaqtinchalik demo. Ma’lumotlar o‘chib ketishi mumkin. Shaxsiy ma’lumot yoki maxfiy hujjat kiritmang.</p>}
        <ErrorBoundary>
          {error ? (
            <div className="frame section">
              <Empty>
                <ErrorLine text={error} />
                <button
                  className="btn primary sm"
                  onClick={() => {
                    setError('');
                    setLoading(true);
                    reload().catch((err) => {
                      setError(errorText(err));
                      setLoading(false);
                    });
                  }}
                >
                  Qayta urinish
                </button>
              </Empty>
            </div>
          ) : loading || !workspaceValue ? (
            <div className="frame section">
              <p>Serverga ulanmoqda. Dastlabki yuklanish bir daqiqadan ko‘proq davom etishi mumkin.</p>
              <div className="skeleton" role="status" aria-label="Yuklanmoqda" />
            </div>
          ) : (
            <Context.Provider value={workspaceValue}>
              <Suspense
                fallback={
                  <div className="frame section">
                    <div className="skeleton" role="status" aria-label="Yuklanmoqda" />
                  </div>
                }
              >
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/startaplar" element={<Catalog />} />
                  <Route path="/startaplar/:id" element={<Detail />} />
                  <Route path="/investorlar" element={<Investors />} />
                  <Route path="/kirish" element={user ? <Navigate to={afterLogin} replace /> : <Auth />} />
                  <Route
                    path="/royxatdan-otish"
                    element={user ? <Navigate to={afterLogin} replace /> : <Auth register />}
                  />
                  <Route
                    path="/kabinet/*"
                    element={
                      user ? (
                        <Dashboard />
                      ) : (
                        <Navigate
                          replace
                          to={'/kirish?return=' + encodeURIComponent(location.pathname + location.search)}
                        />
                      )
                    }
                  />
                  <Route
                    path="/admin"
                    element={user?.role === 'admin' ? <Dashboard /> : <Navigate to={user ? '/kabinet' : '/kirish'} replace />}
                  />
                  <Route
                    path="*"
                    element={
                      <div className="frame section">
                        <Empty>
                          Sahifa topilmadi. <Link to="/">Bosh sahifa</Link>
                        </Empty>
                      </div>
                    }
                  />
                </Routes>
              </Suspense>
            </Context.Provider>
          )}
        </ErrorBoundary>
      </main>
      <footer>
        <div className="frame footer-row">
          <Brand />
          <span>
            <Layers3 size={16} /> O‘zbekiston startaplari va investorlari · Startup OS
          </span>
          <Link to="/startaplar">
            Startaplar katalogi <ArrowUpRight size={16} />
          </Link>
        </div>
      </footer>
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
