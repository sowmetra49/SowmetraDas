// import { useEffect, useState } from 'react';
// import { db, configured, ownerId } from './supabase.js';
// import Login from './components/Login.jsx';
// import BlogList from './components/BlogList.jsx';
// import BlogEditor from './components/BlogEditor.jsx';
// import BlogReader from './components/BlogReader.jsx';

// const SITE_NAME = 'Sowmetra'; // Change this to your preferred name.
// const isBlog = () => window.location.hash === '#/blog';

// export default function App() {
//   const [blog, setBlog] = useState(isBlog);
//   const [dark, setDark] = useState(false);
//   const [session, setSession] = useState(null);
//   const [posts, setPosts] = useState([]);
//   const [view, setView] = useState('list');
//   const [selected, setSelected] = useState(null);
//   const [busy, setBusy] = useState(false);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const authorized = session?.user?.id === ownerId && Boolean(ownerId);

//   useEffect(() => {
//     const change = () => setBlog(isBlog());
//     window.addEventListener('hashchange', change);
//     return () => window.removeEventListener('hashchange', change);
//   }, []);

//   useEffect(() => {
//     document.documentElement.dataset.theme = dark ? 'dark' : 'light';
//   }, [dark]);

//   useEffect(() => {
//     if (!db) return;
//     const { data: { subscription } } = db.auth.onAuthStateChange((_event, nextSession) => {
//       setSession(nextSession);
//     });
//     return () => subscription.unsubscribe();
//   }, []);

//   useEffect(() => {
//     let cancelled = false;
//     if (!authorized) {
//       setPosts([]); setSelected(null); setView('list'); setError(''); setLoading(false);
//       return;
//     }
//     setLoading(true);
//     db.from('posts').select('id,title,content,created_at,updated_at')
//       .order('created_at', { ascending: false }).then(({ data, error }) => {
//         if (cancelled) return;
//         if (error) setError(error.message);
//         else setPosts(data);
//         setLoading(false);
//       });
//     return () => { cancelled = true; };
//   }, [authorized]);

//   async function login(email, password) {
//     const { data, error } = await db.auth.signInWithPassword({ email, password });
//     if (error) throw error;
//     if (data.user?.id !== ownerId) {
//       await db.auth.signOut({ scope: 'local' });
//       throw new Error('This account is not the blog owner.');
//     }
//   }

//   async function logout() {
//     setBusy(true); setError('');
//     try {
//       const { error } = await db.auth.signOut({ scope: 'local' });
//       if (error) throw error;
//       setSession(null); setPosts([]); setSelected(null); setView('list');
//     } catch (err) { setError(err.message); }
//     finally { setBusy(false); }
//   }

//   function openEditor(post = null) { setError(''); setSelected(post); setView('editor'); }
//   function readPost(post) { setError(''); setSelected(post); setView('reader'); }
//   function back() { setError(''); setSelected(null); setView('list'); }

//   async function savePost(values) {
//     if (!authorized || busy) return;
//     setBusy(true); setError('');
//     try {
//       const query = selected ? db.from('posts').update(values).eq('id', selected.id) : db.from('posts').insert(values);
//       const { data, error } = await query.select('id,title,content,created_at,updated_at').single();
//       if (error) throw error;
//       setPosts(old => selected ? old.map(p => p.id === data.id ? data : p) : [data, ...old]);
//       back();
//     } catch (err) { setError(err.message || 'Unable to save.'); }
//     finally { setBusy(false); }
//   }

//   async function deletePost(id) {
//     if (!authorized || busy || !window.confirm('Permanently delete this article?')) return;
//     setBusy(true); setError('');
//     try {
//       const { error } = await db.from('posts').delete().eq('id', id).select('id').single();
//       if (error) throw error;
//       setPosts(old => old.filter(p => p.id !== id));
//     } catch (err) { setError(err.message || 'Unable to delete.'); }
//     finally { setBusy(false); }
//   }

//   return (
//     <main>
//       <nav className="toolbar nav">
//         <a href="#/">home</a><span>/</span><a href="#/blog">blog</a>
//         <span className="spacer" />
//         <button onClick={() => setDark(v => !v)}>{dark ? 'light mode' : 'dark mode'}</button>
//         {authorized && <button disabled={busy} onClick={logout}>log out</button>}
//       </nav>
//       <hr />
//       {!blog ? <section><h1>{SITE_NAME}</h1><p>welcome to my little corner of the internet.</p>
//         <p><a href="#/blog">blog/</a></p><p>writing about life, books and everything in between.</p></section>
//       : !configured ? <p role="alert" className="error">Complete .env.local with your project URL, publishable key and owner UID, then restart Vite.</p>
//       : !authorized ? <Login onLogin={login} />
//       : loading ? <p>Loading posts...</p>
//       : view === 'editor' ? <BlogEditor key={selected?.id ?? 'new'} post={selected} onSave={savePost} onCancel={back} busy={busy} />
//       : view === 'reader' && selected ? <BlogReader post={selected} onBack={back} onEdit={openEditor} />
//       : <BlogList posts={posts} onRead={readPost} onEdit={openEditor} onDelete={deletePost} onNew={() => openEditor()} busy={busy} />}
//       {authorized && error && <p role="alert" className="error">{error}</p>}
//       <hr /><footer>personal website · private journal</footer>
//     </main>
//   );
// }


