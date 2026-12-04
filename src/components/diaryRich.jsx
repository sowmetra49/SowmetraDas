import { useEffect, useState } from 'react';
import { Node } from '@tiptap/core';
import {
  useEditor,
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { db, ownerId } from '../supabase.js';

export const BUCKET = 'private-blog-media';

const sizes = ['small', 'medium', 'large'];

const imageTypes = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};

export async function uploadPhoto(file) {
  const ext = imageTypes[file.type];

  if (!ext) {
    throw new Error('Choose a JPEG, PNG, WebP or GIF image.');
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Photographs must be 5 MB or smaller.');
  }

  if (!db || !ownerId) {
    throw new Error('Supabase is not configured.');
  }

  const path = `${ownerId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await db.storage
    .from(BUCKET)
    .upload(path, file, {
      contentType: file.type,
      cacheControl: '0',
      upsert: false
    });

  if (error) throw error;

  return path;
}

function PrivatePhoto({
  node,
  editor,
  updateAttributes,
  deleteNode,
  selected
}) {
  const { path, size, caption, alt } = node.attrs;

  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';

    setUrl('');
    setError('');

    const valid =
      typeof path === 'string' &&
      path.startsWith(`${ownerId}/`) &&
      /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(path);

    if (!valid || !db) {
      setError('Invalid photograph.');
      return;
    }

    async function load() {
      try {
        const { data, error } = await db.storage
          .from(BUCKET)
          .download(path);

        if (error) throw error;

        if (!cancelled) {
          if (!data || !imageTypes[data.type]) {
            throw new Error('Unsupported image type.');
          }

          objectUrl = URL.createObjectURL(data);
          setUrl(objectUrl);
        }
      } catch {
        if (!cancelled) {
          setError('Photo could not be loaded.');
        }
      }
    }

    load();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [path]);

  const safeSize = sizes.includes(size) ? size : 'medium';

  return (
    <NodeViewWrapper
      as="figure"
      contentEditable={false}
      className={
        `diary-photo diary-photo-${safeSize}` +
        (selected && editor.isEditable
          ? ' diary-photo-selected'
          : '')
      }
    >
      {url ? (
        <img
          src={url}
          alt={alt || ''}
          draggable={false}
          loading="lazy"
        />
      ) : (
        <div className="diary-photo-placeholder">
          {error || 'Loading photograph...'}
        </div>
      )}

      {caption && <figcaption>{caption}</figcaption>}

      {editor.isEditable && (
        <div className="diary-photo-tools">
          {sizes.map(s => (
            <button
              key={s}
              type="button"
              aria-pressed={s === safeSize}
              onClick={() => updateAttributes({ size: s })}
            >
              {s}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              const value = window.prompt(
                'Photo caption',
                caption || ''
              );

              if (value !== null) {
                updateAttributes({ caption: value });
              }
            }}
          >
            Caption
          </button>

          <button
            type="button"
            onClick={() => {
              const value = window.prompt(
                'Describe this photograph',
                alt || ''
              );

              if (value !== null) {
                updateAttributes({ alt: value });
              }
            }}
          >
            Alt text
          </button>

          <button type="button" onClick={deleteNode}>
            Remove
          </button>
        </div>
      )}
    </NodeViewWrapper>
  );
}

const PhotoNode = Node.create({
  name: 'privatePhoto',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      path: { default: '' },
      size: { default: 'medium' },
      caption: { default: '' },
      alt: { default: '' }
    };
  },

  parseHTML() {
    return [];
  },

  renderHTML() {
    return [
      'figure',
      { 'data-private-photo': 'true' },
      'Private photograph'
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(PrivatePhoto);
  }
});

export function diaryExtensions(editable) {
  return [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3]
      },
      link: {
        openOnClick: !editable,
        defaultProtocol: 'https',
        HTMLAttributes: {
          target: '_blank',
          rel: 'noopener noreferrer nofollow'
        }
      }
    }),

    PhotoNode
  ];
}

export function contentDocument(post) {
  if (post?.content_format === 'tiptap_json') {
    try {
      const doc = JSON.parse(post.content);

      if (doc?.type === 'doc' && Array.isArray(doc.content)) {
        return doc;
      }
    } catch {}
  }

  return {
    type: 'doc',
    content: String(post?.content ?? '')
      .split(/\r?\n/)
      .map(line => ({
        type: 'paragraph',
        ...(line
          ? {
              content: [
                { type: 'text', text: line }
              ]
            }
          : {})
      }))
  };
}

export function documentText(doc) {
  if (!doc || typeof doc !== 'object') return '';

  if (doc.type === 'text') {
    return doc.text || '';
  }

  if (doc.type === 'privatePhoto') {
    return `${doc.attrs?.caption || ''} ${doc.attrs?.alt || ''}`;
  }

  return (doc.content || [])
    .map(documentText)
    .join(
      ['doc', 'bulletList', 'orderedList', 'listItem', 'blockquote']
        .includes(doc.type)
        ? ' '
        : ''
    );
}

export function containsPhoto(doc) {
  return (
    doc?.type === 'privatePhoto' ||
    (doc?.content || []).some(containsPhoto)
  );
}

export function localDate(date = new Date()) {
  if (Number.isNaN(date.getTime())) {
    return localDate(new Date());
  }

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');

  return `${y}-${m}-${d}`;
}

export function entryDate(post) {
  return (
    post?.written_on ||
    localDate(
      post?.created_at
        ? new Date(post.created_at)
        : new Date()
    )
  );
}

export function displayDate(date) {
  const parsed = new Date(`${date}T12:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export function duration(seconds) {
  const n = Math.max(
    0,
    Math.floor(Number(seconds) || 0)
  );

  return [
    Math.floor(n / 3600),
    Math.floor(n / 60) % 60,
    n % 60
  ]
    .map(x => String(x).padStart(2, '0'))
    .join(':');
}

function RichBody({ post }) {
  const editor = useEditor({
    extensions: diaryExtensions(false),
    content: contentDocument(post),
    editable: false,
    immediatelyRender: false
  });

  return (
    <EditorContent
      editor={editor}
      className="diary-prose"
    />
  );
}

export function EntryBody({ post }) {
  if (post.content_format !== 'tiptap_json') {
    return (
      <div className="diary-prose diary-legacy">
        {post.content}
      </div>
    );
  }

  return (
    <RichBody
      key={`${post.id}:${post.updated_at}`}
      post={post}
    />
  );
}

