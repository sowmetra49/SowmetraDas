import JournalChapters from './JournalChapters.jsx';
import { useEffect, useRef, useState } from 'react';

import {
  db,
  configured,
  ownerId
} from '../supabase.js';

import DiaryEditor from './DiaryEditor.jsx';

import {
  EntryBody,
  displayDate,
  entryDate,
  duration
} from './diaryRich.jsx';

  import { exportDiary } from './diaryExport.js';

import '../blog-diary.css';

const COLUMNS =
  'id,title,content,created_at,updated_at,written_on,content_format,writing_seconds,visibility,deleted_at';

function sorted(rows) {
  return [...rows].sort(
    (a, b) =>
      entryDate(b).localeCompare(entryDate(a)) ||
      String(b.created_at).localeCompare(
        String(a.created_at)
      )
  );
}

function shortDate(post) {
  const [year, month, day] =
    entryDate(post).split('-');

  return `${month}/${day}/${year}`;
}

async function fetchEntries(authorized) {
  const all = [];

  for (let offset = 0; ; offset += 200) {
    let query = db
      .from('posts')
      .select(COLUMNS)
      .order('id', { ascending: true })
      .range(offset, offset + 199);

    if (!authorized) {
      query = query
        .eq('visibility', 'public')
        .is('deleted_at', null);
    }

    const { data, error } = await query;

    if (error) throw error;

    all.push(...data);

    if (data.length < 200) break;
  }

  return sorted(all);
}

/* OWNER LOGIN */

function OwnerLogin({ onCancel }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] =
    useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError('');

    try {
      const { data, error } =
        await db.auth.signInWithPassword({
          email: email.trim(),
          password
        });

      if (error) throw error;

      if (data.user?.id !== ownerId) {
        await db.auth.signOut({ scope: 'local' });

        throw new Error(
          'This account is not the website owner.'
        );
      }

      setPassword('');
    } catch (e) {
      setError(e.message || 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="journal-login-wrap">

      <button
        className="journal-back"
        type="button"
        disabled={busy}
        onClick={onCancel}
      >
        ← Back to blog
      </button>

      <form
        className="journal-login-card"
        onSubmit={submit}
      >
        <svg
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        >
          <rect
            x="5"
            y="10"
            width="14"
            height="11"
            rx="2"
          />
          <path d="M8 10V6a4 4 0 0 1 8 0v4" />
          <path d="M12 14v3" />
        </svg>

        <h1>Private diary.</h1>

        <p>A little space just for me.</p>

        <label htmlFor="owner-email">
          Email
        </label>

        <input
          id="owner-email"
          type="email"
          autoComplete="username"
          placeholder="Your email address"
          value={email}
          disabled={busy}
          required
          onChange={e => setEmail(e.target.value)}
        />

        <label htmlFor="owner-password">
          Password
        </label>

        <div className="journal-password">
          <input
            id="owner-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            disabled={busy}
            required
            onChange={e =>
              setPassword(e.target.value)
            }
          />

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              setShowPassword(v => !v)
            }
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>

        {error && (
          <p className="diary-error" role="alert">
            {error}
          </p>
        )}

        <button
          className="diary-primary journal-login-submit"
          type="submit"
          disabled={busy}
        >
          {busy ? 'Signing in...' : 'Sign in'}
        </button>

        <small>
          Only the website owner can access this diary.
        </small>
      </form>
    </div>
  );
}

/* MAIN JOURNAL */

