
import { useEffect, useState } from 'react';

import { db, configured, ownerId } from './supabase.js';
import { SITE_NAME, SOCIALS } from './site.js';

import Home from './components/Home.jsx';
import Login from './components/Login.jsx';
import BlogList from './components/BlogList.jsx';
import BlogEditor from './components/BlogEditor.jsx';
import BlogReader from './components/BlogReader.jsx';
import Books from './components/Books.jsx';
import Projects from './components/Projects.jsx';
import List100 from './components/List100.jsx';
import Inspo from './components/Inspo.jsx';
import Mindfulness from './components/Mindfulness.jsx';
const NAVIGATION = [
  ['about', 'About'],
  ['blog', 'Blog'],
  ['books', 'Books'],
  ['projects', 'Projects'],
  ['list100', 'List 100'],
  ['inspo', 'Inspo'],
  ['mindfulness', 'Mindfulness']
];

function getPage() {

  const page = window.location.hash.replace('#/', '');

  return NAVIGATION.some(([value]) => value === page)
    ? page
    : 'about';
}

function getTheme() {

  try {
    return localStorage.getItem('site-theme') === 'dark';
  } catch {
    return false;
  }
}

function ThemeIcon({ dark }) {

  return dark ? (

    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >

      <circle cx="12" cy="12" r="4" />

      <path d="M12 2v2 M12 20v2 M2 12h2 M20 12h2" />

      <path d="m4.93 4.93 1.42 1.42" />
      <path d="m17.65 17.65 1.42 1.42" />
      <path d="m4.93 19.07 1.42-1.42" />
      <path d="m17.65 6.35 1.42-1.42" />

    </svg>

  ) : (

    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >

      <path
        d="M20.9 13.35A9 9 0 0 1 10.65 3.1
        9 9 0 1 0 20.9 13.35Z"
      />

    </svg>

  );
}

