import { useEffect, useRef, useState } from 'react';

import {
  EditorContent,
  useEditor,
  useEditorState
} from '@tiptap/react';

import {
  contentDocument,
  diaryExtensions,
  containsPhoto,
  duration,
  entryDate,
  uploadPhoto
} from './diaryRich.jsx';

import '../blog-diary.css';

function WritingToolbar({ editor, disabled, onPhoto }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => e ? ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      heading1: e.isActive('heading', { level: 1 }),
      heading2: e.isActive('heading', { level: 2 }),
      heading3: e.isActive('heading', { level: 3 }),
      bulletList: e.isActive('bulletList'),
      orderedList: e.isActive('orderedList'),
      blockquote: e.isActive('blockquote'),
      link: e.isActive('link'),
      code: e.isActive('code')
    }) : {}
  });

  if (!editor) return null;

  function tool(label, action, key, cls = '') {
    return (
      <button
        type="button"
        className={cls}
        disabled={disabled}
        title={label}
        aria-pressed={key ? !!state?.[key] : undefined}
        onMouseDown={e => e.preventDefault()}
        onClick={action}
      >
        {label}
      </button>
    );
  }

  function addLink() {
    const raw = window.prompt(
      'Enter a web address. Leave blank to remove link.',
      editor.getAttributes('link').href || 'https://'
    );

    if (raw === null) return;

    if (!raw.trim()) {
      editor.chain()
        .focus()
        .extendMarkRange('link')
        .unsetLink()
        .run();

      return;
    }

    let url;

    try {
      url = new URL(raw.trim());

      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error();
      }
    } catch {
      window.alert('Enter a valid HTTP or HTTPS address.');
      return;
    }

    if (
      editor.state.selection.empty &&
      !editor.isActive('link')
    ) {
      editor.chain()
        .focus()
        .insertContent({
          type: 'text',
          text: url.href,
          marks: [
            {
              type: 'link',
              attrs: { href: url.href }
            }
          ]
        })
        .run();
    } else {
      editor.chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: url.href })
        .run();
    }
  }

  return (
    <div
      className="diary-format-bar"
      role="group"
      aria-label="Text formatting"
    >
      {tool(
        'Bold',
        () => editor.chain().focus().toggleBold().run(),
        'bold',
        'diary-tool-bold'
      )}

      {tool(
        'Italic',
        () => editor.chain().focus().toggleItalic().run(),
        'italic',
        'diary-tool-italic'
      )}

      {tool(
        'Underline',
        () => editor.chain().focus().toggleUnderline().run(),
        'underline',
        'diary-tool-underline'
      )}

      {tool(
        'Strike',
        () => editor.chain().focus().toggleStrike().run(),
        'strike',
        'diary-tool-strike'
      )}

      {tool(
        'Text',
        () => editor.chain().focus().setParagraph().run()
      )}

      {[1, 2, 3].map(n => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          title={`Heading ${n}`}
          aria-pressed={!!state?.[`heading${n}`]}
          onMouseDown={e => e.preventDefault()}
          onClick={() =>
            editor.chain()
              .focus()
              .toggleHeading({ level: n })
              .run()
          }
        >
          H{n}
        </button>
      ))}

      {tool(
        '• List',
        () => editor.chain().focus().toggleBulletList().run(),
        'bulletList'
      )}

      {tool(
        '1. List',
        () => editor.chain().focus().toggleOrderedList().run(),
        'orderedList'
      )}

      {tool(
        'Quote',
        () => editor.chain().focus().toggleBlockquote().run(),
        'blockquote'
      )}

      {tool('Link', addLink, 'link')}

      {tool(
        'Code',
        () => editor.chain().focus().toggleCode().run(),
        'code'
      )}

      {tool(
        'Divider',
        () => editor.chain().focus().setHorizontalRule().run()
      )}

      {tool(
        'Undo',
        () => editor.chain().focus().undo().run()
      )}

      {tool(
        'Redo',
        () => editor.chain().focus().redo().run()
      )}

      {tool('+ Photograph', onPhoto)}
    </div>
  );
}

export default function DiaryEditor({
  post,
  onSave,
  onCancel,
  busy
}) {
  const [title, setTitle] = useState(post?.title || '');

  const [date, setDate] = useState(entryDate(post));

  const [visibility, setVisibility] = useState(
    post?.visibility === 'public' ? 'public' : 'private'
  );

  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const base = useRef(0);
  const start = useRef(Date.now());
  const fileInput = useRef(null);
  const mounted = useRef(true);
  const uploadLock = useRef(false);

  const original = useRef(
    JSON.stringify(contentDocument(post))
  );

  const editor = useEditor({
    extensions: diaryExtensions(true),
    content: contentDocument(post),
    immediatelyRender: false
  });

  const stats = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      words: e?.getText().trim()
        ? e.getText().trim().split(/\s+/).length
        : 0,

      hasContent: !!e && (
        !!e.getText().trim() ||
        containsPhoto(e.getJSON())
      )
    })
  });

  const previous = Math.max(
    0,
    Number(post?.writing_seconds) || 0
  );

  const locked = busy || uploading;

  function milliseconds() {
    return base.current + (
      start.current === null
        ? 0
        : Math.max(0, Date.now() - start.current)
    );
  }

  function pause() {
    base.current = milliseconds();
    start.current = null;
    setElapsed(Math.floor(base.current / 1000));
    setRunning(false);
  }

  function resume() {
    if (start.current === null) {
      start.current = Date.now();
      setRunning(true);
    }
  }

  function reset() {
    base.current = 0;
    start.current = running ? Date.now() : null;
    setElapsed(0);
  }

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!running) return;

    const interval = setInterval(() => {
      setElapsed(Math.floor(milliseconds() / 1000));
    }, 200);

    return () => clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      editor.setEditable(!locked);
    }
  }, [editor, locked]);

