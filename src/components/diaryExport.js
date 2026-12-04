import { saveDiaryFile } from './diaryFormats.js';
import { db, ownerId } from '../supabase.js';

import {
  BUCKET,
  contentDocument,
  entryDate,
  displayDate,
  duration
} from './diaryRich.jsx';

const esc = value =>
  String(value ?? '').replace(
    /[&<>"']/g,
    c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]
  );

function validPath(path) {
  return (
    typeof path === 'string' &&
    path.startsWith(`${ownerId}/`) &&
    /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(path)
  );
}

function toDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);

    reader.onerror = () =>
      reject(new Error('Could not read photograph.'));

    reader.readAsDataURL(blob);
  });
}

async function nodeHTML(node, photos) {
  if (!node || typeof node !== 'object') return '';

  if (node.type === 'text') {
    let output = esc(node.text);

    for (const mark of node.marks || []) {
      const tag = {
        bold: 'strong',
        italic: 'em',
        underline: 'u',
        strike: 's',
        code: 'code'
      }[mark.type];

      if (tag) {
        output = `<${tag}>${output}</${tag}>`;
      }

      if (mark.type === 'link') {
        try {
          const url = new URL(mark.attrs.href);

          if (['https:', 'http:'].includes(url.protocol)) {
            output = `<a href="${esc(url.href)}" rel="noopener noreferrer">${output}</a>`;
          }
        } catch {}
      }
    }

    return output;
  }

  if (node.type === 'privatePhoto') {
    const path = node.attrs?.path;

    if (!validPath(path)) {
      throw new Error(
        'Invalid photograph path. Export stopped.'
      );
    }

    if (!photos.has(path)) {
      const { data, error } = await db.storage
        .from(BUCKET)
        .download(path);

      if (
        error ||
        !data ||
        ![
          'image/jpeg',
          'image/png',
          'image/webp',
          'image/gif'
        ].includes(data.type)
      ) {
        throw new Error(
          'A photograph could not be downloaded. Export stopped.'
        );
      }

      photos.set(path, await toDataURL(data));
    }

    const width = {
      small: 220,
      medium: 360,
      large: 680
    }[node.attrs?.size] || 360;

    return `
      <figure style="max-width:${width}px">
        <img
          src="${esc(photos.get(path))}"
          alt="${esc(node.attrs?.alt)}"
        >
        ${
          node.attrs?.caption
            ? `<figcaption>${esc(node.attrs.caption)}</figcaption>`
            : ''
        }
      </figure>
    `;
  }

  if (node.type === 'hardBreak') return '<br>';

  if (node.type === 'horizontalRule') return '<hr>';

  let inner = '';

  for (const child of node.content || []) {
    inner += await nodeHTML(child, photos);
  }

  if (node.type === 'heading') {
    const tag = [1, 2, 3].includes(node.attrs?.level)
      ? `h${node.attrs.level + 1}`
      : 'h3';

    return `<${tag}>${inner}</${tag}>`;
  }

  const tag = {
    paragraph: 'p',
    bulletList: 'ul',
    orderedList: 'ol',
    listItem: 'li',
    blockquote: 'blockquote',
    codeBlock: 'pre'
  }[node.type];

  return tag
    ? `<${tag}>${inner}</${tag}>`
    : inner;
}

export async function exportDiary(
  posts,
  format = 'epub',
  popup = null
) {
  const { data, error } = await db.auth.getUser();

  if (error || data.user?.id !== ownerId) {
    throw new Error('Sign in as the website owner to export.');
  }

  if (!posts.length) {
    throw new Error('There are no entries to export.');
  }

  const photos = new Map();
  let articles = '';

  for (const post of posts) {
    const body = await nodeHTML(
      contentDocument(post),
      photos
    );

    articles += `
      <article>
        <p class="meta">
          ${esc(displayDate(entryDate(post)))}
          · ${esc(post.visibility)}
          · Writing time ${duration(post.writing_seconds)}
        </p>

        ${
          post.title?.trim()
            ? `<h2>${esc(post.title)}</h2>`
            : ''
        }

        ${body}
      </article>
    `;
  }

  const html = `
    <!doctype html>
    <html lang="en">

    <head>
      <meta charset="utf-8">
      <meta
        name="viewport"
        content="width=device-width, initial-scale=1"
      >

      <meta
        http-equiv="Content-Security-Policy"
        content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
      >

      <title>My Diary — Offline Archive</title>

      <style>
        body {
          max-width: 680px;
          margin: 40px auto;
          padding: 0 20px;
          color: #454e54;
          background: white;
          font: 17px/1.72 Georgia, serif;
        }

        h1, h2, h3, h4 {
          font-weight: normal;
          line-height: 1.3;
        }

        h1 {
          text-align: center;
        }

        article {
          border-top: 1px solid #ddd;
          padding: 24px 0;
          overflow-wrap: anywhere;
        }

        figure {
          margin: 24px auto;
          text-align: center;
        }

        img {
          display: block;
          width: 100%;
          height: auto;
        }

        figcaption, .meta {
          font-size: 13px;
          color: #666;
        }

        blockquote {
          border-left: 2px solid #ddd;
          padding-left: 16px;
          margin-left: 0;
        }

        pre {
          white-space: pre-wrap;
        }

        a {
          color: #536b73;
        }

        @media print {
          figure {
            break-inside: avoid;
          }

          h2 {
            break-after: avoid;
          }
        }
      </style>
    </head>

    <body>
      <h1>My Diary</h1>

      <p class="meta">
        ${posts.length} entries · Offline archive.
        May contain private material.
      </p>

      ${articles}
    </body>

    </html>
  `;
  const { data: currentSession, error: authError } =
    await db.auth.getUser();

  if (
    authError ||
    currentSession.user?.id !== ownerId
  ) {
    throw new Error(
      'Your owner session has expired. Sign in again.'
    );
  }

  await saveDiaryFile(
    html,
    format,
    popup
  );
}