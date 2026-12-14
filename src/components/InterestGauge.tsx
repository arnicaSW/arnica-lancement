import { animate, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { interestGauge as G } from '../content';

/** Limite une valeur entre 0 et 1 */
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Emplacements des fleurs du jardin, dans l'ordre où elles poussent
 * (une nouvelle fleur toutes les `G.step` personnes au-delà de l'objectif).
 * x, y : pied de la fleur dans le dessin (240 × 160) · s : taille · back : arrière-plan (plus pâle).
 */
const GARDEN = [
  { x: 152, y: 136, s: 0.62, back: true },
  { x: 88, y: 136, s: 0.62, back: true },
  { x: 176, y: 152, s: 0.74, back: false },
  { x: 64, y: 152, s: 0.74, back: false },
  { x: 198, y: 134, s: 0.56, back: true },
  { x: 42, y: 134, s: 0.56, back: true },
  { x: 216, y: 154, s: 0.7, back: false },
  { x: 24, y: 154, s: 0.7, back: false },
  { x: 132, y: 128, s: 0.48, back: true },
  { x: 108, y: 128, s: 0.48, back: true },
  { x: 228, y: 138, s: 0.5, back: true },
  { x: 12, y: 138, s: 0.5, back: true },
  { x: 194, y: 146, s: 0.64, back: false },
  { x: 46, y: 146, s: 0.64, back: false },
  { x: 172, y: 128, s: 0.45, back: true },
  { x: 68, y: 128, s: 0.45, back: true },
  { x: 236, y: 152, s: 0.6, back: false },
  { x: 4, y: 152, s: 0.6, back: false },
  { x: 212, y: 128, s: 0.44, back: true },
  { x: 28, y: 128, s: 0.44, back: true },
] as const;

export const GARDEN_SIZE = GARDEN.length;

/**
 * Jauge des personnes intéressées.
 * Jusqu'à l'objectif : une pousse en pot grandit et fleurit.
 * Au-delà : une nouvelle fleur pousse autour du pot toutes les `G.step` personnes.
 */
export default function InterestGauge({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();
  // Valeur animée (nombre de personnes), de 0 jusqu'au compte réel
  const [value, setValue] = useState(reduce ? count : 0);
  const current = useRef(reduce ? count : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      current.current = count;
      setValue(count);
      return;
    }
    const controls = animate(current.current, count, {
      duration: current.current === 0 ? Math.min(1.8 + count / 400, 3) : 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        current.current = v;
        setValue(v);
      },
    });
    return () => controls.stop();
  }, [inView, count, reduce]);

  const shown = Math.round(value);
  // « 1 300 » : espace insécable entre les milliers (visible avec la police Fredoka)
  const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  const reached = count >= G.goal;
  const gardenFull = count >= G.goal + G.step * GARDEN_SIZE;

  // Jauge : vers l'objectif, puis vers la prochaine fleur
  const from = reached ? G.goal + Math.floor((count - G.goal) / G.step) * G.step : 0;
  const to = reached ? from + G.step : G.goal;
  const fill = gardenFull ? 1 : clamp01((value - (reached ? Math.max(from, G.goal) : 0)) / (to - from));
  const flowers = reached ? Math.floor((count - G.goal) / G.step) : 0;

  return (
    <div ref={ref} className="mt-10 rounded-3xl border border-brand-100 bg-white/80 p-5 shadow-lg shadow-brand-900/5 sm:p-6">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <Garden value={value} />
        <p className="pb-2" aria-hidden="true">
          {count > 0 && (
            <span className="block text-5xl leading-none font-bold text-brand-900 tabular-nums">{fmt(shown)}</span>
          )}
          <span className={`mt-1 block font-semibold text-brand-700 ${count === 0 ? 'text-lg' : ''}`}>{G.count(count)}</span>
          {flowers > 0 && (
            <span className="mt-1 block text-sm text-mint-700">{G.flowers(flowers + 1)}</span>
          )}
        </p>
      </div>

      {/* Jauge */}
      <div
        role="progressbar"
        aria-label={reached ? G.nextFlowerLabel : G.progressLabel}
        aria-valuemin={from}
        aria-valuemax={to}
        aria-valuenow={Math.min(count, to)}
        aria-valuetext={
          reached
            ? `${fmt(count)} ${G.count(count)}. ${gardenFull ? G.gardenFull : G.nextFlower(fmt(to))}`
            : `${count} ${G.count(count === 0 ? 2 : count)} ${G.of} ${G.goal}`
        }
        className="mt-4"
      >
        <div className="relative h-4 overflow-hidden rounded-full bg-brand-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-mint-500 via-mint-600 to-accent-600"
            style={{ width: `${Math.max(fill * 100, count > 0 ? 3 : 0)}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between gap-2 text-xs font-medium text-muted tabular-nums">
          <span>{fmt(from)}</span>
          <span className="text-right">
            {reached ? (gardenFull ? G.gardenFull : G.nextFlower(fmt(to))) : `${fmt(shown)} ${G.of} ${G.goal}`}
          </span>
        </div>
      </div>

      <p className={`mt-3 text-xs italic ${reached ? 'font-semibold text-mint-700' : 'text-muted'}`}>
        {reached ? G.reached : G.goalText}
      </p>
    </div>
  );
}

/* ── Dessin : pot principal + jardin ──────────────────────────── */
function Garden({ value }: { value: number }) {
  const t = clamp01(value / G.goal); // progression de la plante principale
  const extra = Math.max(0, value - G.goal); // personnes au-delà de l'objectif
  const garden = extra > 0 || value >= G.goal;
  // Avant l'objectif, on recadre sur le pot ; ensuite, on dévoile tout le parterre
  const viewBox = garden ? '0 0 240 160' : '60 0 120 160';

  const slots = GARDEN.map((slot, k) => ({ ...slot, p: clamp01((extra - k * G.step) / G.step) }));
  const back = slots.filter((s) => s.back && s.p > 0);
  const front = slots.filter((s) => !s.back && s.p > 0);

  return (
    <svg
      viewBox={viewBox}
      className={garden ? 'h-auto w-full max-w-[22rem] shrink-0' : 'h-40 w-32 shrink-0'}
      aria-hidden="true"
    >
      {garden && (
        <>
          {/* Parterre */}
          <path d="M-6 160 V136 C 40 122, 80 118, 120 119 C 160 118, 200 122, 246 136 V160 Z" fill="var(--color-mint-100)" />
          <path d="M-6 160 V148 C 40 138, 80 134, 120 135 C 160 134, 200 138, 246 148 V160 Z" fill="var(--color-mint-200)" opacity=".7" />
        </>
      )}

      {/* Fleurs d'arrière-plan */}
      {back.map((s, i) => (
        <g key={`b${i}`} transform={`translate(${s.x} ${s.y}) scale(${s.s})`} opacity=".85">
          <Stalk t={s.p} light />
        </g>
      ))}

      {/* Plante principale en pot */}
      <g transform="translate(120 126)">
        <Stalk t={t} />
      </g>
      <path d="M98 132H142L137 156H103Z" fill="var(--color-brand-600)" />
      <rect x="93" y="125" width="54" height="9" rx="3" fill="var(--color-brand-700)" />
      <ellipse cx="120" cy="126" rx="22" ry="2.5" fill="var(--color-brand-900)" opacity=".35" />

      {/* Fleurs de premier plan */}
      {front.map((s, i) => (
        <g key={`f${i}`} transform={`translate(${s.x} ${s.y}) scale(${s.s})`}>
          <Stalk t={s.p} />
        </g>
      ))}
    </svg>
  );
}

/**
 * Une tige qui pousse depuis (0,0) vers le haut selon t (0 → 1) :
 * pousse, feuilles, bouton, puis fleur d'arnica épanouie.
 */
function Stalk({ t, light = false }: { t: number; light?: boolean }) {
  const H = 14 + t * 86; // hauteur de la tige
  const stem = `M0 0 C 0 ${-H * 0.35}, -5 ${-H * 0.65}, 0 ${-H}`;
  const leaves = [
    { f: 0.28, th: 0, min: 0.65 },
    { f: 0.55, th: 0.2, min: 0 },
    { f: 0.8, th: 0.42, min: 0 },
  ];
  const bud = clamp01((t - 0.6) / 0.15);
  const bloom = clamp01((t - 0.78) / 0.22);
  const petal = light ? 'var(--color-accent-400)' : 'var(--color-accent-600)';

  return (
    <g>
      <path d={stem} fill="none" stroke="var(--color-mint-700)" strokeWidth="3.2" strokeLinecap="round" />
      {leaves.map((l, i) => {
        const s = l.min + (1 - l.min) * clamp01((t - l.th) / 0.14);
        if (s <= 0) return null;
        return (
          <g key={i} transform={`translate(0 ${-H * l.f}) scale(${s * (1 - i * 0.12)})`}>
            <path d="M0 0 Q-14 -2 -22 -12 Q-10 -14 0 0Z" fill="var(--color-mint-600)" />
            <path d="M0 0 Q14 -4 22 -14 Q10 -15 0 0Z" fill="var(--color-mint-500)" />
          </g>
        );
      })}
      {bud > 0 && (
        <g transform={`translate(0 ${-H})`}>
          {bloom > 0 && (
            <g transform={`scale(${0.7 * bloom}) rotate(${(1 - bloom) * -60})`} fill={petal}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <ellipse key={a} cx="0" cy="-15" rx="8" ry="14" transform={`rotate(${a})`} />
              ))}
            </g>
          )}
          <circle r={3 + bud * 2.5 + bloom * 3.5} fill={bloom > 0 ? 'var(--color-mint-600)' : 'var(--color-mint-500)'} />
        </g>
      )}
    </g>
  );
}
