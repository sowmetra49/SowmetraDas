
import { useEffect, useRef, useState } from 'react';
import { db } from '../supabase.js';

const MODES = [
  ['focus', 'Focus'],
  ['short', 'Short break'],
  ['long', 'Long break']
];

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  return (
    String(minutes).padStart(2, '0') + ':' +
    String(rest).padStart(2, '0')
  );
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  return hours
    ? `${hours}h ${minutes % 60}m`
    : `${minutes}m`;
}

function startOfDay(daysAgo = 0) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);

  return date;
}

export default function Mindfulness({ authorized }) {

  // Timer settings

  const [durations, setDurations] = useState({
    focus: 25,
    short: 5,
    long: 15
  });

  const [mode, setMode] = useState('focus');
  const [remaining, setRemaining] = useState(1500);
  const [endAt, setEndAt] = useState(null);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState(
    'One thing at a time.'
  );

  const run = useRef(null);
  const panel = useRef(null);

  // Background image

  const [background, setBackground] = useState('');
  const imageURL = useRef('');

  // Audio settings

  const [ambience, setAmbience] = useState('off');
  const [volume, setVolume] = useState(40);
  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const [desktopAlerts, setDesktopAlerts] = useState(false);

  const audio = useRef(null);
  const ambientSource = useRef(null);
  const ambientGain = useRef(null);

  // Private cloud data

  const [sessions, setSessions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [taskName, setTaskName] = useState('');
  const [taskBusy, setTaskBusy] = useState(false);
  const [cloudMessage, setCloudMessage] = useState('');
  const [pending, setPending] = useState([]);

  // Load private statistics and tasks

  async function refreshCloud() {

    if (!authorized || !db) return;

    try {

      const [sessionResult, taskResult] =
        await Promise.all([

          db.from('focus_sessions')
            .select('id,duration_seconds,completed_at')
            .gte(
              'completed_at',
              startOfDay(6).toISOString()
            )
            .order('completed_at', {
              ascending: false
            }),

          db.from('focus_tasks')
            .select('id,label,done,created_at')
            .order('created_at')

        ]);

      if (sessionResult.error) {
        throw sessionResult.error;
      }

      if (taskResult.error) {
        throw taskResult.error;
      }

      setSessions(sessionResult.data);
      setTasks(taskResult.data);

    } catch (error) {

      setCloudMessage(
        'Unable to load cloud data: ' + error.message
      );
    }
  }

  useEffect(() => {

    if (authorized) {

      setCloudMessage('');
      refreshCloud();

    } else {

      setSessions([]);
      setTasks([]);
      setTaskName('');
      setPending([]);
      setCloudMessage('');

    }

  }, [authorized]);

  // Save completed focus sessions

  async function saveSession(record) {

    if (!authorized || !db) return;

    try {

      const { error } = await db
        .from('focus_sessions')
        .upsert(record, { onConflict: 'id' });

      if (error) throw error;

      setPending(old =>
        old.filter(item => item.id !== record.id)
      );

      setCloudMessage('Focus session saved.');

      await refreshCloud();

    } catch (error) {

      setPending(old => [
        ...old.filter(item => item.id !== record.id),
        record
      ]);

      setCloudMessage(
        'Session could not be saved. Use Retry below.'
      );
    }
  }

  // Create the audio engine

  function getAudio() {

    const AudioEngine =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!AudioEngine) return null;

    if (!audio.current) {
      audio.current = new AudioEngine();
    }

    audio.current.resume().catch(() => {});

    return audio.current;
  }

  function stopAmbient() {

    if (ambientSource.current) {

      try {
        ambientSource.current.stop();
      } catch {}

      ambientSource.current.disconnect();
      ambientSource.current = null;
    }

    if (ambientGain.current) {
      ambientGain.current.disconnect();
      ambientGain.current = null;
    }
  }

  // Generate soft ambient noise

  function changeAmbience(value) {

    stopAmbient();
    setAmbience(value);

    if (value === 'off') return;

    try {

      const context = getAudio();

      if (!context) {
        setAmbience('off');
        setStatus('Audio is unavailable.');
        return;
      }

      const length = context.sampleRate * 3;

      const buffer = context.createBuffer(
        1, length, context.sampleRate
      );

      const samples = buffer.getChannelData(0);

      for (let i = 0; i < length; i++) {
        samples[i] = Math.random() * 2 - 1;
      }

      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();

      source.buffer = buffer;
      source.loop = true;

      filter.type = 'lowpass';

      filter.frequency.value =
        value === 'rain' ? 1600 : 380;

      gain.gain.value = volume / 100 * 0.22;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(context.destination);

      source.start();

      ambientSource.current = source;
      ambientGain.current = gain;

    } catch {

      setStatus('Ambient audio could not start.');
      setAmbience('off');
    }
  }

  useEffect(() => {

    if (ambientGain.current) {
      ambientGain.current.gain.value =
        volume / 100 * 0.22;
    }

  }, [volume]);

  // Play a gentle completion sound

  function playAlarm() {

    if (!alarmEnabled || !audio.current) return;

    const context = audio.current;

    if (context.state !== 'running') return;

    [523, 659, 784].forEach((frequency, index) => {

      const oscillator = context.createOscillator();
      const gain = context.createGain();

      const start =
        context.currentTime + index * 0.3;

      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(0.001, start);

      gain.gain.linearRampToValueAtTime(
        Math.max(0.001, volume / 100 * 0.12),
        start + 0.03
      );

      gain.gain.exponentialRampToValueAtTime(
        0.001,
        start + 0.65
      );

      oscillator.connect(gain);
      gain.connect(context.destination);

      oscillator.start(start);
      oscillator.stop(start + 0.7);

      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };

    });
  }

  // Desktop notifications

  async function enableNotifications() {

    if (!('Notification' in window)) {
      setStatus(
        'Desktop notifications are not supported here.'
      );
      return;
    }

    try {

      const permission =
        await Notification.requestPermission();

      setDesktopAlerts(permission === 'granted');

      setStatus(
        permission === 'granted'
          ? 'Desktop notifications enabled.'
          : 'Notification permission was not granted.'
      );

    } catch {

      setStatus('Could not enable notifications.');

    }
  }

  // Start or resume timer

  function startTimer() {

    if (endAt) return;

    try {
      getAudio();
    } catch {}

    const seconds =
      remaining > 0
        ? remaining
        : durations[mode] * 60;

    if (!run.current) {

      run.current = {
        id: crypto.randomUUID(),
        mode,
        duration: seconds,
        owner: authorized
      };

    }

    setRemaining(seconds);
    setEndAt(Date.now() + seconds * 1000);

    setStatus(
      mode === 'focus'
        ? 'Stay present. You have time.'
        : 'Rest for a little while.'
    );
  }

  // Pause timer

  function pauseTimer() {

    if (!endAt) return;

    const seconds = Math.ceil(
      (endAt - Date.now()) / 1000
    );

    if (seconds <= 0) return;

    setRemaining(seconds);
    setEndAt(null);
    setStatus('Session paused.');
  }

  // Reset and change modes

  function resetTimer() {

    setEndAt(null);
    setRemaining(durations[mode] * 60);

    run.current = null;

    setStatus('Ready for a fresh start.');
  }

  function changeMode(nextMode) {

    setEndAt(null);
    setMode(nextMode);
    setRemaining(durations[nextMode] * 60);

    run.current = null;

    setStatus('One thing at a time.');
  }

  // Apply custom timer durations

  function applyDurations(event) {

    event.preventDefault();

    if (endAt) return;

    const values = new FormData(event.currentTarget);

    const next = {
      focus: Number(values.get('focus')),
      short: Number(values.get('short')),
      long: Number(values.get('long'))
    };

    if (
      Object.values(next).some(value =>
        !Number.isInteger(value) ||
        value < 1 ||
        value > 120
      )
    ) return;

    setDurations(next);
    setRemaining(next[mode] * 60);

    run.current = null;

    setStatus('Timer settings updated.');
  }

  // Accurate countdown using the target time

  useEffect(() => {

    if (!endAt) return;

    function tick() {

      const seconds = Math.max(
        0,
        Math.ceil((endAt - Date.now()) / 1000)
      );

      setRemaining(seconds);

      if (seconds !== 0 || !run.current) return;

      const finished = run.current;

      run.current = null;

      setEndAt(null);

      setStatus(
        finished.mode === 'focus'
          ? 'Focus session complete. Take a break.'
          : 'Break complete. Ready to focus?'
      );

      playAlarm();

      if (
        desktopAlerts &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {

        try {

          new Notification(
            finished.mode === 'focus'
              ? 'Focus session complete'
              : 'Break complete'
          );

        } catch {}
      }

      if (finished.mode === 'focus') {

        setCompleted(old => old + 1);

        if (authorized && finished.owner) {

          saveSession({
            id: finished.id,
            duration_seconds: finished.duration,
            completed_at: new Date(endAt).toISOString()
          });

        }
      }
    }

    const interval = window.setInterval(tick, 250);

    tick();

    return () => window.clearInterval(interval);

  }, [
    endAt,
    authorized,
    alarmEnabled,
    desktopAlerts,
    volume
  ]);

  // Custom background from your device

  function changeBackground(event) {

    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStatus('Choose an image file.');
      return;
    }

    if (imageURL.current) {
      URL.revokeObjectURL(imageURL.current);
    }

    imageURL.current = URL.createObjectURL(file);

    setBackground(imageURL.current);
  }

  function restoreBackground() {

    if (imageURL.current) {
      URL.revokeObjectURL(imageURL.current);
    }

    imageURL.current = '';
    setBackground('');
  }

  // Fullscreen timer

  async function toggleFullscreen() {

    try {

      if (document.fullscreenElement) {

        await document.exitFullscreen();

      } else if (panel.current?.requestFullscreen) {

        await panel.current.requestFullscreen();

      } else {

        setStatus(
          'Fullscreen is unavailable on this browser.'
        );
      }

    } catch {

      setStatus('Could not enter fullscreen.');

    }
  }

  // Add, complete and remove tasks

  async function taskAction(action) {

    if (!authorized || !db || taskBusy) return;

    setTaskBusy(true);
    setCloudMessage('');

    try {

      const { error } = await action();

      if (error) throw error;

      await refreshCloud();

    } catch (error) {

      setCloudMessage(error.message);

    } finally {

      setTaskBusy(false);
    }
  }

  function addTask(event) {

    event.preventDefault();

    const label = taskName.trim();

    if (!label) return;

    taskAction(async () => {

      const result = await db
        .from('focus_tasks')
        .insert({ label });

      if (!result.error) setTaskName('');

      return result;
    });
  }

  function toggleTask(task) {

    taskAction(() =>
      db.from('focus_tasks')
        .update({ done: !task.done })
        .eq('id', task.id)
    );
  }

  function removeTask(id) {

    if (!window.confirm('Remove this task?')) return;

    taskAction(() =>
      db.from('focus_tasks')
        .delete()
        .eq('id', id)
    );
  }

  // Clean up audio and images

  useEffect(() => {

    return () => {

      stopAmbient();

      if (audio.current) {
        audio.current.close().catch(() => {});
        audio.current = null;
      }

      if (imageURL.current) {
        URL.revokeObjectURL(imageURL.current);
      }
    };

  }, []);

  // Calculate focus statistics

  const todaySessions = sessions.filter(item =>
    new Date(item.completed_at) >= startOfDay()
  );

  const weeklySessions = sessions.filter(item =>
    new Date(item.completed_at) >= startOfDay(6)
  );

  const todaySeconds = todaySessions.reduce(
    (sum, item) => sum + item.duration_seconds,
    0
  );

  const weekSeconds = weeklySessions.reduce(
    (sum, item) => sum + item.duration_seconds,
    0
  );

  const progress = Math.min(
    100,
    Math.max(
      0,
      100 * (
        1 - remaining / (durations[mode] * 60)
      )
    )
  );

  return (
    <section className="mindfulness-page">

      <h1>Mindfulness</h1>

      <p className="muted">
        A little space to slow down and focus.
      </p>

      {/* Main timer */}

      <div
        ref={panel}
        className="timer-panel"
        style={background ? {
          backgroundImage:
            `linear-gradient(#0004, #0009), ` +
            `url("${background}")`
        } : undefined}
      >

        {!background && (

          <svg
            className="landscape"
            viewBox="0 0 700 400"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >

            <circle
              cx="565" cy="65" r="32"
              fill="#e8e2c6" opacity=".8"
            />

            <path
              d="M0 190L100 100 170 170 270 60
              390 180 520 100 700 190V400H0Z"
              fill="#a8bcb3" opacity=".6"
            />

            <path
              d="M0 230L135 135 245 225 370 150
              500 225 610 140 700 190V400H0Z"
              fill="#607e70"
            />

            <path
              d="M0 280L95 205 190 275 330 215
              470 280 610 200 700 260V400H0Z"
              fill="#3d6250"
            />

            <path
              d="M0 350L115 290 240 345 370 285
              480 340 610 290 700 330V400H0Z"
              fill="#254435"
            />

            <g fill="#19392b">
              <path d="M10 390h76L48 190Z" />
              <path d="M64 400h95L111 235Z" />
              <path d="M570 400h80L610 205Z" />
              <path d="M630 400h70L665 175Z" />
            </g>

          </svg>

        )}

        <div className="timer-content">

          <p className="timer-eyebrow">
            BE HERE. BE PRESENT.
          </p>

          <div className="timer-modes">

            {MODES.map(([value, label]) => (

              <button
                key={value}
                className={mode === value ? 'active' : ''}
                disabled={Boolean(endAt)}
                onClick={() => changeMode(value)}
              >
                {label}
              </button>

            ))}

          </div>

          <div className="timer-digits" role="timer">
            {formatTime(remaining)}
          </div>

          <div className="timer-progress">

            <div style={{ width: `${progress}%` }} />

          </div>

          <p className="timer-status" role="status">
            {status}
          </p>

          <div className="timer-controls">

            <button
              className="timer-start"
              onClick={endAt ? pauseTimer : startTimer}
            >
              {endAt
                ? 'Ⅱ Pause'
                : run.current
                  ? '▷ Resume'
                  : '▷ Start'}
            </button>

            <button
              className="timer-icon"
              onClick={resetTimer}
              title="Reset timer"
              aria-label="Reset timer"
            >
              ↻
            </button>

            <button
              className="timer-icon"
              onClick={toggleFullscreen}
              title="Toggle fullscreen"
              aria-label="Toggle fullscreen"
            >
              ⛶
            </button>

          </div>

          <div className="sound-controls">

            <label htmlFor="ambience">Sound</label>

            <select
              id="ambience"
              value={ambience}
              onChange={e =>
                changeAmbience(e.target.value)
              }
            >
              <option value="off">Silent</option>
              <option value="rain">Rain ambience</option>
              <option value="forest">Soft forest noise</option>
            </select>

            <label htmlFor="volume">Volume</label>

            <input
              id="volume"
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={e =>
                setVolume(Number(e.target.value))
              }
            />

          </div>

          <p className="timer-count">
            {completed} focus sessions this visit
          </p>

        </div>

      </div>

      {/* Timer settings */}

      <details className="timer-settings">

        <summary>Timer settings & appearance</summary>

        <form onSubmit={applyDurations}>

          <div className="duration-grid">

            {MODES.map(([value, label]) => (

              <label key={value}>

                {label} (min)

                <input
                  name={value}
                  type="number"
                  min="1"
                  max="120"
                  defaultValue={durations[value]}
                  disabled={Boolean(endAt)}
                  required
                />

              </label>

            ))}

          </div>

          <button disabled={Boolean(endAt)}>
            Apply durations
          </button>

        </form>

        <hr />

        <label className="check-label">

          <input
            type="checkbox"
            checked={alarmEnabled}
            onChange={e =>
              setAlarmEnabled(e.target.checked)
            }
          />

          Play a sound when the timer ends

        </label>

        <button onClick={enableNotifications}>
          {desktopAlerts
            ? 'Desktop alerts enabled'
            : 'Enable desktop alerts'}
        </button>

        <hr />

        <label htmlFor="custom-background">
          Upload a custom background
        </label>

        <input
          id="custom-background"
          type="file"
          accept="image/*"
          onChange={changeBackground}
        />

        <button onClick={restoreBackground}>
          Restore nature background
        </button>

        <p className="muted">
          Your background stays on this device
          for the current visit.
        </p>

      </details>

      {/* Private focus dashboard */}

      {authorized ? (

        <>

          <div className="focus-heading">

            <h2>My focus statistics</h2>

            <button onClick={refreshCloud}>
              Refresh
            </button>

          </div>

          <div className="stats-grid">

            <div>
              <p>Today's focus</p>
              <strong>{formatDuration(todaySeconds)}</strong>
            </div>

            <div>
              <p>Last 7 days</p>
              <strong>{formatDuration(weekSeconds)}</strong>
            </div>

            <div>
              <p>Sessions today</p>
              <strong>{todaySessions.length}</strong>
            </div>

          </div>

          {cloudMessage && (

            <p role="status" className="muted">
              {cloudMessage}
            </p>

          )}

          {pending.length > 0 && (

            <button onClick={async () => {

              for (const record of pending) {
                await saveSession(record);
              }

            }}>
              Retry unsaved sessions ({pending.length})
            </button>

          )}

          <section className="tasks-section">

            <h2>My tasks</h2>

            <p className="muted">
              {tasks.filter(task => task.done).length}
              {' / '}
              {tasks.length} completed
            </p>

            {tasks.map(task => (

              <div
                className="task-row"
                key={task.id}
              >

                <label className="check-label">

                  <input
                    type="checkbox"
                    checked={task.done}
                    disabled={taskBusy}
                    onChange={() => toggleTask(task)}
                  />

                  <span className={
                    task.done ? 'task-done' : ''
                  }>
                    {task.label}
                  </span>

                </label>

                <button
                  disabled={taskBusy}
                  onClick={() => removeTask(task.id)}
                  aria-label={`Remove ${task.label}`}
                >
                  ×
                </button>

              </div>

            ))}

            <form className="task-form" onSubmit={addTask}>

              <input
                placeholder="What would you like to do?"
                aria-label="New task"
                maxLength={200}
                value={taskName}
                onChange={e =>
                  setTaskName(e.target.value)
                }
                required
              />

              <button disabled={
                taskBusy || !taskName.trim()
              }>
                + Add
              </button>

            </form>

          </section>

          <p className="muted">
            Your focus statistics and tasks are
            saved privately in Supabase.
          </p>

        </>

      ) : (

        <div className="private-note">

          <p>
            <a href="#/blog">Sign in</a> with your
            private blog account, then return here
            to save focus sessions and access your tasks.
          </p>

        </div>

      )}

    </section>
  );
}
