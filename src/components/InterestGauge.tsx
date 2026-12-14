import { animate, m, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { interestGauge as G } from '../content';

/** Limite une valeur entre 0 et 1 */
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Jauge des personnes intéressées : une pousse qui grandit, se couvre de feuilles,
 * forme un bouton puis fleurit en arnica quand l'objectif est atteint.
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
      duration: current.current === 0 ? 1.8 : 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        current.current = v;
        setValue(v);
      },
    });
    return () => controls.stop();
  }, [inView, count, reduce]);

  const t = clamp01(value / G.goal); // progression de 0 à 1 (pilote la plante)
  const shown = Math.round(value);
  const reached = count >= G.goal;

  return (
    <div ref={ref} className="mt-10 rounded-3xl border border-brand-100 bg-white/80 p-5 shadow-lg shadow-brand-900/5 sm:p-6">
      <div className="flex items-end gap-4">
        <Plant t={t} />
        <p className="pb-2" aria-hidden="true">
          {count > 0 && (
            <span className="block text-5xl leading-none font-bold text-brand-900 tabular-nums">{shown}</span>
          )}
          <span className={`mt-1 block font-semibold text-brand-700 ${count === 0 ? 'text-lg' : ''}`}>{G.count(count)}</span>
        </p>
      </div>

      {/* Jauge */}
      <div
        role="progressbar"
        aria-label={G.progressLabel}
        aria-valuemin={0}
        aria-valuemax={G.goal}
        aria-valuenow={Math.min(count, G.goal)}
        aria-valuetext={`${count} ${G.count(count === 0 ? 2 : count)} ${G.of} ${G.goal}`}
        className="mt-4"
      >
        <div className="relative h-4 overflow-hidden rounded-full bg-brand-100">
          <m.div
            className="h-full rounded-full bg-gradient-to-r from-mint-500 via-mint-600 to-accent-600"
            style={{ width: `${Math.max(t * 100, count > 0 ? 3 : 0)}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-xs font-medium text-muted tabular-nums">
          <span>0</span>
          <span>
            {shown} {G.of} {G.goal}
          </span>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted italic">{reached ? G.reached : G.goalText}</p>
    </div>
  );
}

/* ── La plante, dessinée selon la progression t (0 → 1) ───────── */
function Plant({ t }: { t: number }) {
  const base = 118; // haut du pot
  const H = 14 + t * 86; // hauteur de la tige
  const top = base - H;
  const stem = `M60 ${base} C 60 ${base - H * 0.35}, 55 ${base - H * 0.65}, 60 ${top}`;

  // Paires de feuilles : position le long de la tige, seuil d'apparition
  const leaves = [
    { f: 0.28, th: 0, min: 0.65 },
    { f: 0.55, th: 0.2, min: 0 },
    { f: 0.8, th: 0.42, min: 0 },
  ];
  const bud = clamp01((t - 0.6) / 0.15);
  const bloom = clamp01((t - 0.78) / 0.22);

  return (
    <svg viewBox="0 0 120 150" className="h-40 w-32 shrink-0" aria-hidden="true">
      {/* Tige */}
      <path d={stem} fill="none" stroke="var(--color-mint-700)" strokeWidth="3.2" strokeLinecap="round" />

      {/* Feuilles */}
      {leaves.map((l, i) => {
        const s = l.min + (1 - l.min) * clamp01((t - l.th) / 0.14);
        if (s <= 0) return null;
        const y = base - H * l.f;
        const size = 1 - i * 0.12;
        return (
          <g key={i} transform={`translate(60 ${y}) scale(${s * size})`}>
            <path d="M0 0 Q-14 -2 -22 -12 Q-10 -14 0 0Z" fill="var(--color-mint-600)" />
            <path d="M0 0 Q14 -4 22 -14 Q10 -15 0 0Z" fill="var(--color-mint-500)" />
          </g>
        );
      })}

      {/* Bouton puis fleur d'arnica au sommet */}
      {bud > 0 && (
        <g transform={`translate(60 ${top})`}>
          {bloom > 0 && (
            <g transform={`scale(${0.7 * bloom}) rotate(${(1 - bloom) * -60})`}>
              <g fill="var(--color-accent-600)">
                {[0, 60, 120, 180, 240, 300].map((a) => (
                  <ellipse key={a} cx="0" cy="-15" rx="8" ry="14" transform={`rotate(${a})`} />
                ))}
              </g>
            </g>
          )}
          <circle r={3 + bud * 2.5 + bloom * 3.5} fill={bloom > 0 ? 'var(--color-mint-600)' : 'var(--color-mint-500)'} />
        </g>
      )}

      {/* Pot */}
      <path d="M38 124H82L77 148H43Z" fill="var(--color-brand-600)" />
      <rect x="33" y={base - 1} width="54" height="9" rx="3" fill="var(--color-brand-700)" />
      <ellipse cx="60" cy={base} rx="22" ry="2.5" fill="var(--color-brand-900)" opacity=".35" />
    </svg>
  );
}
