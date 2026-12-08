import type { ChapterPicture, ThemeId } from '../content/chapters';
import { foods } from '../content/week1';
import { BasketArt, FoodArt } from './Art';
import { miloActs } from './rig/acts';
import { MiloFigure, type MiloAct } from './rig/Figures';
import { EYES } from './rig/MiloRig';

// Milo waves from his garden, pleased to see her.
const hello: MiloAct = { pose: { ...miloActs.wave.pose, eyes: EYES.happy }, play: miloActs.wave.play };

// The second place in Milo's world: the garden behind the café, where the games are
// about moving.
export function GardenScene({ className = '' }: { className?: string }) {
  const flags = ['#365878', '#F8D767', '#D9534F', '#65885C'];
  return (
    <svg className={className} viewBox="0 0 1100 530" aria-hidden="true">
      <rect width="1100" height="530" fill="#CCE5EA" />
      <circle cx="1022" cy="112" r="44" fill="#F8D767" />
      <path
        d="M1022 46v-16m0 164v-16m66-66h12m-160 0h16m112-48 12-12m-124 124 12-12m100 0 12 12M960 50l14 14"
        stroke="#F8D767"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M118 150q30-40 62-8 30-24 54 9 20 2 18 20H104q-8-18 14-21Z" fill="#FFF9ED" />
      <path d="M640 96q22-28 46-6 22-17 40 6 15 2 13 15H630q-6-13 10-15Z" fill="#FFF9ED" />
      <path d="M0 330c120-70 230-60 330-10 110-70 250-70 370-6 120-60 260-50 400 16v200H0Z" fill="#97B6A3" />
      <path d="M0 372c160-50 300-46 430-6 190-56 430-52 670 14v150H0Z" fill="#B8CDA8" />

      {/* The back of the café, with its awning. */}
      <path d="M40 228h230v176H40Z" fill="#FFF9ED" stroke="#D8B8A0" strokeWidth="4" />
      <path d="M24 228 60 170h190l36 58Z" fill="#BF9064" />
      <path d="M118 404V300q37-34 74 0v104Z" fill="#6D929D" />
      <circle cx="180" cy="356" r="5" fill="#F8D767" />
      <path d="M30 238h250v22H30Z" fill="#F8D767" />
      {Array.from({ length: 5 }, (_, i) => (
        <path key={i} d={`M${30 + i * 50} 238h25v30q-12 14-25 0Z`} fill="#365878" />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <path key={i} d={`M${55 + i * 50} 238h25v30q-12 14-25 0Z`} fill="#F8D767" />
      ))}

      {/* An apple tree. */}
      <path d="M842 420q14-90-6-170h48q-18 84-4 170Z" fill="#A97D59" />
      <circle cx="800" cy="232" r="66" fill="#65885C" />
      <circle cx="892" cy="216" r="78" fill="#65885C" />
      <circle cx="850" cy="160" r="70" fill="#7A9B6C" />
      <circle cx="936" cy="262" r="50" fill="#7A9B6C" />
      {[
        [806, 236],
        [872, 176],
        [926, 250],
        [860, 264],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="12" fill="#BB4044" />
      ))}

      {/* A picket fence along the lawn. */}
      <path d="M280 372h520M280 398h520" stroke="#FFF9ED" strokeWidth="9" />
      {Array.from({ length: 14 }, (_, i) => (
        <path
          key={i}
          d={`M${292 + i * 38} 414v-58l10-12 10 12v58Z`}
          fill="#FFF9ED"
          stroke="#D8B8A0"
          strokeWidth="2"
        />
      ))}

      <path d="M0 414h1100v116H0Z" fill="#8FB07A" />
      <path
        d="M60 452l8-18 8 18m150 30 8-18 8 18m560-46 8-18 8 18m130 50 8-18 8 18M330 500l8-18 8 18m330-10 8-18 8 18"
        fill="none"
        stroke="#65885C"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {[
        [120, 486, '#D9534F'],
        [300, 446, '#F8D767'],
        [900, 496, '#FFF9ED'],
        [1010, 452, '#D9534F'],
      ].map(([x, y, colour]) => (
        <g key={`${x}`}>
          <path d={`M${x} ${y}v26`} stroke="#65885C" strokeWidth="4" strokeLinecap="round" />
          <circle cx={x} cy={y} r="11" fill={colour as string} />
          <circle cx={x} cy={y} r="4.5" fill="#E8BB43" />
        </g>
      ))}

      <MiloFigure act={hello} x={390} y={112} width={320} height={350} />

      {/* A ball and a skipping rope, ready for the games. */}
      <path
        d="M700 478c40 30 96 28 132-6"
        fill="none"
        stroke="#D9534F"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M692 470l16 14m116-22 16 14" stroke="#365878" strokeWidth="13" strokeLinecap="round" />
      <circle cx="300" cy="462" r="40" fill="#F8D767" />
      <path d="M262 452q38 22 76-2M290 424q-14 38 6 76" fill="none" stroke="#D9534F" strokeWidth="7" />
      <ellipse cx="300" cy="506" rx="38" ry="6" fill="#65885C" opacity=".35" />

      {/* Bunting across the top, where the café has its awning. */}
      <path d="M0 14q550 70 1100 0" fill="none" stroke="#775134" strokeWidth="3" />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 30 + i * 68;
        const y = 14 + 35 * (1 - ((x + 22 - 550) / 550) ** 2);
        return <path key={i} d={`M${x} ${y - 2}h44l-22 40Z`} fill={flags[i % flags.length]} />;
      })}
      <g transform="rotate(-4 550 108)">
        <rect x="425" y="76" width="250" height="59" rx="5" fill="#FFF9ED" />
        <text x="550" y="116" textAnchor="middle" fontFamily="Delius, cursive" fontSize="30" fill="#263B59">
          Le jardin de Milo
        </text>
      </g>
    </svg>
  );
}

