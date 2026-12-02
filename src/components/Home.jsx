// import { useState } from 'react';
// import { SITE_NAME } from '../site.js';

// export default function Home() {
//   const [missing, setMissing] = useState(false);

//   return (
//     <section className="literary-home">
//       <div className="literary-copy">
//         <p className="home-kicker">A little corner of the internet</p>
//         <h1>Hey there,</h1>
//         <p>I'm {SITE_NAME}. Welcome </p>
//         <p>
          
//         </p>
//         <p>
//          .
//         </p>
//         <p className="home-quote">The mystery of human existence lies not in just staying alive, but in finding something to live for.</p>
       
//         {/* <a className="about-text-link" href="#/about">A little more about me ↗</a> */}
//       </div>
//       <div className="literary-portrait">
//         {missing ? (
//           <div className="literary-photo portrait-fallback">Your profile photo</div>
//         ) : (
//           <img
//             className="literary-photo"
//             src={`${import.meta.env.BASE_URL}profile.jpg`}
//             alt={SITE_NAME}
//             onError={() => setMissing(true)}
//           />
//         )}
//       </div>
//     </section>
//   );
// }

import { SITE_NAME } from '../site.js';

export default function Home() {
  return (
    <section className="landing-home">
      <h1>{SITE_NAME}</h1>
    </section>
  );
}