export default function Journal({ authorized }) {
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState(
    authorized ? 'private' : 'public'
  );

  const [loginOpen, setLoginOpen] =
    useState(false);

  const [readId, setReadId] = useState(null);
  const [edit, setEdit] = useState(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [loadedOwner, setLoadedOwner] =
    useState(null);

  const [limit, setLimit] = useState(50);

  const [selecting, setSelecting] =
    useState(false);

  const [selected, setSelected] =
    useState([]);

  const [exportChoice, setExportChoice] =
    useState(null);

  const generation = useRef(0);
  const lock = useRef(false);

  useEffect(() => {
    const g = ++generation.current;

    setRows([]);
    setLoadedOwner(null);
    setEdit(null);
    setReadId(null);
    setSelected([]);
    setSelecting(false);
    setExportChoice(null);
    setLoginOpen(false);
    setError('');
    setNotice('');
    setLoading(true);
    setLimit(50);

    setTab(
      authorized ? 'private' : 'public'
    );

    if (!configured || !db) {
      setLoading(false);
      return;
    }

    fetchEntries(authorized)
      .then(data => {
        if (g === generation.current) {
          setRows(data);
          setLoadedOwner(authorized);
        }
      })
      .catch(e => {
        if (g === generation.current) {
          setError(e.message);
        }
      })
      .finally(() => {
        if (g === generation.current) {
          setLoading(false);
        }
      });

    return () => {
      generation.current++;
    };
  }, [authorized]);

  const visibleRows =
    loadedOwner === authorized ? rows : [];

  const currentTab =
    authorized ? tab : 'public';

  const entries = visibleRows.filter(post =>
    currentTab === 'bin'
      ? !!post.deleted_at
      : !post.deleted_at &&
        post.visibility === currentTab
  );

  const reading = entries.find(
    post => post.id === readId
  );

  function changeTab(value) {
    setTab(value);
    setReadId(null);
    setEdit(null);
    setLimit(50);
    setNotice('');
    setError('');
    setExportChoice(null);
  }

  function startEdit(post = null) {
    if (!authorized || busy) return;

    setError('');
    setNotice('');
    setEdit({ post });
    setReadId(null);

    window.scrollTo(0, 0);
  }

  function openEntry(post) {
    setReadId(post.id);
    setError('');
    setNotice('');

    window.scrollTo(0, 0);
  }

  async function operation(fn) {
    if (!authorized || lock.current) return;

    const g = generation.current;

    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');

    try {
      await fn(g);
    } catch (e) {
      if (g === generation.current) {
        setError(
          e.message || 'Something went wrong.'
        );
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function save(values) {
    return operation(async g => {
      const query = edit?.post
        ? db
            .from('posts')
            .update(values)
            .eq('id', edit.post.id)
            .is('deleted_at', null)
        : db
            .from('posts')
            .insert(values);

      const { data, error } = await query
        .select(COLUMNS)
        .single();

      if (error) throw error;

      if (g !== generation.current) return;

      setRows(old =>
        sorted([
          ...old.filter(p => p.id !== data.id),
          data
        ])
      );

      setEdit(null);
      changeTab(data.visibility);

      setNotice('Entry saved.');

      window.scrollTo(0, 0);
    });
  }

  function move(post, restore = false) {
    if (
      !restore &&
      !window.confirm(
        'Move this entry to the recycle bin?'
      )
    ) {
      return;
    }

    return operation(async g => {
      const { data, error } = await db
        .from('posts')
        .update({
          deleted_at: restore
            ? null
            : new Date().toISOString()
        })
        .eq('id', post.id)
        .select(COLUMNS)
        .single();

      if (error) throw error;

      if (g !== generation.current) return;

      setRows(old =>
        sorted([
          ...old.filter(p => p.id !== data.id),
          data
        ])
      );

      setSelected(old =>
        old.filter(id => id !== post.id)
      );

      setReadId(null);

      setNotice(
        restore
          ? 'Entry restored.'
          : 'Moved to recycle bin.'
      );
    });
  }

  function toggleSelection(id) {
    setSelected(old =>
      old.includes(id)
        ? old.filter(value => value !== id)
        : [...old, id]
    );
  }

  function download(all, format) {
    if (!authorized || busy || lock.current) {
      return;
    }

    let popup = null;

    if (format === 'pdf') {
      popup = window.open('', '_blank');

      if (!popup) {
        setError(
          'Allow browser pop-ups to export PDF.'
        );
        return;
      }

      popup.opener = null;
      popup.document.title = 'Preparing diary';

      popup.document.body.textContent =
        'Preparing your PDF. Please wait...';
    }

    setExportChoice(null);

    return operation(async g => {
      try {
        const latest = await fetchEntries(true);

        const chosen = latest.filter(post =>
          !post.deleted_at &&
          (all || selected.includes(post.id))
        );

        if (g !== generation.current) {
          throw new Error(
            'Session changed. Export cancelled.'
          );
        }

        await exportDiary(chosen, format, popup);

        if (g === generation.current) {
          setNotice(
            format === 'pdf'
              ? 'Choose Save as PDF in the print dialog.'
              : `Exported ${chosen.length} entries as EPUB.`
          );
        }
      } catch (e) {
        if (popup && !popup.closed) {
          popup.close();
        }

        throw e;
      }
    });
  }

  if (!configured || !db) {
    return (
      <section className="diary">
        <p className="diary-error">
          Complete your Supabase configuration.
        </p>
      </section>
    );
  }

  /* LOGIN SCREEN */

  if (!authorized && loginOpen) {
    return (
      <section className="diary">
        <OwnerLogin
          onCancel={() => setLoginOpen(false)}
        />
      </section>
    );
  }

  /* EDITOR SCREEN */

  if (authorized && edit) {
    return (
      <>
        <DiaryEditor
          key={edit.post?.id ?? 'new'}
          post={edit.post}
          onSave={save}
          onCancel={() => {
            setEdit(null);
            setError('');
          }}
          busy={busy}
        />

        {error && (
          <p className="diary-error">
            {error}
          </p>
        )}
      </>
    );
  }

  /* FULL ARTICLE READER */

  if (reading) {
    return (
      <section className="diary journal-reader">
        <button
          type="button"
          className="journal-back"
          onClick={() => {
            setReadId(null);
            window.scrollTo(0, 0);
          }}
        >
          ← Back to blog
        </button>

        <JournalChapters post={reading}>
  <article className="diary-entry">
  
          <time className="diary-date">
            {displayDate(entryDate(reading))}
          </time>

          {reading.title?.trim() && (
            <h1 className="diary-entry-title">
              {reading.title}
            </h1>
          )}

          <EntryBody post={reading} />

          {authorized && (
            <div className="diary-entry-footer">
              <span>
                {reading.visibility === 'private'
                  ? 'Private'
                  : 'Public'}

                {' · Writing time '}
                {duration(reading.writing_seconds)}
              </span>

              <div className="diary-actions">
                {reading.deleted_at ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      move(reading, true)
                    }
                  >
                    Restore
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        startEdit(reading)
                      }
                    >
                      Edit entry
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        move(reading)
                      }
                    >
                      Move to bin
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
          </article>
</JournalChapters>  

        {error && (
          <p className="diary-error">{error}</p>
        )}
      </section>
    );
  }

  /* TITLE-ONLY ARCHIVE */

  return (
    <section className="diary journal-index">

      <header className="journal-top">
        <h1>blog</h1>

        {!authorized ? (
          <button
            className="journal-signin"
            type="button"
            onClick={() => setLoginOpen(true)}
          >
            <span>Sign in</span>

            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <rect
                x="5"
                y="10"
                width="14"
                height="11"
                rx="2"
              />
              <path d="M8 10V6a4 4 0 0 1 8 0v4" />
            </svg>
          </button>
        ) : (
          <span className="journal-owner">
            Owner
          </span>
        )}
      </header>

      {authorized && (
        <div className="journal-owner-bar">
          <nav
            className="journal-tabs"
            aria-label="Blog sections"
          >
            {[
              ['public', 'Public'],
              ['private', 'Private'],
              [
                'bin',
                `Recycle bin (${visibleRows.filter(
                  p => p.deleted_at
                ).length})`
              ]
            ].map(([id, label]) => (
              <button
                type="button"
                key={id}
                aria-pressed={currentTab === id}
                onClick={() => changeTab(id)}
              >
                {label}
              </button>
            ))}
          </nav>

          {currentTab !== 'bin' && (
            <button
              className="diary-primary"
              type="button"
              disabled={busy || loading}
              onClick={() => startEdit()}
            >
              + New entry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <p className="diary-meta">
          Loading entries...
        </p>
      ) : entries.length === 0 ? (
        <p className="diary-empty">
          {currentTab === 'bin'
            ? 'The recycle bin is empty.'
            : 'No entries yet.'}
        </p>
      ) : (
        <div className="journal-list">

          {entries.slice(0, limit).map(post => (
            <div
              className="journal-row"
              key={post.id}
            >
              {authorized &&
                selecting &&
                currentTab !== 'bin' && (
                  <input
                    className="journal-checkbox"
                    type="checkbox"
                    aria-label={
                      `Select ${post.title || 'untitled entry'}`
                    }
                    checked={selected.includes(
                      post.id
                    )}
                    onChange={() =>
                      toggleSelection(post.id)
                    }
                  />
                )}

              <button
                type="button"
                className="journal-entry-link"
                onClick={() => openEntry(post)}
              >
                <span className="journal-title">
                  {post.title?.trim() ||
                    'Untitled'}
                </span>

                {authorized && (
                  <span className="journal-tag">
                    {post.deleted_at
                      ? 'Deleted'
                      : post.visibility}
                  </span>
                )}

                <time
                  className="journal-row-date"
                  dateTime={entryDate(post)}
                >
                  {shortDate(post)}
                </time>
              </button>
            </div>
          ))}

        </div>
      )}

      {entries.length > limit && (
        <div className="diary-pagination">
          <button
            type="button"
            onClick={() => setLimit(n => n + 50)}
          >
            Older entries →
          </button>

          <span>
            {limit} of {entries.length}
          </span>
        </div>
      )}

      {authorized && (
        <footer className="journal-downloads">

          <div className="diary-actions">

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setSelecting(v => !v);

                if (selecting) {
                  setSelected([]);
                }

                setExportChoice(null);
              }}
            >
              {selecting
                ? 'Cancel selection'
                : 'Select and download'}
            </button>

            {selecting && (
              <button
                type="button"
                disabled={busy || !selected.length}
                onClick={() =>
                  setExportChoice('selected')
                }
              >
                Download selected ({selected.length})
              </button>
            )}

            <button
              type="button"
              disabled={busy || loading}
              onClick={() => setExportChoice('all')}
            >
              Download all
            </button>

          </div>

          {selecting && (
            <p className="diary-meta">
              Select entries from Public or Private.
              Your selections remain when switching tabs.
            </p>
          )}

          {exportChoice && (
            <div className="journal-export-options">
              <p>Choose a download format</p>

              <div className="diary-actions">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    download(
                      exportChoice === 'all',
                      'pdf'
                    )
                  }
                >
                  PDF
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    download(
                      exportChoice === 'all',
                      'epub'
                    )
                  }
                >
                  EPUB
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setExportChoice(null)
                  }
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {busy && (
            <p className="diary-meta">
              Working...
            </p>
          )}

        </footer>
      )}

      {error && (
        <p className="diary-error" role="alert">
          {error}
        </p>
      )}

      {notice && (
        <p className="diary-meta" role="status">
          {notice}
        </p>
      )}

    </section>
  );
}