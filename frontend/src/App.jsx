import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronLeft, LogOut, Menu, Plus, ShieldCheck, Sparkles, X } from 'lucide-react';
import { api, hasSessionHint, setSessionHint } from './api.js';
import ResumePaper from './components/ResumePaper.jsx';
import { MiniResume, SiteFooter, iconFor, sampleResume } from './components/sharedUi.jsx';
import { createBlankResume, normalizeResumeData, resolvePurpose, RESUME_PURPOSES, TEMPLATES } from './utils/resumeModel.js';

const ResumeWizard = lazy(() => import('./components/ResumeWizard.jsx'));
const Dashboard = lazy(() => import('./components/WorkspaceViews.jsx').then((m) => ({ default: m.Dashboard })));
const Categories = lazy(() => import('./components/WorkspaceViews.jsx').then((m) => ({ default: m.Categories })));
const TemplateGallery = lazy(() => import('./components/WorkspaceViews.jsx').then((m) => ({ default: m.TemplateGallery })));
const Assistant = lazy(() => import('./components/WorkspaceViews.jsx').then((m) => ({ default: m.Assistant })));
const Profile = lazy(() => import('./components/WorkspaceViews.jsx').then((m) => ({ default: m.Profile })));
const SettingsPage = lazy(() => import('./components/WorkspaceViews.jsx').then((m) => ({ default: m.SettingsPage })));
const HelpPage = lazy(() => import('./components/WorkspaceViews.jsx').then((m) => ({ default: m.HelpPage })));

const categories = RESUME_PURPOSES.map((p) => [p.title, p.description, p.icon, p.id]);
const templates = TEMPLATES;
const blankResume = (purposeOrCategory = 'custom') => createBlankResume(purposeOrCategory);
const NAV_FOR_SCREEN = {
  dashboard: 'Overview',
  categories: 'Create Resume',
  templates: 'Templates',
  assistant: 'AI Assistant',
  profile: 'Profile',
  settings: 'Settings',
  help: 'Help & Support',
};