import { useEffect, useState } from 'react';
import { db, configured, ownerId } from './supabase.js';

import Login from './components/Login.jsx';
import Home from './components/Home.jsx';
import BlogList from './components/BlogList.jsx';
import BlogEditor from './components/BlogEditor.jsx';
import BlogReader from './components/BlogReader.jsx';

const SITE_NAME = 'Sowmetra room';

// Page navigation

function getPage() {
  const page = window.location.hash.replace('#/', '');

  return ['home', 'about', 'blog', 'now'].includes(page)
    ? page
    : 'home';
}

export default function App() {

  const [page, setPage] = useState(getPage);
  const [dark, setDark] = useState(false);
  const [session, setSession] = useState(null);
  const [posts, setPosts] = useState([]);
  const [view, setView] = useState('list');
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const authorized =
    Boolean(ownerId) && session?.user?.id === ownerId;

  // Navigation

  useEffect(() => {
    const change = () => setPage(getPage());

    window.addEventListener('hashchange', change);

    return () => {
      window.removeEventListener('hashchange', change);
    };
  }, []);

  // Light and dark mode

  useEffect(() => {
    document.documentElement.dataset.theme =
      dark ? 'dark' : 'light';
  }, [dark]);

  // Authentication

  useEffect(() => {
    if (!db) return;

    const { data: { subscription } } =
      db.auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession);
      });

    return () => subscription.unsubscribe();
  }, []);

  // Load blogs from Supabase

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
      .select('id,title,content,created_at,updated_at')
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
        'This account is not the blog owner.'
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

    } catch (err) {

      setError(err.message);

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
        .select('id,title,content,created_at,updated_at')
        .single();

      if (error) throw error;

      setPosts(old =>
        selected
          ? old.map(p => p.id === data.id ? data : p)
          : [data, ...old]
      );

      back();

    } catch (err) {

      setError(err.message || 'Unable to save.');

    } finally {

      setBusy(false);
    }
  }

  // Delete a blog

  async function deletePost(id) {

    if (!authorized || busy) return;

    if (!window.confirm('Permanently delete this article?')) {
      return;
    }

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
        old.filter(p => p.id !== id)
      );

    } catch (err) {

      setError(err.message || 'Unable to delete.');

    } finally {

      setBusy(false);
    }
  }

  // Private blog page

  function renderBlog() {

    if (!configured) {
      return (
        <p className="error" role="alert">
          Complete .env.local and restart Vite.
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
    <main>

      {/* Navigation bar */}

      <nav className="toolbar nav">

        <a className="site-brand" href="#/">
          {SITE_NAME}
        </a>

        <span className="spacer" />

        <a
          className="nav-link"
          href="#/"
          aria-current={page === 'home' ? 'page' : undefined}
        >
          home
        </a>

        <a
          className="nav-link"
          href="#/about"
          aria-current={page === 'about' ? 'page' : undefined}
        >
          about
        </a>

        <a
          className="nav-link"
          href="#/blog"
          aria-current={page === 'blog' ? 'page' : undefined}
        >
          blog
        </a>

        <a
          className="nav-link"
          href="#/now"
          aria-current={page === 'now' ? 'page' : undefined}
        >
          now
        </a>

        {/* Sun and moon button */}

        <button
          className="theme-toggle"
          onClick={() => setDark(v => !v)}
          aria-label={
            dark ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={dark ? 'Light mode' : 'Dark mode'}
        >

          {dark ? (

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
              <path d="M20.9 13.35A9 9 0 0 1 10.65 3.1
                       9 9 0 1 0 20.9 13.35Z" />
            </svg>

          )}

        </button>

        {authorized && (
          <button disabled={busy} onClick={logout}>
            log out
          </button>
        )}

      </nav>

      <hr />

      {/* HOME PAGE */}

      {page === 'home' && <Home />}

      {/* ABOUT PAGE */}

      {page === 'about' && (

        <section className="personal-page">

          <p className="eyebrow">
            A little introduction
          </p>

          <h1>About me.</h1>

          <p>
            Welcome to my little corner of the internet.
          </p>

          <p>
            I enjoy learning new things, reading books,
            exploring ideas and documenting my experiences.
          </p>

          <h2>Why this website?</h2>

          <p>
            I created this website to have a quiet space
            for my thoughts, away from social media
            and unnecessary distractions.
          </p>

        </section>

      )}

      {/* NOW PAGE */}

      {page === 'now' && (

        <section className="personal-page">

          <p className="eyebrow">Currently</p>

          <h1>What I'm doing now.</h1>

          <h2>Learning</h2>

          <p>Exploring new skills and ideas.</p>

          <h2>Reading</h2>

          <p>Discovering new books.</p>

          <h2>Working on</h2>

          <p>Building this personal website.</p>

        </section>

      )}

      {/* PRIVATE BLOG PAGE */}

      {page === 'blog' && renderBlog()}

      {/* Error messages */}

      {authorized && error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <hr />

      {/* Footer */}

      <footer>
        <span>made for the joy of writing.</span>
        <span>est. 2026</span>
      </footer>

    </main>
  );
}
