import { ECOTWIST_MAX, kotevniSchema, SCHEMA_SIRKA, SCHEMA_VYSKA } from './engine/schema';

/** Kotevní schéma: spáry desek, hmoždinky ve spárách i v ploše. */
export function SchemaKotev({ n, popis, ecotwist }: { n: number; popis: string; ecotwist?: boolean }) {
  if (ecotwist && n > ECOTWIST_MAX)
    return (
      <figure className="schema">
        <figcaption>
          {popis}: {n} ks/m², kotevní plán výrobce je jen do {ECOTWIST_MAX} ks/m²
        </figcaption>
      </figure>
    );
  const s = kotevniSchema(n, ecotwist);
  const r = 34;
  return (
    <figure className="schema">
      <svg viewBox={`-20 -20 ${SCHEMA_SIRKA + 40} ${SCHEMA_VYSKA + 40}`} role="img" aria-label={`Kotevní schéma ${n} ks/m²`}>
        <rect x={0} y={0} width={SCHEMA_SIRKA} height={SCHEMA_VYSKA} fill="#fafafa" stroke="#bbb" strokeWidth={6} />
        {s.spary.map(([a, b, c, d], i) => (
          <line key={i} x1={a} y1={b} x2={c} y2={d} stroke="#888" strokeWidth={8} />
        ))}
        {s.vPloše.map((b, i) => (
          <circle key={`p${i}`} cx={b.x} cy={b.y} r={r} fill="#e40615" />
        ))}
        {s.vSpare.map((b, i) => (
          <circle key={`s${i}`} cx={b.x} cy={b.y} r={r} fill="#e40615" />
        ))}
      </svg>
      <figcaption>
        {popis}: {n} ks/m²
      </figcaption>
    </figure>
  );
}
