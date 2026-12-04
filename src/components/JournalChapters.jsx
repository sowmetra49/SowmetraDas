import {
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import { contentDocument } from './diaryRich.jsx';

function nodeText(node) {
  if (!node) return '';

  if (node.type === 'text') {
    return node.text || '';
  }

  if (node.type === 'privatePhoto') {
    return '';
  }

  if (node.type === 'hardBreak') {
    return '\n';
  }

  const inline = [
    'paragraph',
    'heading',
    'codeBlock'
  ].includes(node.type);

  return (node.content || [])
    .map(nodeText)
    .join(inline ? '' : '\n');
}

function countWords(text) {
  const clean = text.trim();

  return clean
    ? clean.split(/\s+/u).length
    : 0;
}

function getChapters(post) {
  const doc = contentDocument(post);

  const chapters = [];

  let current = null;
  let headingIndex = -1;

  for (const node of doc.content || []) {
    if (node.type === 'heading') {
      headingIndex++;

      const title = nodeText(node).trim();

      current = null;

      if (title) {
        current = {
          index: headingIndex,
          title,
          level: node.attrs?.level || 2,
          words: 0
        };

        chapters.push(current);
      }
    } else if (current) {
      current.words += countWords(
        nodeText(node)
      );
    }
  }

  return {
    chapters,
    total: countWords(nodeText(doc))
  };
}

export default function JournalChapters({
  post,
  children
}) {
  const articleRef = useRef(null);

  const [active, setActive] = useState(null);

  const { chapters, total } = useMemo(
    () => getChapters(post),
    [post]
  );

  function getHeadings() {
    return Array.from(
      articleRef.current?.querySelectorAll(
        '.tiptap > h1, .tiptap > h2, .tiptap > h3'
      ) || []
    );
  }

  function jumpTo(chapter) {
    const heading =
      getHeadings()[chapter.index];

    if (!heading) return;

    setActive(chapter.index);

    heading.scrollIntoView({
      behavior: window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
        ? 'instant'
        : 'smooth',

      block: 'start'
    });
  }

  useEffect(() => {
    let frame = null;

    function updateActive() {
      const headings = getHeadings();

      let current =
        chapters[0]?.index ?? null;

      for (const chapter of chapters) {
        const heading = headings[chapter.index];

        if (
          heading &&
          heading.getBoundingClientRect().top <= 130
        ) {
          current = chapter.index;
        }
      }

      setActive(current);
    }

    function scheduleUpdate() {
      if (frame !== null) return;

      frame = requestAnimationFrame(() => {
        frame = null;
        updateActive();
      });
    }

    window.addEventListener(
      'scroll',
      scheduleUpdate,
      { passive: true }
    );

    window.addEventListener(
      'resize',
      scheduleUpdate
    );

    const observer = new MutationObserver(
      scheduleUpdate
    );

    if (articleRef.current) {
      observer.observe(articleRef.current, {
        childList: true,
        subtree: true
      });
    }

    scheduleUpdate();

    return () => {
      window.removeEventListener(
        'scroll',
        scheduleUpdate
      );

      window.removeEventListener(
        'resize',
        scheduleUpdate
      );

      observer.disconnect();

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, [chapters]);

  return (
    <div className="journal-reading-layout">

      <div
        className="journal-reading-main"
        ref={articleRef}
      >
        {children}
      </div>

      <aside className="journal-chapters">

        <div className="journal-chapters-header">
          <span>CHAPTERS</span>

          <span>
            {total.toLocaleString()} WORDS
          </span>
        </div>

        {chapters.length > 0 ? (
          <nav aria-label="Article chapters">

            {chapters.map(chapter => (
              <button
                key={chapter.index}
                type="button"
                className={
                  'journal-chapter-link' +
                  (
                    active === chapter.index
                      ? ' active'
                      : ''
                  )
                }
                aria-current={
                  active === chapter.index
                    ? 'location'
                    : undefined
                }
                onClick={() => jumpTo(chapter)}
              >
                <span
                  className="journal-chapter-dot"
                  aria-hidden="true"
                />

                <span className="journal-chapter-label">
                  {chapter.title}

                  <small>
                    {' '}
                    ({chapter.words} words)
                  </small>
                </span>

              </button>
            ))}

          </nav>
        ) : (
          <p className="journal-no-chapters">
            No chapters
          </p>
        )}

      </aside>

    </div>
  );
}
