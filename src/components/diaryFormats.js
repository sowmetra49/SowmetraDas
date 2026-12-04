import JSZip from 'jszip';

function xmlSafe(value) {
  return String(value ?? '').replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,
    ''
  );
}

function escapeXML(value) {
  return xmlSafe(value).replace(
    /[&<>"']/g,
    char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&apos;'
    })[char]
  );
}

const EPUB_CSS = `
  body {
    font-family: serif;
    line-height: 1.65;
    margin: 5%;
  }

  h1, h2, h3, h4 {
    line-height: 1.35;
    font-weight: normal;
  }

  p {
    margin: 0 0 1em;
  }

  .meta {
    font-size: 0.8em;
    color: #777777;
  }

  figure {
    margin: 1.5em auto;
    text-align: center;
  }

  img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: auto;
  }

  figcaption {
    font-style: italic;
    font-size: 0.85em;
    margin-top: 0.5em;
  }

  blockquote {
    border-left: 2px solid #bbbbbb;
    padding-left: 1em;
    margin-left: 0;
  }

  pre {
    white-space: pre-wrap;
  }

  a {
    text-decoration: underline;
  }
`;

function xhtml(title, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html
  xmlns="http://www.w3.org/1999/xhtml"
  xmlns:epub="http://www.idpf.org/2007/ops"
  xml:lang="en"
  lang="en"
>
<head>
  <title>${escapeXML(title)}</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
  ${xmlSafe(body)}
</body>
</html>`;
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60000);
}

async function makeEPUB(html) {
  const zip = new JSZip();

  /* Required first file in an EPUB */

  zip.file(
    'mimetype',
    'application/epub+zip',
    { compression: 'STORE' }
  );

  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container
  version="1.0"
  xmlns="urn:oasis:names:tc:opendocument:xmlns:container"
>
  <rootfiles>
    <rootfile
      full-path="EPUB/package.opf"
      media-type="application/oebps-package+xml"
    />
  </rootfiles>
</container>`
  );

  const doc = new DOMParser()
    .parseFromString(html, 'text/html');

  const articles = [
    ...doc.querySelectorAll('article')
  ];

  if (!articles.length) {
    throw new Error('No entries to export.');
  }

  const manifest = [
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="css" href="style.css" media-type="text/css"/>'
  ];

  const spine = [];
  const navigation = [];

  const images = new Map();

  const serializer = new XMLSerializer();

  const imageExtensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif'
  };

  for (let i = 0; i < articles.length; i++) {
    const article = articles[i].cloneNode(true);

    const chapter = `chapter-${i + 1}`;

    const date =
      article
        .querySelector('.meta')
        ?.textContent
        ?.split(' · ')[0]
        ?.trim() || '';

    const title =
      article.querySelector('h2')
        ?.textContent?.trim() ||
      'Untitled';

    const chapterTitle = date
      ? `${title} — ${date}`
      : title;

    for (const img of article.querySelectorAll('img')) {
      const source = img.getAttribute('src') || '';

      const match = source.match(
        /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/
      );

      if (!match) {
        throw new Error(
          'A photograph could not be included in the EPUB.'
        );
      }

      if (!images.has(source)) {
        const mime = match[1];

        const ext = imageExtensions[mime];

        const imageId = `image-${images.size + 1}`;

        const file = `images/${imageId}.${ext}`;

        zip.file(
          `EPUB/${file}`,
          match[2],
          { base64: true }
        );

        images.set(source, file);

        manifest.push(
          `<item id="${imageId}" href="${file}" media-type="${mime}"/>`
        );
      }

      img.setAttribute(
        'src',
        images.get(source)
      );

      img.removeAttribute('loading');
    }

    const articleXML =
      serializer.serializeToString(article);

    zip.file(
      `EPUB/${chapter}.xhtml`,
      xhtml(chapterTitle, articleXML)
    );

    manifest.push(
      `<item id="${chapter}" href="${chapter}.xhtml" media-type="application/xhtml+xml"/>`
    );

    spine.push(
      `<itemref idref="${chapter}"/>`
    );

    navigation.push(
      `<li><a href="${chapter}.xhtml">${escapeXML(chapterTitle)}</a></li>`
    );
  }

  zip.file('EPUB/style.css', EPUB_CSS);

  zip.file(
    'EPUB/nav.xhtml',
    xhtml(
      'Contents',
      `<nav epub:type="toc" id="toc">
        <h1>My Diary</h1>
        <ol>${navigation.join('')}</ol>
      </nav>`
    )
  );

  const identifier = crypto.randomUUID();

  const modified = new Date()
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z');

  zip.file(
    'EPUB/package.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package
  xmlns="http://www.idpf.org/2007/opf"
  version="3.0"
  unique-identifier="book-id"
>
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="book-id">
      urn:uuid:${identifier}
    </dc:identifier>
    <dc:title>My Diary</dc:title>
    <dc:language>en</dc:language>
    <meta property="dcterms:modified">${modified}</meta>
  </metadata>

  <manifest>
    ${manifest.join('\n')}
  </manifest>

  <spine>
    ${spine.join('\n')}
  </spine>
</package>`
  );

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/epub+zip',
    compression: 'DEFLATE'
  });
}

async function printPDF(html, popup) {
  if (!popup || popup.closed) {
    throw new Error(
      'The PDF window was closed or blocked.'
    );
  }

  popup.document.open();
  popup.document.write(html);
  popup.document.close();

  popup.document.title = 'My Diary';

  await Promise.all(
    [...popup.document.images].map(img =>
      img.decode()
    )
  );

  popup.focus();

  try {
    popup.print();
  } catch {
    // The user can still print manually
    // with Command + P.
  }
}

export async function saveDiaryFile(
  html,
  format,
  popup = null
) {
  const date = new Date()
    .toISOString()
    .slice(0, 10);

  if (format === 'epub') {
    const blob = await makeEPUB(html);

    saveBlob(
      blob,
      `My-Diary-${date}.epub`
    );

    return;
  }

  if (format === 'pdf') {
    await printPDF(html, popup);
    return;
  }

  throw new Error(
    'Unsupported export format.'
  );
}