import { useState } from 'react';
import { SITE_NAME, SOCIALS } from '../site.js';

const INTERESTS = [
  'Mediation', 'Technology', 'Learning', 'Sitcoms',
  'E-ink', 'Mindfulness'
];

export default function About() {
  const [missing, setMissing] = useState(false);

  return (
    <section className="about-detail">
      <div className="about-portrait">
        {missing ? (
          <div className="literary-photo portrait-fallback">Profile photo unavailable</div>
        ) : (
          <img
            className="literary-photo"
            src={`${import.meta.env.BASE_URL}profile.jpg`}
            alt={SITE_NAME}
            onError={() => setMissing(true)}
          />
        )}
      </div>
      <p className="home-kicker">Behind the website</p>
      <h1>About me.</h1>
      Currently bored.
      {/* <p>
        I'm {SITE_NAME}, a curious person who enjoys discovering new ideas,
        reading widely and learning how things work.
      </p> */}
      <p>
        I built this website as a digital home for the things I care about:
        {/* books, personal projects, reflections, inspiration and the experiences
        I hope to have in my lifetime. A small part of the internet that feels my own. */}
      </p>
      <h2>Things I enjoy</h2>
      <div className="interest-tags">
        {INTERESTS.map(interest => <span key={interest}>{interest}</span>)}
      </div>
      <h2>What I'm working towards</h2>
     <h3>A better life ✮</h3>
      {/* <p>
        Trying to build useful things, explore more of the world and become
        someone who stays curious even when life gets difficult. I value
        learning, independence, creativity and meaningful experiences.
      </p> */}
      <p>
        My <a href="#/books"><u>bookshelf</u></a> documents my reading journey,
        my <a href="#/list100"><u>List 100</u></a> keeps track of my ...
        
        and my <a href="#/inspo"><u>Inspo page</u></a> collects things that inspire me.
      </p>
      <h2>Find me elsewhere</h2>
      <div className="about-socials">
        {SOCIALS.map(social => social.url ? (
          <a key={social.name} href={social.url}
             target={social.url.startsWith('mailto:') ? undefined : '_blank'}
             rel="noopener noreferrer">
            <span className="social-symbol" aria-hidden="true">{social.symbol}</span>
            <span>{social.name}</span>
            <span className="social-arrow" aria-hidden="true">↗</span>
          </a>
        ) : (
          <span key={social.name} className="social-placeholder" title="Profile link coming soon">
            <span className="social-symbol" aria-hidden="true">{social.symbol}</span>
            <span>{social.name}</span>
            <small>Coming soon</small>
          </span>
        )
       
        )}
      </div>
    </section>
  );
}
