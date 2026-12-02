
import { useEffect, useState } from 'react';
import { db } from '../supabase.js';

const BUCKET = 'inspo';

const TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};

export default function Inspo({ authorized }) {

  const [pictures, setPictures] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // Load photographs from Supabase

  async function loadPictures() {

    setLoading(true);

    try {

      if (!db) {
        throw new Error('Supabase is not configured.');
      }

      const files = [];

      for (let offset = 0; ; offset += 100) {

        const { data, error } = await db.storage
          .from(BUCKET)
          .list('', {
            limit: 100,
            offset,
            sortBy: {
              column: 'name',
              order: 'desc'
            }
          });

        if (error) throw error;

        files.push(...data.filter(file => file.id));

        if (data.length < 100) break;
      }

      const images = files.map(file => {

        const { data } = db.storage
          .from(BUCKET)
          .getPublicUrl(file.name);

        return {
          name: file.name,
          url: data.publicUrl
        };

      });

      setPictures(images);

    } catch (error) {

      setMessage(error.message);

    } finally {

      setLoading(false);

    }
  }

  useEffect(() => {
    loadPictures();
  }, []);

  // Upload multiple photographs

  async function uploadPictures(event) {

    const files = Array.from(event.target.files || []);

    event.target.value = '';

    if (!authorized || busy || !files.length) return;

    setBusy(true);
    setMessage('');

    let uploaded = 0;

    try {

      for (const file of files) {

        const extension = TYPES[file.type];

        if (!extension) {
          throw new Error(
            'Use JPG, PNG, WEBP or GIF pictures only.'
          );
        }

        if (file.size > 5 * 1024 * 1024) {
          throw new Error(
            'Each photograph must be under 5 MB.'
          );
        }

        const filename =
          Date.now() + '-' +
          crypto.randomUUID() + '.' + extension;

        const { error } = await db.storage
          .from(BUCKET)
          .upload(filename, file, {
            contentType: file.type,
            cacheControl: '3600',
            upsert: false
          });

        if (error) throw error;

        uploaded++;
      }

      setMessage(
        `${uploaded} photograph(s) uploaded.`
      );

    } catch (error) {

      setMessage(
        `${uploaded} uploaded. ${error.message}`
      );

    } finally {

      await loadPictures();
      setBusy(false);

    }
  }

  // Delete a photograph

  async function deletePicture(name) {

    if (!authorized || busy) return;

    if (!window.confirm(
      'Permanently delete this photograph?'
    )) return;

    setBusy(true);
    setMessage('');

    try {

      const { error } = await db.storage
        .from(BUCKET)
        .remove([name]);

      if (error) throw error;

      setPictures(old =>
        old.filter(picture => picture.name !== name)
      );

      setSelected(null);
      setMessage('Photograph deleted.');

    } catch (error) {

      setMessage(error.message);

    } finally {

      setBusy(false);

    }
  }

  // Close enlarged photo with Escape

  useEffect(() => {

    function handleKey(event) {

      if (event.key === 'Escape') {
        setSelected(null);
      }

    }

    window.addEventListener('keydown', handleKey);

    return () =>
      window.removeEventListener('keydown', handleKey);

  }, []);

  return (

    <section className="inspo-page">

      <h1>Inspo𖦹</h1>

      <p className="inspo-intro">

        A collection of pictures that inspire me.

      </p>

      {/* Owner-only upload panel */}

      {authorized && (

        <div className="inspo-upload">

          <label htmlFor="inspo-files">
            Add photographs
          </label>

          <input
            id="inspo-files"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            disabled={busy}
            onChange={uploadPictures}
          />

          <p className="muted">
            Select one or multiple images.
            Maximum 5 MB per image.
          </p>

        </div>

      )}

      {busy && <p>Updating gallery...</p>}

      {message && (

        <p role="status" className="muted">
          {message}
        </p>

      )}

      {loading && <p>Loading gallery...</p>}

      {!loading && !pictures.length && (

        <p className="muted">
          A little collection in the making.
        </p>

      )}

      {/* Pinterest-style image gallery */}

      <div className="inspo-gallery">

        {pictures.map(picture => (

          <div
            className="inspo-card"
            key={picture.name}
          >

            <button
              className="inspo-image-button"
              onClick={() => setSelected(picture)}
              aria-label="Enlarge photograph"
            >

              <img
                src={picture.url}
                alt="Inspiration photograph"
                loading="lazy"
              />

            </button>

            {authorized && (

              <button
                className="inspo-delete"
                onClick={() =>
                  deletePicture(picture.name)
                }
                disabled={busy}
                aria-label="Delete photograph"
                title="Delete photograph"
              >
                ×
              </button>

            )}

          </div>

        ))}

      </div>

      {/* Enlarged image */}

      {selected && (

        <div
          className="inspo-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged photograph"
          onClick={() => setSelected(null)}
        >

          <button
            className="lightbox-close"
            aria-label="Close photograph"
            onClick={() => setSelected(null)}
            autoFocus
          >
            ×
          </button>

          <img
            src={selected.url}
            alt="Enlarged inspiration photograph"
            onClick={e => e.stopPropagation()}
          />

        </div>

      )}

      {pictures.length > 0 && (

        <p className="muted inspo-count">

          {pictures.length} photographs.

        </p>

      )}

    </section>

  );
}
