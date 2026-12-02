
import { useEffect, useState } from 'react';

const HARDCOVER_URL =
  'https://hardcover.app/@spike49';

const GOODREADS_URL =
  'https://www.goodreads.com/user/show/197167664-sowmetra';

const SHELVES = [
  ['all', 'All books'],
  ['read', 'Finished'],
  ['currently-reading', 'Currently reading'],
  ['to-read', 'Want to read']
];

function BookCover({ book }) {

  const [missing, setMissing] = useState(false);

  if (!book.cover || missing) {

    return (
      <div className="book-cover cover-placeholder">
        <span>{book.title}</span>
        <small>{book.author}</small>
      </div>
    );

  }

  return (
    <img
      className="book-cover"
      src={book.cover}
      alt={`Cover of ${book.title}`}
      loading="lazy"
      onError={() => setMissing(true)}
    />
  );
}

export default function Books() {

  const [books, setBooks] = useState([]);
  const [shelf, setShelf] = useState('read');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(24);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');

  async function loadBooks() {

    try {

      setLoading(true);
      setError('');

      const response = await fetch('/api/hardcover');

      if (!response.ok) {

        const data = await response.json()
          .catch(() => ({}));

        throw new Error(
          data.error || 'Unable to load books.'
        );

      }

      const data = await response.json();

      if (!Array.isArray(data.books)) {
        throw new Error('Invalid bookshelf response.');
      }

      setBooks(data.books);
      setUpdatedAt(data.updatedAt);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }
  }

  // Automatically refresh every five minutes

  useEffect(() => {

    loadBooks();

    const interval = setInterval(() => {

      if (!document.hidden) {
        loadBooks();
      }

    }, 300000);

    return () => clearInterval(interval);

  }, []);

  useEffect(() => {
    setLimit(24);
  }, [shelf, query]);

  // Search and filter books

  const filtered = books.filter(book => {

    const correctShelf =
      shelf === 'all' || book.shelf === shelf;

    const matchesSearch =
      `${book.title} ${book.author}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());

    return correctShelf && matchesSearch;

  });

  return (
    <section className="books-page">

      <div className="heading">

        <h1>My bookshelf</h1>

        <a
          href={HARDCOVER_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Hardcover profile ↗
        </a>

      </div>

      <p className="muted">
        A collection of books I have read,
        am reading, and hope to read.
      </p>

      <a
        href={GOODREADS_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        Goodreads profile ↗
      </a>

      {/* Reading statistics */}

      <div className="stats-grid">

        <div>
          <p>Finished</p>
          <strong>
            {books.filter(
              b => b.shelf === 'read'
            ).length}
          </strong>
        </div>

        <div>
          <p>Currently reading</p>
          <strong>
            {books.filter(
              b => b.shelf === 'currently-reading'
            ).length}
          </strong>
        </div>

        <div>
          <p>Want to read</p>
          <strong>
            {books.filter(
              b => b.shelf === 'to-read'
            ).length}
          </strong>
        </div>

      </div>

      {/* Reading categories */}

      <div className="shelf-tabs">

        {SHELVES.map(([value, label]) => (

          <button
            key={value}
            className={shelf === value ? 'active' : ''}
            onClick={() => setShelf(value)}
          >
            {label}
          </button>

        ))}

      </div>

      {/* Search */}

      <input
        type="search"
        placeholder="Search by title or author..."
        aria-label="Search books"
        value={query}
        onChange={e => setQuery(e.target.value)}
      />

      <div className="heading">

        <p className="muted">
          {filtered.length} books
        </p>

        <button
          onClick={loadBooks}
          disabled={loading}
        >
          ↻ Refresh bookshelf
        </button>

      </div>

      {loading && <p>Loading bookshelf...</p>}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && !filtered.length && (
        <p>No matching books.</p>
      )}

      {/* Display book covers */}

      <div className="books-grid">

        {filtered.slice(0, limit).map(book => (

          <article
            className="book-card"
            key={book.id}
          >

            <a
              href={
                `https://hardcover.app/books/${book.slug}`
              }
              target="_blank"
              rel="noopener noreferrer"
            >

              <BookCover
                key={`${book.id}-${book.cover}`}
                book={book}
              />

              <h3>{book.title}</h3>

            </a>

            <p className="book-author">
              {book.author}
            </p>

            <p className="book-rating">

              {book.rating > 0
                ? `★ ${Number(book.rating).toFixed(1)} / 5`
                : 'Not rated'}

            </p>

          </article>

        ))}

      </div>

      {filtered.length > limit && (

        <button
          className="load-more"
          onClick={() => setLimit(old => old + 24)}
        >
          Load more books
        </button>

      )}

      <hr />

      <p className="muted">
        Automatically synchronised with Hardcover.
      </p>

      {updatedAt && (
        <p className="muted">
          Last fetched: {
            new Date(updatedAt).toLocaleString()
          }
        </p>
      )}

    </section>
  );
}


