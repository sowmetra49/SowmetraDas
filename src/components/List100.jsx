
import { useEffect, useState } from 'react';
import { db } from '../supabase.js';

export default function List100({ authorized }) {

  const [goals, setGoals] = useState([]);
  const [newGoal, setNewGoal] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Load saved goals

  useEffect(() => {

    let cancelled = false;

    async function loadGoals() {

      try {

        if (!db) {
          throw new Error('Supabase is not configured.');
        }

        const { data, error } = await db
          .from('life_goals')
          .select('id,title,completed,created_at')
          .order('created_at', { ascending: true })
          .order('id', { ascending: true });

        if (error) throw error;

        if (!cancelled) {
          setGoals(data);
        }

      } catch (err) {

        if (!cancelled) {
          setError(err.message);
        }

      } finally {

        if (!cancelled) {
          setLoading(false);
        }

      }
    }

    loadGoals();

    return () => {
      cancelled = true;
    };

  }, []);

  // Add a new goal

  async function addGoal(event) {

    event.preventDefault();

    const title = newGoal.trim();

    if (!authorized || !title || busy || loading) {
      return;
    }

    setBusy(true);
    setError('');

    try {

      const { data, error } = await db
        .from('life_goals')
        .insert({
          title,
          completed: false
        })
        .select()
        .single();

      if (error) throw error;

      setGoals(old => [...old, data]);
      setNewGoal('');

    } catch (err) {

      setError(err.message);

    } finally {

      setBusy(false);

    }
  }

  // Update an existing goal

  async function updateGoal(id, changes) {

    if (!authorized || busy) return;

    setBusy(true);
    setError('');

    try {

      const { data, error } = await db
        .from('life_goals')
        .update(changes)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setGoals(old =>
        old.map(goal =>
          goal.id === id ? data : goal
        )
      );

    } catch (err) {

      setError(err.message);

    } finally {

      setBusy(false);

    }
  }

  // Mark completed or incomplete

  function toggleGoal(goal) {

    updateGoal(goal.id, {
      completed: !goal.completed
    });

  }

  // Edit a goal

  function editGoal(goal) {

    if (!authorized || busy) return;

    const title = window.prompt(
      'Edit your goal:',
      goal.title
    );

    if (title === null) return;

    const cleaned = title.trim();

    if (!cleaned) return;

    if (cleaned.length > 300) {
      setError('Please use 300 characters or fewer.');
      return;
    }

    updateGoal(goal.id, {
      title: cleaned
    });

  }

  // Delete a goal

  async function deleteGoal(id) {

    if (!authorized || busy) return;

    if (!window.confirm('Delete this goal?')) {
      return;
    }

    setBusy(true);
    setError('');

    try {

      const { error } = await db
        .from('life_goals')
        .delete()
        .eq('id', id)
        .select('id')
        .single();

      if (error) throw error;

      setGoals(old =>
        old.filter(goal => goal.id !== id)
      );

    } catch (err) {

      setError(err.message);

    } finally {

      setBusy(false);

    }
  }

  const completed = goals.filter(
    goal => goal.completed
  ).length;

  return (

    <section className="list100-page">

      <h1>List 100</h1>

      <p className="list100-intro">

        Things I want to do before I die.
        A collection of dreams, experiences
        and goals I hope to accomplish.

      </p>

      <p className="list100-progress">

        Progress: {completed}/100.

        <span className="muted">
          {' '}({goals.length} goals listed)
        </span>

      </p>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {/* Owner-only controls */}

      {authorized && (

        <form
          className="goal-form"
          onSubmit={addGoal}
        >

          <input
            type="text"
            placeholder="Add something you want to accomplish..."
            aria-label="New life goal"
            value={newGoal}
            onChange={e =>
              setNewGoal(e.target.value)
            }
            maxLength={300}
            required
          />

          <button
            type="submit"
            disabled={
              busy || loading || !newGoal.trim()
            }
          >
            + Add
          </button>

        </form>

      )}

      {loading && <p>Loading goals...</p>}

      {!loading && !goals.length && !error && (

        <p className="muted">
          The list is waiting to be written.
        </p>

      )}

      {/* Numbered list */}

      <ol className="life-goals">

        {goals.map(goal => (

          <li key={goal.id}>

            <div className="goal-row">

              {authorized ? (

                <button
                  className={
                    'goal-status ' +
                    (goal.completed
                      ? 'completed'
                      : 'incomplete')
                  }
                  onClick={() => toggleGoal(goal)}
                  disabled={busy}
                  aria-label={
                    goal.completed
                      ? 'Mark as incomplete'
                      : 'Mark as completed'
                  }
                  aria-pressed={goal.completed}
                  title="Click to change status"
                >

                  {goal.completed ? '✓' : '✗'}

                </button>

              ) : (

                <span
                  className={
                    'goal-status ' +
                    (goal.completed
                      ? 'completed'
                      : 'incomplete')
                  }
                  aria-label={
                    goal.completed
                      ? 'Completed'
                      : 'Incomplete'
                  }
                >

                  {goal.completed ? '✓' : '✗'}

                </span>

              )}

              <span className="goal-title">
                {goal.title}
              </span>

              {authorized && (

                <div className="goal-actions">

                  <button
                    disabled={busy}
                    onClick={() => editGoal(goal)}
                  >
                    Edit
                  </button>

                  <button
                    disabled={busy}
                    onClick={() => deleteGoal(goal.id)}
                  >
                    Delete
                  </button>

                </div>

              )}

            </div>

          </li>

        ))}

      </ol>

      {authorized && goals.length > 0 && (

        <p className="muted goal-help">

          Click the ✓ or ✗ beside a goal
          to change its status.
          Your changes are saved automatically.

        </p>

      )}

    </section>

  );
}
