import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { kotevniSchema, SCHEMA_SIRKA, SCHEMA_VYSKA } from './engine/schema';
/** Kotevní schéma: spáry desek, hmoždinky ve spárách (plné) a v ploše (prázdné). */
export function SchemaKotev({ n, popis }) {
    const s = kotevniSchema(n);
    const r = 34;
    return (_jsxs("figure", { className: "schema", children: [_jsxs("svg", { viewBox: `-20 -20 ${SCHEMA_SIRKA + 40} ${SCHEMA_VYSKA + 40}`, role: "img", "aria-label": `Kotevní schéma ${n} ks/m²`, children: [_jsx("rect", { x: 0, y: 0, width: SCHEMA_SIRKA, height: SCHEMA_VYSKA, fill: "#fafafa", stroke: "#bbb", strokeWidth: 6 }), s.spary.map(([a, b, c, d], i) => (_jsx("line", { x1: a, y1: b, x2: c, y2: d, stroke: "#888", strokeWidth: 8 }, i))), s.vPloše.map((b, i) => (_jsx("circle", { cx: b.x, cy: b.y, r: r, fill: "#fff", stroke: "#e40615", strokeWidth: 12 }, `p${i}`))), s.vSpare.map((b, i) => (_jsx("circle", { cx: b.x, cy: b.y, r: r, fill: "#e40615" }, `s${i}`)))] }), _jsxs("figcaption", { children: [popis, ": ", n, " ks/m\u00B2"] })] }));
}
