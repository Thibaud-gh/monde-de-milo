import { isOddity, type Oddity, type Serving } from '../content/session3';
import { FoodArt } from './Art';

// The things Milo the waiter should not have brought, in the same frame as the foods.
export function OddArt({ item, className = '' }: { item: Oddity; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <path
        d={
          item === 'shoe' ? 'M58 44q-9-9 0-18t0-18m24 30q-8-8 0-15' : 'M40 44q-8-8 0-16t0-16m-18 40q-7-7 0-14'
        }
        stroke="#8FA65B"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {item === 'shoe' ? (
        <>
          <path
            d="M24 132V70q0-12 12-12h30q9 0 11 9l5 21q30 17 62 23 18 4 18 21Z"
            fill="#C4574B"
            stroke="#8E3B36"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M127 107q26 6 35 25h-46q-2-14 11-25Z" fill="#F5EFE0" stroke="#8E3B36" strokeWidth="3" />
          <path
            d="M20 132h144q6 0 6 7v6q0 9-9 9H27q-9 0-9-9v-6q0-7 2-7Z"
            fill="#F5EFE0"
            stroke="#8E3B36"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M24 74h46" stroke="#F5EFE0" strokeWidth="7" strokeLinecap="round" />
          <path
            d="m84 92 12-12m2 20 12-12m2 19 11-11"
            stroke="#F5EFE0"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M36 143h112"
            stroke="#D9CDB4"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="2 9"
          />
        </>
      ) : (
        <>
          <path
            d="m46 60 10 98q34 11 68 0l10-98Z"
            fill="#F5FBFC"
            fillOpacity=".8"
            stroke="#527C92"
            strokeWidth="4"
          />
          <path
            d="M72 150V50q0-20 21-23l33-5q17-2 20 12t-13 19l-25 8v89Z"
            fill="#F3ECDC"
            stroke="#8D8672"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M127 23q16-1 18 11t-13 18q-12-12-5-29Z" fill="#C4574B" />
          <path d="M72 50q2-18 20-22 4 14-6 24Z" fill="#C4574B" />
          <path d="M72 76h36M72 90h36" stroke="#C4574B" strokeWidth="6" />
          <path d="m50 96 7 60q33 9 66 0l7-60Z" fill="#A9B86A" fillOpacity=".72" />
          <ellipse cx="90" cy="96" rx="40" ry="7" fill="#C2CE85" fillOpacity=".8" />
          <path d="M46 60q44 16 88 0" stroke="#527C92" strokeWidth="4" strokeLinecap="round" />
          <g fill="#DDE6B0">
            <circle cx="62" cy="124" r="5" />
            <circle cx="116" cy="136" r="4" />
            <circle cx="64" cy="146" r="3" />
          </g>
        </>
      )}
    </svg>
  );
}

export function ServingArt({ item, className }: { item: Serving; className?: string }) {
  return isOddity(item) ? (
    <OddArt item={item} className={className} />
  ) : (
    <FoodArt food={item} className={className} />
  );
}
