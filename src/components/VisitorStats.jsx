import { useEffect, useState } from 'react';
import { db } from '../supabase.js';

import '../blog-diary.css';

const VISITOR_KEY = 'sowmetra-visitor-v1';

export function VisitTracker({ authorized }) {
  useEffect(() => {
    if (!db || authorized || !import.meta.env.PROD) {
      return;
    }

    let visitorId;

    try {
      visitorId = localStorage.getItem(VISITOR_KEY);

      if (
        !visitorId ||
        !/^[0-9a-f-]{36}$/i.test(visitorId)
      ) {
        visitorId = crypto.randomUUID();

        localStorage.setItem(
          VISITOR_KEY,
          visitorId
        );
      }
    } catch {
      return;
    }

    function record() {
      db.rpc('record_diary_visit', {
        p_visitor: visitorId
      }).then(({ error }) => {
        if (error) {
          console.warn('Visitor tracking unavailable.');
        }
      });
    }

    record();

    const interval = setInterval(record, 600000);

    return () => clearInterval(interval);
  }, [authorized]);

  return null;
}

export default function VisitorStats({ authorized }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setStats(null);
    setError('');

    if (!authorized || !db) return;

    let live = true;

    function load() {
      db.rpc('diary_visitor_stats')
        .then(({ data, error }) => {
          if (!live) return;

          if (error) {
            setError(error.message);
          } else {
            setStats(data);
            setError('');
          }
        });
    }

    load();

    const timer = setInterval(load, 60000);

    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [authorized]);

  if (!authorized) return null;

  return (
    <aside className="owner-visitor-stats">
      <div className="visitor-heading">
        Website visitors

        <span>Owner only</span>
      </div>

      {error ? (
        <p>Statistics unavailable: {error}</p>
      ) : !stats ? (
        <p>Loading statistics...</p>
      ) : (
        <div className="visitor-numbers">
          {[
            ['Total', stats.total],
            ['Today', stats.today],
            ['This month', stats.month]
          ].map(([label, number]) => (
            <div key={label}>
              <small>{label}</small>

              <strong>
                {Number(number || 0).toLocaleString()}
              </strong>
            </div>
          ))}
        </div>
      )}

      <small>
        Approximate unique browsers since installation.
        Bangladesh time.
      </small>
    </aside>
  );
}