export default function App() {

  const [page, setPage] = useState(getPage);
  const [dark, setDark] = useState(getTheme);

  const [session, setSession] = useState(null);
  const [posts, setPosts] = useState([]);

  const [view, setView] = useState('list');
  const [selected, setSelected] = useState(null);

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const authorized =
    Boolean(ownerId) &&
    session?.user?.id === ownerId;

  // Navigation between pages

  useEffect(() => {

    function changePage() {

      setPage(getPage());
      window.scrollTo(0, 0);

    }

    window.addEventListener(
      'hashchange',
      changePage
    );

    return () =>
      window.removeEventListener(
        'hashchange',
        changePage
      );

  }, []);

  // Save light and dark mode preference

  useEffect(() => {

    document.documentElement.dataset.theme =
      dark ? 'dark' : 'light';

    try {

      localStorage.setItem(
        'site-theme',
        dark ? 'dark' : 'light'
      );

    } catch {}

  }, [dark]);

  // Authentication

  useEffect(() => {

    if (!db) return;

    const { data: { subscription } } =
      db.auth.onAuthStateChange(
        (_event, nextSession) => {
          setSession(nextSession);
        }
      );

    return () => subscription.unsubscribe();

  }, []);

  // Load private blogs

  useEffect(() => {

    let cancelled = false;

    if (!authorized) {

      setPosts([]);
      setSelected(null);
      setView('list');
      setError('');
      setLoading(false);

      return;
    }

    setLoading(true);

    db.from('posts')
      .select(
        'id,title,content,created_at,updated_at'
      )
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {

        if (cancelled) return;

        if (error) {
          setError(error.message);
        } else {
          setPosts(data);
        }

        setLoading(false);

      });

    return () => {
      cancelled = true;
    };

  }, [authorized]);

  // Login

  async function login(email, password) {

    const { data, error } =
      await db.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    if (data.user?.id !== ownerId) {

      await db.auth.signOut({ scope: 'local' });

      throw new Error(
        'This account is not the website owner.'
      );
    }
  }

  // Logout

  async function logout() {

    setBusy(true);
    setError('');

    try {

      const { error } =
        await db.auth.signOut({ scope: 'local' });

      if (error) throw error;

      setSession(null);
      setPosts([]);
      setSelected(null);
      setView('list');

    } catch (error) {

      setError(error.message);

    } finally {

      setBusy(false);

    }
  }

  // Open blog editor

  function openEditor(post = null) {

    setError('');
    setSelected(post);
    setView('editor');

  }

  // Read a blog

  function readPost(post) {

    setError('');
    setSelected(post);
    setView('reader');

  }

  // Return to blog directory

  function back() {

    setError('');
    setSelected(null);
    setView('list');

  }

  // Publish or edit a blog

  async function savePost(values) {

    if (!authorized || busy) return;

    setBusy(true);
    setError('');

    try {

      const query = selected

        ? db.from('posts')
            .update(values)
            .eq('id', selected.id)

        : db.from('posts').insert(values);

      const { data, error } = await query
        .select(
          'id,title,content,created_at,updated_at'
        )
        .single();

      if (error) throw error;

      setPosts(old =>

        selected
          ? old.map(post =>
              post.id === data.id ? data : post
            )
          : [data, ...old]

      );

      back();

    } catch (error) {

      setError(
        error.message || 'Unable to save article.'
      );

    } finally {

      setBusy(false);

    }
  }

  // Delete a blog

  async function deletePost(id) {

    if (!authorized || busy) return;

    if (!window.confirm(
      'Permanently delete this article?'
    )) return;

    setBusy(true);
    setError('');

    try {

      const { error } = await db
        .from('posts')
        .delete()
        .eq('id', id)
        .select('id')
        .single();

      if (error) throw error;

      setPosts(old =>
        old.filter(post => post.id !== id)
      );

    } catch (error) {

      setError(
        error.message || 'Unable to delete article.'
      );

    } finally {

      setBusy(false);

    }
  }

  // Private blog page

  function renderBlog() {

    if (!configured) {

      return (
        <p className="error" role="alert">
          Complete your Supabase configuration.
        </p>
      );

    }

    if (!authorized) {

      return <Login onLogin={login} />;

    }

    if (loading) {

      return <p>Loading posts...</p>;

    }

    if (view === 'editor') {

      return (
        <BlogEditor
          key={selected?.id ?? 'new'}
          post={selected}
          onSave={savePost}
          onCancel={back}
          busy={busy}
        />
      );

    }

    if (view === 'reader' && selected) {

      return (
        <BlogReader
          post={selected}
          onBack={back}
          onEdit={openEditor}
        />
      );

    }

    return (

      <BlogList
        posts={posts}
        onRead={readPost}
        onEdit={openEditor}
        onDelete={deletePost}
        onNew={() => openEditor()}
        busy={busy}
      />

    );
  }

  // Website layout

  return (

    <main className="site-shell">

      {/* Navigation bar */}

      <header className="site-header">

        <a className="site-brand" href="#/">
          {SITE_NAME}
        </a>

        <nav
          className="nav-links"
          aria-label="Main navigation"
        >

          {NAVIGATION.map(([value, label]) => (

            <a
              className="nav-link"
              href={`#/${value}`}
              key={value}
              aria-current={
                page === value ? 'page' : undefined
              }
            >
              {label}
            </a>

          ))}

          <button
            className="theme-toggle"
            onClick={() => setDark(old => !old)}
            aria-label={
              dark
                ? 'Switch to light mode'
                : 'Switch to dark mode'
            }
            title={
              dark ? 'Light mode' : 'Dark mode'
            }
          >

            <ThemeIcon dark={dark} />

          </button>

          {authorized && (

            <button
              className="logout-button"
              disabled={busy}
              onClick={logout}
            >
              Log out
            </button>

          )}

        </nav>

      </header>

      {/* Website pages */}

      <div className="page-content">

        {page === 'about' && <Home />}

        {page === 'blog' && renderBlog()}

        {page === 'books' && (
          <Books authorized={authorized} />
        )}

        {page === 'projects' && <Projects />}
        {page === 'list100' && (
  <List100 authorized={authorized} />
)}
{page === 'inspo' && (
  <Inspo authorized={authorized} />
)}

        {/* Keep timer running during navigation */}

        <div hidden={page !== 'mindfulness'}>

          <Mindfulness authorized={authorized} />

        </div>

        {authorized && error && (

          <p role="alert" className="error">
            {error}
          </p>

        )}

      </div>

      {/* Footer */}

      <footer className="site-footer">

        <div className="social-links">

          {SOCIALS.map(social =>

            social.url ? (

              <a
                key={social.name}
                href={social.url}
                target={
                  social.url.startsWith('mailto:')
                    ? undefined
                    : '_blank'
                }
                rel="noopener noreferrer"
              >

                <span
                  className="social-symbol"
                  aria-hidden="true"
                >
                  {social.symbol}
                </span>

                {social.name}

              </a>

            ) : (

              <span
                className="social-placeholder"
                key={social.name}
                title="Profile link coming soon"
              >

                <span
                  className="social-symbol"
                  aria-hidden="true"
                >
                  {social.symbol}
                </span>

                {social.name}

              </span>

            )
          )}

        </div>

        <div className="footer-note">

          <p>A little space on the internet.</p>

          <p>
            © {new Date().getFullYear()} {SITE_NAME}
          </p>

        </div>

      </footer>

    </main>
  );
}
