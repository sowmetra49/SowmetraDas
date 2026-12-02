
export default function Home() {
  return (
    <section className="home-page">

      <div className="hero">

        <p className="eyebrow">
          A personal space on the internet
        </p>

        <h1>
          Life, in<br />
          <em>little moments.</em>
        </h1>

        <p className="hero-intro">
          A small collection of thoughts, memories,
          books and things I discover along the way.
        </p>

        <a className="primary-link" href="#/blog">
          Enter my journal ↗
        </a>

        <p className="muted private-note">
          Private journal · Sign-in required
        </p>

      </div>

      <section className="about-space">

        <h2>About this space</h2>

        <p>
          A place to write, reflect, learn and remember.
          No noise, no distractions. Just words.
        </p>

      </section>

    </section>
  );
}
