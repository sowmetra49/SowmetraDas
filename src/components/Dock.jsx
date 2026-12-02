
/* Japanese minimalist navigation icons */

const paths = {

  // Traditional Japanese house

  home: (
    <>
      <path d="M2 10 L12 1 L22 10 Z" />
      <path d="M4 10 V22 H20 V10" />
      <rect x="9" y="14" width="6" height="5" />
    </>
  ),

  // Daruma doll

  about: (
    <>
      <ellipse
        cx="12"
        cy="12"
        rx="9"
        ry="11"
      />

      <rect
        x="5.5"
        y="4"
        width="13"
        height="10"
        rx="5"
      />

      <circle
        cx="9"
        cy="8.5"
        r="1"
        fill="currentColor"
        stroke="none"
      />

      <circle
        cx="15"
        cy="8.5"
        r="1"
        fill="currentColor"
        stroke="none"
      />

      <path d="M11 11 H13" />

      <path d="M8.5 17 L8 20" />
      <path d="M12 17 V20" />
      <path d="M15.5 17 L16 20" />
    </>
  ),

  // Minimal Japanese leaf

  blog: (
    <>
      <path
        d="M12 2
           C9 6 5 11 5 15
           C5 19 9 20 12 19
           C16 20 19 17 19 14
           C19 9 15 5 12 2 Z"
      />

      <path d="M12 2 V23" />
      <path d="M6 12 L12 17" />
      <path d="M12 11 L16 7" />
    </>
  ),

  // Japanese folding fan

  books: (
    <>
      <path
        d="M1 20
           A11 11 0 0 1 23 20
           Z"
      />

      <path
        d="M8 20
           A4 4 0 0 1 16 20"
      />

      <path d="M9 17 L4 12" />
      <path d="M10 16 L8 10" />
      <path d="M12 16 V9" />
      <path d="M14 16 L16 10" />
      <path d="M15 17 L20 12" />

      <circle
        cx="12"
        cy="20"
        r="1.5"
        fill="currentColor"
      />
    </>
  ),

  // Japanese Shoji window

  projects: (
    <>
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="0.8"
      />

      <path d="M2 12 H22" />
      <path d="M9 2 V12" />
      <path d="M15 12 V22" />
    </>
  ),

  // Mount Fuji

  list100: (
    <>
      <path
        d="M1 21
           L10 3
           H14
           L23 21
           Z"
      />

      <path
        d="M6.5 10
           L9 13
           L12 10
           L15 13
           L17.5 10"
      />
    </>
  ),

  // Sakura blossom

  inspo: (
    <>
      {[0, 72, 144, 216, 288].map(angle => (
        <path
          key={angle}
          d="M12 12
             Q5 6 9.5 1.5
             L12 4
             L14.5 1.5
             Q19 6 12 12"
          transform={`rotate(${angle} 12 12)`}
        />
      ))}

      <circle
        cx="12"
        cy="12"
        r="1.2"
        fill="currentColor"
        stroke="none"
      />
    </>
  )

};


/* Icon component */

function DockIcon({ name }) {

  return (

    <svg
      viewBox="0 0 24 24"
      width="28"
      height="28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >

      {paths[name]}

    </svg>

  );

}


/* Main navigation dock */

export default function Dock({ page, navigation }) {

  return (

    <nav
      className="mac-dock"
      aria-label="Main navigation"
    >

      {navigation
        .filter(([id]) => id !== 'mindfulness')
        .map(([id, label]) => (

          <a
            key={id}
            href={id === 'home' ? '#/' : `#/${id}`}
            className="mac-dock-link"
            aria-current={
              page === id ? 'page' : undefined
            }
            aria-label={label}
          >

            <span
              className="dock-tooltip"
              aria-hidden="true"
            >
              {label}
            </span>

            <span className="dock-tile">

              <DockIcon name={id} />

            </span>

            <span
              className="dock-mobile-label"
              aria-hidden="true"
            >
              {label}
            </span>

            <span
              className="dock-dot"
              aria-hidden="true"
            />

          </a>

        ))}

    </nav>

  );

}
