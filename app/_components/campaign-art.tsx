import { BearMark } from "./bear-mark";
import c from "./premium-home.module.css";

// All drawings are on the paper, outside the printable artwork.
export const campaign = [
  { phrase: "tu clase.", slug: "azul-marino", design: "number27", secondary: "granate", name: "LUCÍA" },
  { phrase: "tu graduación.", slug: "granate", design: "x", secondary: "azul-marino", name: "DANI" },
  { phrase: "tu viaje.", slug: "azul-cielo", design: "number27", secondary: "granate", name: "LUCÍA" },
  { phrase: "tu peña.", slug: "verde-botella", design: "torredonjimeno", secondary: "azul-cielo", name: "" },
  { phrase: "tu equipo.", slug: "negro", design: "number10", secondary: "gris", name: "ALEX" },
  { phrase: "tus amigos.", slug: "rosa", design: "colegas", secondary: "verde-oliva", name: "" },
  { phrase: "tu grupo.", slug: "verde-oliva", design: "x", secondary: "azul-marino", name: "SOFÍA" },
] as const;

export function CampaignWords({ index, exiting }: { index: number; exiting?: boolean }) {
  const [pronoun, noun] = campaign[index].phrase.split(" ");
  return <span className={c.words} data-long={index === 1 || undefined} data-exiting={exiting || undefined}>
    <span>para</span>{" "}<span>{pronoun}</span>{" "}<span>{noun}</span>
  </span>;
}

function Stamp({ index }: { index: number }) {
  const labels = [
    <span key="class">Promo<b>’27</b></span>,
    <svg key="grad" viewBox="0 0 80 70" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M5 26 39 9l36 15-35 16ZM19 34v15q20 16 42 0V33" />
      <path d="m41 24 24 4v17m-3 10 3-9 4 9Z" />
    </svg>,
    <svg key="trip" viewBox="0 0 80 70" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M66 21c-6-25-49-18-43 9q2 11 22 29 18-21 21-38Z" />
      <circle cx="44.7" cy="25" r="7.5" /><path d="M29 52C-7 61 39 74 66 62q10-5-7-10" />
    </svg>,
    <span key="fiesta">¡De<b>fiesta!</b></span>,
    <span key="team">Equipo<b>Nº 10</b></span>,
    <BearMark key="friends" />,
    <span key="all">Todos<b>a una</b></span>,
  ];
  return <div className={c.stamp} data-stamp={index}>
    <svg viewBox="0 0 120 120" className={c.seal}>
      <path d="M60 2 69 10 80 5 86 16 98 15 100 27 111 31 109 43 118 50 112 60 118 70 109 77 111 89 100 93 98 105 86 104 80 115 69 110 60 118 51 110 40 115 34 104 22 105 20 93 9 89 11 77 2 70 8 60 2 50 11 43 9 31 20 27 22 15 34 16 40 5 51 10Z"
        fill="var(--lime)" stroke="currentColor" strokeWidth="1.5" />
    </svg>
    {labels[index]}
  </div>;
}

export function CampaignArt({ index }: { index: number }) {
  return <div aria-hidden="true" className={c.art}>
    <svg className={c.sketch} viewBox="0 0 600 460" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3">
      {index === 0 && <>
        <path d="M53 115l-9-24-24 8 17-18-12-19 22 10 15-20-4 26 19 10-23 2zM81 42l-3-15m13 20 9-10m-3 23 14 2" />
        <path d="M525 177q20-11 38-41m-28 53 34-15m-25 28 20-5" />
        <path stroke="white" d="M387 23q-6 28-25 29 23 3 26 27 1-24 24-27-23-4-25-29ZM429 55l-3 14m-7-8 17 2" />
      </>}
      {index === 1 && <g>
        <path d="M23 118 42 110M24 96 39 98M39 77 49 90M396 34q38-19 29 1T398 43q9-22 52-12M545 171l21-18m-14 32 27-4" />
        <path stroke="white" strokeWidth="7" d="m64 45-8 9m331 24 10-4m-282-41 4 13m430 98-3-12" />
      </g>}
      {index === 2 && <>
        <path pathLength="1" className={c.route} d="M21 227C31 96 5 35 89 46Q139 49 103 80C48 116 15 14 178 26S344 141 490 76" />
        <path fill="white" d="m386 75 55-20-26 52-6-22zM409 85l32-30" />
      </>}
      {index === 3 && <>
        <path d="M10 22q126 98 328-21M515 159q47 28 77-1" />
        <path fill="var(--lime)" d="m31 36 7 44 31-28Zm79 24 16 41 22-41Zm80-5 24 36 14-44Zm76-19 30 29 7-44Zm264 130 10 27 14-22Z" />
        <path fill="white" d="m70 52 13 39 25-32Zm80 8 24 42 14-46Zm79-13 30 32 6-43Zm328 124 17 24 7-30Z" />
      </>}
      {index === 4 && <g stroke="white" strokeWidth="2.5">
        <path d="M16 367V34h570v385H16v-67m287-317v383M17 136h86v176H17m566-176h-86v176h86" />
        <circle cx="303" cy="226" r="80" />
      </g>}
      {index === 5 && <>
        <path d="M61 117C-2 92 31 43 53 75c13-41 58-19 8 42ZM389 56l10-25m6 31 18-15m-8 28 23-5M538 175q20-5 25-27m-21 39 31-13" />
        <path stroke="white" d="M73 33q-1 16-13 20 15-1 17 13 2-13 13-16-14-1-17-17Z" />
      </>}
      {index === 6 && <>
        <path d="M20 119q15-58 58-67M51 47l30 1-12 26M383 32l1 20m12-7 10-14m2 25 15-6" />
        <path stroke="white" d="M521 160q16-10 34-6 34 6-2 25-17 8-16-8 3-11 36 22" />
      </>}
    </svg>
    <Stamp index={index} />
  </div>;
}