function addPhoto(event) {
  const file = event.target.files?.[0];
  event.target.value = '';

  if (file) insertPhoto(file);
}

function pastePhoto(event) {
  const clipboard = event.clipboardData;

  const file =
    Array.from(clipboard?.files || [])
      .find(f => f.type.startsWith('image/')) ||
    Array.from(clipboard?.items || [])
      .find(item =>
        item.kind === 'file' &&
        item.type.startsWith('image/')
      )?.getAsFile();

  if (!file) return;

  event.preventDefault();
  event.stopPropagation();

  if (!busy && !uploadLock.current) {
    insertPhoto(file);
  }
}

async function insertPhoto(file) {

    if (!file || !editor || uploadLock.current || busy) {
      return;
    }

    uploadLock.current = true;
    setUploading(true);
    setError('');

    try {
      const path = await uploadPhoto(file);

      if (!mounted.current || editor.isDestroyed) return;

      editor.setEditable(true);

      const inserted = editor.chain()
        .focus()
        .insertContent({
          type: 'privatePhoto',
          attrs: {
            path,
            size: 'medium',
            caption: '',
            alt: ''
          }
        })
        .run();

      if (!inserted) {
        throw new Error('Place the cursor in a paragraph and try again.');
      }
    } catch (e) {
      if (mounted.current) {
        setError(e.message || 'Photo upload failed.');
      }
    } finally {
      uploadLock.current = false;

      if (mounted.current) {
        setUploading(false);
      }
    }
  }

  function submit(e) {
    e.preventDefault();

    if (!editor || locked || uploadLock.current) return;

    const doc = editor.getJSON();

    if (!editor.getText().trim() && !containsPhoto(doc)) {
      setError('Write something or add a photograph.');
      return;
    }

    if (!date) {
      setError('Please choose a date.');
      return;
    }

    if (
      visibility === 'public' &&
      post?.visibility !== 'public' &&
      !window.confirm(
        'Publish this entry and its photographs for everyone to see?'
      )
    ) {
      return;
    }

    const total = previous +
      Math.floor(milliseconds() / 1000);

    pause();
    setError('');

    onSave({
      title: title.trim(),
      content: JSON.stringify(doc),
      content_format: 'tiptap_json',
      written_on: date,
      writing_seconds: total,
      visibility
    });
  }

  function cancel() {
    if (locked) return;

    const dirty =
      title !== (post?.title || '') ||
      date !== entryDate(post) ||
      visibility !== (post?.visibility || 'private') ||
      (editor &&
        JSON.stringify(editor.getJSON()) !== original.current) ||
      milliseconds() >= 1000;

    if (
      !dirty ||
      window.confirm('Discard unsaved changes?')
    ) {
      onCancel();
    }
  }

  return (
    <section className="diary diary-editor">
      <header className="diary-masthead">
        <h1>{post ? 'Edit entry' : 'A new entry'}</h1>
        <p>Little things worth remembering.</p>
      </header>

      <form onSubmit={submit}>
        <div className="diary-clock">
          <div>
            <span className="diary-meta">
              Writing session
            </span>

            <strong>{duration(elapsed)}</strong>

            <span className="diary-meta">
              Previously saved: {duration(previous)}
            </span>
          </div>

          <div className="diary-actions">
            <button
              type="button"
              disabled={locked}
              onClick={running ? pause : resume}
            >
              {running ? 'Pause' : 'Resume'}
            </button>

            <button
              type="button"
              disabled={locked}
              onClick={reset}
            >
              Reset
            </button>
          </div>
        </div>

        <label htmlFor="diary-date">
          Date written
        </label>

        <input
          id="diary-date"
          type="date"
          value={date}
          required
          disabled={locked}
          onChange={e => setDate(e.target.value)}
        />

        <label htmlFor="diary-title">
          Title (optional)
        </label>

        <input
          id="diary-title"
          className="diary-title-input"
          placeholder="Leave blank for an untitled entry"
          value={title}
          maxLength={200}
          disabled={locked}
          onChange={e => setTitle(e.target.value)}
        />

        <label htmlFor="diary-visibility">
          Who can read this entry?
        </label>

        <select
          id="diary-visibility"
          value={visibility}
          disabled={locked}
          onChange={e => setVisibility(e.target.value)}
        >
          <option value="private">
            Private — only me
          </option>

          <option value="public">
            Public — everyone
          </option>
        </select>

        <WritingToolbar
          editor={editor}
          disabled={locked || !editor}
          onPhoto={() => fileInput.current?.click()}
        />

        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={addPhoto}
        />

        <div
  className="diary-writing-area"
  onPasteCapture={pastePhoto}
>
  
          <EditorContent
            editor={editor}
            className="diary-prose"
          />
        </div>

        <div className="diary-meta">
          {uploading
            ? 'Uploading photograph...'
            : `${stats?.words || 0} words · Total writing time: ${duration(previous + elapsed)}`}
        </div>

        {error && (
          <p className="diary-error">{error}</p>
        )}

        <div className="diary-actions diary-save">
          <button
            className="diary-primary"
            type="submit"
            disabled={locked || !stats?.hasContent}
          >
            {busy
              ? 'Saving...'
              : visibility === 'public'
                ? 'Publish entry'
                : 'Save privately'}
          </button>

          <button
            type="button"
            disabled={locked}
            onClick={cancel}
          >
            Cancel
          </button>
        </div>

        <p className="diary-meta">
          Save before leaving this page.
          Pause the stopwatch during breaks.
        </p>
      </form>
    </section>
  );
}
