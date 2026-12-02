
import { useState } from 'react';

export default function Home() {

  const [imageMissing, setImageMissing] = useState(false);

  return (
    <section className="home-page">

      <div className="profile-wrap">

        {imageMissing ? (
          <div className="profile-placeholder">
            Your profile photo
          </div>
        ) : (
          <img
            className="profile-photo"
            src={`${import.meta.env.BASE_URL}profile.jpg`}
            alt="Sowmetra"
            onError={() => setImageMissing(true)}
          />
        )}

      </div>

      <div className="biography">

        <p>
          Hello! I'm Sowmetra. Welcome to my little
          corner of the internet.
        </p>

        <p>
          I enjoy reading, learning new things,
          exploring ideas and understanding the
          world around me.
        </p>

        <p>
          I created this website as a place to
          document my thoughts, experiences,
          interests and the things I discover
          along the way.
        </p>

      

        <p>
          You can explore my
          {' '}
          <a href="#/books">bookshelf</a>,
          see what I'm working on in
          {' '}
          <a href="#/projects">projects</a>,
          or spend some quiet time in the
          {' '}
          <a href="#/mindfulness">mindfulness corner</a>.
        </p>

        <p>
          This website, like myself, is always
          a work in progress.
        </p>

        <p className="signature">
          — Sowmetra
        </p>

      </div>

    </section>
  );
}