// The picture on a chapter's tile: a food in the café, something from the games in the garden.
export function ChapterArt({ picture }: { picture: ChapterPicture }) {
  if (picture in foods) return <FoodArt food={picture as keyof typeof foods} />;
  if (picture === 'picnic') return <BasketArt />;
  return (
    <svg viewBox="0 0 180 180" fill="none" aria-hidden="true">
      {picture === 'ball' && (
        <>
          <path
            d="M22 150q20-96 50-96t44 70"
            stroke="#9DB2C1"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="2 14"
          />
          <ellipse cx="124" cy="160" rx="34" ry="7" fill="#6D929D" opacity=".3" />
          <circle cx="124" cy="112" r="42" fill="#F8D767" />
          <path d="M84 100q40 24 80 0M114 71q-16 42 6 82" stroke="#D9534F" strokeWidth="8" />
        </>
      )}
      {picture === 'bear' && (
        <>
          <circle cx="44" cy="52" r="24" fill="#B47D4F" />
          <circle cx="136" cy="52" r="24" fill="#B47D4F" />
          <circle cx="44" cy="52" r="13" fill="#DEB78B" />
          <circle cx="136" cy="52" r="13" fill="#DEB78B" />
          <path d="M30 96c0-40 28-62 60-62s60 22 60 62c0 42-26 66-60 66s-60-24-60-66" fill="#C18B58" />
          <ellipse cx="90" cy="118" rx="35" ry="29" fill="#E8C7A0" />
          <ellipse cx="62" cy="88" rx="5" ry="7" fill="#47362F" />
          <ellipse cx="118" cy="88" rx="5" ry="7" fill="#47362F" />
          <path
            d="M90 118v8m-12 2q6 9 12 0 6 9 12 0"
            stroke="#47362F"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <ellipse cx="90" cy="108" rx="12" ry="8.5" fill="#47362F" />
          {/* A paw on the nose. */}
          <path d="M162 170q-30-18-52-50" stroke="#C18B58" strokeWidth="26" strokeLinecap="round" />
          <circle cx="107" cy="116" r="15" fill="#B47D4F" />
        </>
      )}
      {/* A hand and a foot. */}
      {picture === 'body' && (
        <>
          <g stroke="#F8D767" strokeWidth="16" strokeLinecap="round">
            <path d="M40 98 28 62M55 90l-5-46M71 89l3-47M86 95l10-40M86 122l24-18" />
          </g>
          <ellipse cx="62" cy="116" rx="31" ry="32" fill="#F8D767" />
          <ellipse cx="130" cy="118" rx="23" ry="38" fill="#6D929D" transform="rotate(8 130 118)" />
          {[
            [116, 70, 10],
            [131, 65, 8],
            [144, 68, 7],
            [154, 75, 6.5],
            [161, 85, 6],
          ].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} fill="#6D929D" />
          ))}
        </>
      )}
    </svg>
  );
}

// The small picture on each place's button.
export function PlaceArt({ theme }: { theme: ThemeId }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      {theme === 'cafe' ? (
        <>
          <path d="M8 20h32v22H8Z" fill="#FFF9ED" stroke="#6D929D" strokeWidth="2" />
          <path d="M20 42V30h8v12Z" fill="#6D929D" />
          <path d="M5 10h38v8H5Z" fill="#F8D767" />
          {[5, 20.2, 35.4].map(x => (
            <path key={x} d={`M${x} 10h7.6v12q-3.8 5-7.6 0Z`} fill="#365878" />
          ))}
          {[12.6, 27.8].map(x => (
            <path key={x} d={`M${x} 10h7.6v12q-3.8 5-7.6 0Z`} fill="#F8D767" />
          ))}
        </>
      ) : (
        <>
          <path d="M2 42q22-12 44 0v4H2Z" fill="#8FB07A" />
          <path d="M22 42q3-12-1-20h7q-3 9-1 20Z" fill="#A97D59" />
          <circle cx="17" cy="20" r="10" fill="#65885C" />
          <circle cx="31" cy="18" r="12" fill="#65885C" />
          <circle cx="24" cy="11" r="10" fill="#7A9B6C" />
          <circle cx="18" cy="21" r="2.6" fill="#BB4044" />
          <circle cx="32" cy="15" r="2.6" fill="#BB4044" />
        </>
      )}
    </svg>
  );
}