function App() {
  const [user, setUser] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(false);
  const [resumesError, setResumesError] = useState('');
  const [screen, setScreen] = useState('home');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    acceptedTerms: false,
  });
  const [step, setStep] = useState(1);
  const [activeNav, setActiveNav] = useState('Overview');
  const [profileName, setProfileName] = useState('');
  const [selectedPurpose, setSelectedPurpose] = useState('student');
  const [selectedTemplateId, setSelectedTemplateId] = useState('student');
  const [isCreatingFlow, setIsCreatingFlow] = useState(false);

  const toastTimer = useRef(null);
  const authEpoch = useRef(0);

  const toast = useCallback((msg, bad = false) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setNotice(msg);
    setError(bad ? 'bad' : '');
    toastTimer.current = setTimeout(() => {
      setNotice('');
      setError('');
    }, bad ? 6000 : 3400);
  }, []);

  const navigate = useCallback((s, navLabel = null) => {
    setScreen(s);
    if (navLabel || NAV_FOR_SCREEN[s]) setActiveNav(navLabel || NAV_FOR_SCREEN[s]);
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadResumes = useCallback(async () => {
    const epoch = authEpoch.current;
    setResumesLoading(true);
    setResumesError('');
    try {
      const list = await api.resumes();
      if (epoch !== authEpoch.current) return [];
      setResumes(list || []);
      return list || [];
    } catch (err) {
      if (epoch === authEpoch.current) {
        setResumesError(err?.message || 'Unable to load your resumes right now.');
      }
      return [];
    } finally {
      if (epoch === authEpoch.current) setResumesLoading(false);
    }
  }, []);

  const refresh = useCallback(
    async (nextScreen = null, throwOnError = false) => {
      const epoch = ++authEpoch.current;
      try {
        const shouldParallelize = hasSessionHint();
        let parallelError = '';
        const mePromise = api.me();
        const resumesPromise = shouldParallelize
          ? api.resumes().catch((err) => {
              parallelError = err?.message || 'Unable to load your resumes right now.';
              return [];
            })
          : null;

        if (resumesPromise) {
          setResumesLoading(true);
          setResumesError('');
        }

        const u = await mePromise;
        if (epoch !== authEpoch.current) return;

        setSessionHint(true);
        setUser(u);
        setProfileName(u.name || '');

        setScreen((prev) => {
          const target =
            nextScreen || (['home', 'login', 'signup'].includes(prev) ? 'dashboard' : null);
          if (target) {
            if (NAV_FOR_SCREEN[target]) setActiveNav(NAV_FOR_SCREEN[target]);
            return target;
          }
          return prev;
        });

        if (resumesPromise) {
          resumesPromise
            .then((list) => {
              if (epoch === authEpoch.current) {
                setResumes(list || []);
                if (parallelError) setResumesError(parallelError);
              }
            })
            .finally(() => {
              if (epoch === authEpoch.current) setResumesLoading(false);
            });
        } else {
          loadResumes();
        }
      } catch (err) {
        if (epoch !== authEpoch.current) return;
        setSessionHint(false);
        setUser(null);
        setResumesLoading(false);
        setResumesError('');
        if (throwOnError) throw err;
      }
    },
    [loadResumes]
  );

  useEffect(() => {
    refresh();
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [refresh]);

  const startCreateFlow = useCallback(() => {
    const purpose = resolvePurpose('student');
    setSelectedPurpose(purpose.id);
    setSelectedTemplateId(purpose.recommendedTemplate);
    setIsCreatingFlow(true);
    navigate('categories', 'Create Resume');
  }, [navigate]);

  const startNew = useCallback(
    (purposeOrCategory = 'custom', templateOverride = null) => {
      const purpose = resolvePurpose(purposeOrCategory);
      const chosenTemplate = templateOverride || purpose.recommendedTemplate || 'modern';
      const fresh = blankResume(purpose.id);
      fresh.templateId = chosenTemplate;
      fresh.selectedTemplate = chosenTemplate;
      if (user?.email) {
        fresh.personalInformation.email = user.email;
      }
      if (user?.name) {
        fresh.personalInformation.fullName = user.name;
      }
      setIsCreatingFlow(false);
      setEditing(fresh);
      setStep(1);
      navigate('editor');
    },
    [navigate, user]
  );

  const openResume = useCallback(
    async (id) => {
      setBusy(true);
      try {
        const r = await api.resume(id);
        setIsCreatingFlow(false);
        setEditing(normalizeResumeData(r));
        setStep(1);
        navigate('editor');
      } catch (e) {
        toast(e.message, true);
      } finally {
        setBusy(false);
      }
    },
    [navigate, toast]
  );

  const handleWizardSaved = useCallback((saved) => {
    if (!saved?._id) return;
    setResumes((prev) => [saved, ...prev.filter((x) => x._id !== saved._id)]);
  }, []);

  const submitAuth = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const email = authForm.email.trim();
      if (screen === 'signup') {
        if (authForm.name.trim().length < 2) {
          throw Error('Please enter your full name (at least 2 characters).');
        }
        if (!email) throw Error('Please enter a valid email address.');
        if (
          authForm.password.length < 10 ||
          !/[A-Za-z]/.test(authForm.password) ||
          !/[0-9]/.test(authForm.password)
        ) {
          throw Error('Password must be at least 10 characters and include a letter and a number.');
        }
        if (authForm.password !== authForm.confirm) {
          throw Error('Your passwords do not match.');
        }
        if (!authForm.acceptedTerms) throw Error('Please accept the terms to continue.');

        const registered = await api.register({
          name: authForm.name.trim(),
          email,
          password: authForm.password,
          acceptedTerms: true,
        });
        authEpoch.current += 1;
        setAuthForm((f) => ({ ...f, password: '', confirm: '' }));
        if (registered?.user) {
          setSessionHint(true);
          setUser(registered.user);
          setProfileName(registered.user.name || '');
          setResumes([]);
          setResumesLoading(false);
          setResumesError('');
          navigate('dashboard');
        } else {
          await refresh('dashboard', true);
        }
        toast('Account created successfully.');
      } else {
        if (!email || !authForm.password) {
          throw Error('Please enter your email and password.');
        }
        const loggedIn = await api.login({ email, password: authForm.password });
        authEpoch.current += 1;
        setAuthForm((f) => ({ ...f, password: '', confirm: '' }));
        if (loggedIn?.user) {
          setSessionHint(true);
          setUser(loggedIn.user);
          setProfileName(loggedIn.user.name || '');
          navigate('dashboard');
          loadResumes();
        } else {
          await refresh('dashboard', true);
        }
      }
    } catch (e) {
      toast(e.message, true);
    } finally {
      setBusy(false);
    }
  };

  const doLogout = useCallback(async () => {
    if (busy) return;
    authEpoch.current += 1;
    setBusy(true);
    try {
      await api.logout();
    } catch {
      /* ignore network errors during logout */
    } finally {
      setSessionHint(false);
      setUser(null);
      setResumes([]);
      setResumesLoading(false);
      setResumesError('');
      setEditing(null);
      setSearch('');
      setProfileName('');
      setAuthForm({ name: '', email: '', password: '', confirm: '', acceptedTerms: false });
      setActiveNav('Overview');
      setBusy(false);
      navigate('home');
      toast('Signed out.');
    }
  }, [busy, navigate, toast]);

  const actionResume = useCallback(
    async (type, r) => {
      try {
        if (type === 'delete') {
          if (!confirm('Delete this resume? This cannot be undone.')) return;
          await api.remove(r._id);
          setResumes((v) => v.filter((x) => x._id !== r._id));
          toast('Resume deleted.');
        } else if (type === 'duplicate') {
          const copy = await api.duplicate(r._id);
          setResumes((v) => [copy, ...v]);
          toast('Resume duplicated.');
        } else {
          openResume(r._id);
        }
      } catch (e) {
        toast(e.message, true);
      }
    },
    [openResume, toast]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return resumes;
    return resumes.filter(
      (r) =>
        (r.title || '').toLowerCase().includes(q) ||
        (r.category || '').toLowerCase().includes(q)
    );
  }, [resumes, search]);

  const lazyFallback = (
    <div className="workspace workspace-loading" role="status" aria-live="polite">
      <div className="loading-pill">Loading view…</div>
    </div>
  );

  return (
    <>
      <div className="app-shell">
        {user && screen !== 'editor' && screen !== 'preview' && (
          <>
            <aside className={`sidebar ${mobileNav ? 'show' : ''}`}>
              <button className="brand" onClick={() => navigate('dashboard', 'Overview')}>
                <span className="brand-mark">
                  <Sparkles size={18} />
                </span>
                <span>
                  fullness<span className="brand-light">labs</span>
                  <small>RESUME STUDIO</small>
                </span>
              </button>
              <div className="side-caption">WORKSPACE</div>
              <nav>
                {[
                  ['Overview', 'PanelLeft'],
                  ['My Resumes', 'FileText'],
                  ['Create Resume', 'Plus'],
                  ['Templates', 'LayoutTemplate'],
                  ['AI Assistant', 'Sparkles'],
                ].map(([label, I]) => {
                  const Icon = iconFor(I);
                  return (
                    <button
                      key={label}
                      className={`nav-item ${activeNav === label ? 'active' : ''}`}
                      onClick={() => {
                        if (label === 'Create Resume') startCreateFlow();
                        else if (label === 'Templates') {
                          setIsCreatingFlow(false);
                          navigate('templates', label);
                        } else if (label === 'AI Assistant') navigate('assistant', label);
                        else navigate('dashboard', label);
                      }}
                    >
                      <Icon size={17} />
                      {label}
                      {label === 'My Resumes' && <span className="nav-count">{resumes.length}</span>}
                    </button>
                  );
                })}
              </nav>
              <div className="side-caption secondary-caption">ACCOUNT</div>
              <nav>
                {[
                  ['Profile', 'UserRound'],
                  ['Settings', 'Settings'],
                  ['Help & Support', 'CircleHelp'],
                ].map(([label, I]) => {
                  const Icon = iconFor(I);
                  return (
                    <button
                      className={`nav-item ${activeNav === label ? 'active' : ''}`}
                      key={label}
                      onClick={() =>
                        navigate(label === 'Help & Support' ? 'help' : label.toLowerCase(), label)
                      }
                    >
                      <Icon size={17} />
                      {label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="nav-item nav-logout"
                  disabled={busy}
                  onClick={doLogout}
                >
                  <LogOut size={17} />
                  Log out
                </button>
              </nav>
              <div className="sidebar-bottom">
                <button className="profile-chip" onClick={() => navigate('profile')}>
                  <div className="avatar">{user.name?.[0]?.toUpperCase() || 'U'}</div>
                  <span>
                    <b>{user.name}</b>
                    <small>{user.email}</small>
                  </span>
                  <ChevronDown size={15} />
                </button>
              </div>
            </aside>
            <button className="mobile-menu" onClick={() => setMobileNav((v) => !v)}>
              <Menu />
            </button>
          </>
        )}
        <main className={`${user && screen !== 'editor' && screen !== 'preview' ? 'main-with-sidebar' : ''}`}>
          {screen === 'home' && <Landing navigate={navigate} />}
          {(screen === 'login' || screen === 'signup') && (
            <Auth
              mode={screen}
              setMode={navigate}
              form={authForm}
              setForm={setAuthForm}
              onSubmit={submitAuth}
              busy={busy}
              back={() => navigate('home')}
            />
          )}
          <Suspense fallback={lazyFallback}>
            {screen === 'dashboard' && user && (
              <Dashboard
                user={user}
                resumes={filtered}
                allResumes={resumes}
                resumesLoading={resumesLoading}
                resumesError={resumesError}
                onRetryResumes={loadResumes}
                showAll={activeNav === 'My Resumes'}
                search={search}
                setSearch={setSearch}
                navigate={navigate}
                startNew={startCreateFlow}
                actionResume={actionResume}
              />
            )}
            {screen === 'categories' && (
              <Categories
                selectedPurpose={selectedPurpose}
                onSelectPurpose={(p) => {
                  const resolved = resolvePurpose(p);
                  setSelectedPurpose(resolved.id);
                  setSelectedTemplateId(resolved.recommendedTemplate);
                }}
                onNext={() => navigate('templates', 'Create Resume')}
                navigate={navigate}
              />
            )}
            {screen === 'editor' && editing && (
              <ResumeWizard
                resume={editing}
                setResume={setEditing}
                step={step}
                setStep={setStep}
                onSaved={handleWizardSaved}
                busy={busy}
                toast={toast}
                navigate={navigate}
              />
            )}
            {screen === 'templates' && (
              <TemplateGallery
                navigate={navigate}
                isCreatingFlow={isCreatingFlow}
                selectedPurpose={selectedPurpose}
                selectedTemplateId={selectedTemplateId}
                onSelectTemplate={(t) => setSelectedTemplateId(t.id)}
                onBackToPurpose={() => navigate('categories', 'Create Resume')}
                onConfirm={(t) => {
                  if (editing && !isCreatingFlow) {
                    setEditing({ ...editing, templateId: t.id, selectedTemplate: t.id });
                    navigate('editor');
                  } else {
                    startNew(selectedPurpose, t.id);
                  }
                }}
              />
            )}
            {screen === 'assistant' && <Assistant toast={toast} resumes={resumes} />}
            {screen === 'profile' && user && (
              <Profile
                user={user}
                name={profileName}
                setName={setProfileName}
                toast={toast}
                refresh={refresh}
              />
            )}
            {screen === 'settings' && (
              <SettingsPage toast={toast} logout={doLogout} busy={busy} />
            )}
            {screen === 'help' && <HelpPage />}
            {screen === 'preview' && editing && (
              <ResumeWizard
                resume={editing}
                setResume={setEditing}
                step={9}
                setStep={setStep}
                onSaved={handleWizardSaved}
                busy={busy}
                toast={toast}
                navigate={navigate}
              />
            )}
          </Suspense>
          {['dashboard', 'categories', 'templates', 'assistant', 'profile', 'settings', 'help'].includes(screen) && (
            <SiteFooter className="workspace-footer workspace-page-footer" />
          )}
        </main>
        {notice && (
          <div className={`toast ${error}`}>
            <span className="toast-check">{error ? <X size={16} /> : <Check size={16} />}</span>
            {notice}
            <button onClick={() => setNotice('')}>
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

const Landing = React.memo(function Landing({ navigate }) {
  const heroResume = useMemo(() => sampleResume(), []);
  return (
    <div className="landing">
      <header className="public-nav">
        <button className="brand dark-brand">
          <span className="brand-mark">
            <Sparkles size={18} />
          </span>
          <span>
            fullness<span className="brand-light">labs</span>
            <small>RESUME STUDIO</small>
          </span>
        </button>
        <nav>
          <a href="#how">How it works</a>
          <a href="#templates">Templates</a>
          <a href="#why">Why Fullness</a>
        </nav>
        <div>
          <button className="btn-quiet" onClick={() => navigate('login')}>
            Log in
          </button>
          <button className="btn-primary compact" onClick={() => navigate('signup')}>
            Get started <ArrowRight size={15} />
          </button>
        </div>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow hero-eyebrow">
            <span className="pulse-dot" /> YOUR NEXT CHAPTER STARTS HERE
          </div>
          <h1>
            Build your future.
            <br />
            <em>One resume at a time.</em>
          </h1>
          <p>
            A clearer story changes everything. Bring your experience to life with thoughtful
            templates and a little help from AI.
          </p>
          <div className="hero-actions">
            <button className="btn-primary large" onClick={() => navigate('signup')}>
              Create your resume <ArrowRight size={17} />
            </button>
            <button className="btn-outline large" onClick={() => navigate('templates')}>
              Explore templates <ArrowUpRight size={17} />
            </button>
          </div>
          <div className="hero-proof">
            <div className="proof-avatars">
              <span>J</span>
              <span>M</span>
              <span>A</span>
              <span>+</span>
            </div>
            <div>
              <b>A better first impression</b>
              <small>Thoughtfully designed for your next move</small>
            </div>
          </div>
        </div>
        <div className="hero-art">
          <div className="orbit orbit-a" />
          <div className="orbit orbit-b" />
          <div className="floating-label float-top">
            <Sparkles size={14} /> AI writing assistant
          </div>
          <div className="floating-label float-side">
            <Check size={14} /> ATS-friendly layouts
          </div>
          <ResumePaper resume={heroResume} template="modern" />
          <div className="art-glow" />
        </div>
      </section>
      <div className="trust-strip">
        <span>MADE FOR EVERY NEXT STEP</span>
        {['Students', 'New graduates', 'Career changers', 'Experienced leaders'].map((x) => (
          <b key={x}>
            {x}
            <i>·</i>
          </b>
        ))}
      </div>
      <section className="section categories-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR STORY, YOUR WAY</span>
            <h2>
              Made for the path
              <br />
              you’re on.
            </h2>
          </div>
          <p>
            Whether it’s your first role or your next big leap, start with a resume that feels like
            you.
          </p>
        </div>
        <div className="category-pills">
          {categories.slice(0, 7).map(([t, d, I]) => {
            const Icon = iconFor(I);
            return (
              <button key={t} onClick={() => navigate('signup')}>
                <Icon size={17} />
                <span>{t}</span>
                <ArrowUpRight size={15} />
              </button>
            );
          })}
          <button className="all-cats" onClick={() => navigate('signup')}>
            All career paths <ArrowRight size={15} />
          </button>
        </div>
      </section>
      <section className="how-section" id="how">
        <div className="section-heading centered">
          <span className="eyebrow">A LITTLE HELP GOES A LONG WAY</span>
          <h2>
            From blank page to
            <br />
            <em>ready for what’s next.</em>
          </h2>
          <p>Everything you need to bring your professional story into focus.</p>
        </div>
        <div className="steps-row">
          {[
            [
              '01',
              'Find your format',
              'Choose a layout that fits the way you want to be seen.',
              'LayoutTemplate',
            ],
            [
              '02',
              'Tell your story',
              'Add the experiences, skills, and details that make you, you.',
              'FileText',
            ],
            [
              '03',
              'Make it yours',
              'Get thoughtful writing suggestions, then refine every word.',
              'WandSparkles',
            ],
          ].map(([num, title, desc, I]) => {
            const Icon = iconFor(I);
            return (
              <article className="step-card" key={num}>
                <div className="step-num">
                  {num}
                  <Icon size={18} />
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            );
          })}
        </div>
      </section>
      <section className="templates-section" id="templates">
        <div className="section-heading">
          <div>
            <span className="eyebrow">A GOOD PLACE TO START</span>
            <h2>
              Find your kind
              <br />
              of confident.
            </h2>
          </div>
          <button className="text-link" onClick={() => navigate('templates')}>
            See all templates <ArrowRight size={15} />
          </button>
        </div>
        <div className="template-preview-row">
          {templates.slice(0, 4).map((t, i) => (
            <button className="template-tile" key={t.id} onClick={() => navigate('templates')}>
              <div className="tile-paper">
                <MiniResume color={t.color} layout={i} />
              </div>
              <b>{t.name}</b>
              <small>
                {['Versatile & polished', 'Less, but better', 'Made to be trusted', 'Room to express'][i]}
              </small>
            </button>
          ))}
        </div>
      </section>
      <section className="why-section" id="why">
        <div className="why-visual">
          <div className="why-note">
            <Sparkles />
            <span>
              Make your experience
              <br />
              sound like you.
            </span>
          </div>
          <div className="why-score">
            <span>YOUR STORY, IN FOCUS</span>
            <b>
              Clear, confident,
              <br />
              completely yours.
            </b>
            <div className="score-lines">
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
        <div className="why-copy">
          <span className="eyebrow">MORE THAN A PRETTY PAGE</span>
          <h2>
            Good work deserves
            <br />a great introduction.
          </h2>
          <p>
            Get the structure and momentum to say what you mean. Your experience stays yours; we
            just help it land.
          </p>
          {[
            ['Built to be easy to read', 'Thoughtful layouts give your experience room to breathe.'],
            ['AI that works with you', 'Make a draft clearer while keeping every detail honest.'],
            ['Made for the next step', 'Flexible templates for every career stage.'],
          ].map(([a, b]) => (
            <div className="benefit" key={a}>
              <span>
                <Check size={15} />
              </span>
              <div>
                <b>{a}</b>
                <small>{b}</small>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="faq-section">
        <div>
          <span className="eyebrow">GOOD QUESTIONS</span>
          <h2>
            A few things
            <br />
            you might wonder.
          </h2>
        </div>
        <div className="faq-list">
          {[
            [
              'Can I change my resume after I make it?',
              'Absolutely. Your resume stays editable, and you can switch templates whenever you like.',
            ],
            [
              'Does the AI make things up?',
              'AI suggestions are based on what you enter. Review every suggestion before adding it to your resume.',
            ],
            [
              'Can I download a PDF?',
              'Yes. Open your resume and choose Download PDF to print or save an A4 PDF.',
            ],
            [
              'Is this only for experienced professionals?',
              'Not at all. Fullness Labs has layouts and guidance for students, freshers, and every career stage.',
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={17} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <footer className="footer">
        <a href="https://fullnesslabs.tech/" className="brand dark-brand">
          <span className="brand-mark">
            <Sparkles size={18} />
          </span>
          <span>
            fullness<span className="brand-light">labs</span>
            <small>RESUME STUDIO</small>
          </span>
        </a>
        <span>Make room for what’s next.</span>
        <div>
          <a href="#how">How it works</a>
          <a href="#templates">Templates</a>
          <button onClick={() => navigate('login')}>Log in</button>
        </div>
        <small className="footer-meta">
          © 2026 <a href="https://fullnesslabs.tech/">Fullness Labs</a> ·{' '}
          <span className="footer-credit">
            DESIGN &amp; DEVELOPER: <b>SHAIK.JAILABDIN</b>
          </span>
        </small>
      </footer>
    </div>
  );
});

function Auth({ mode, setMode, form, setForm, onSubmit, busy, back }) {
  const signup = mode === 'signup';
  return (
    <section className="auth-page">
      <button className="back-link" onClick={back}>
        <ChevronLeft size={16} /> Back to home
      </button>
      <div className="auth-card">
        <button className="brand auth-brand">
          <span className="brand-mark">
            <Sparkles size={18} />
          </span>
          <span>
            fullness<span className="brand-light">labs</span>
            <small>RESUME STUDIO</small>
          </span>
        </button>
        <span className="eyebrow">{signup ? 'A FRESH START' : 'WELCOME BACK'}</span>
        <h1>{signup ? 'Make room for what’s next.' : 'Your next step awaits.'}</h1>
        <p>
          {signup
            ? 'Create an account and bring your professional story into focus.'
            : 'Sign in to pick up where your story left off.'}
        </p>
        <form onSubmit={onSubmit}>
          {signup && (
            <>
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Jordan Morgan"
                required
              />
            </>
          )}
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
            required
          />
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder={signup ? 'At least 10 characters' : 'Enter your password'}
            minLength={signup ? 10 : 1}
            required
          />
          {signup && (
            <>
              <label htmlFor="confirm">Confirm password</label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                placeholder="Enter your password again"
                required
              />
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={form.acceptedTerms}
                  onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })}
                />{' '}
                I agree to the terms and privacy policy.
              </label>
            </>
          )}
          {!signup && (
            <div className="remember-row">
              <label className="check-label">
                <input type="checkbox" /> Remember me
              </label>
            </div>
          )}
          <button className="btn-primary full" disabled={busy}>
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'} <ArrowRight size={17} />
          </button>
        </form>
        <div className="auth-switch">
          {signup ? 'Already have an account?' : 'New to Fullness Labs?'}{' '}
          <button onClick={() => setMode(signup ? 'login' : 'signup')}>
            {signup ? 'Log in' : 'Create an account'}
          </button>
        </div>
        <div className="auth-security">
          <ShieldCheck size={14} /> Your account and resume are private.
        </div>
      </div>
      <SiteFooter className="auth-footer" />
    </section>
  );
}

export default App;
