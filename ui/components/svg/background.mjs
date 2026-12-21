import Component from "../../component.mjs";
import Timeline from "../../../animation/timeline.mjs";
import Easing from "../../../animation/easing.mjs";

/**
 * <ui-section-background>: a tiled or layered SVG backdrop for a section.
 *
 * Patterns are drawn in a repeating tile, so `size` (tile in px), `width` (stroke/dot weight) and
 * `angle` (diagonal tile rotation) are the only geometry knobs. `waves` draws layered curves instead
 * of a tile. `animate` drifts the tiles or waves with the Juice animation timeline; `pulse` fades the
 * whole layer. Colours come from `color` (the drawing colour) and the host's own background.
 */
const clampNumber = (value, min, max, fallback) => {
    const number = Number.parseFloat(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};

/** A seamless sine band across two viewBox periods, so a one-period drift never shows a seam. */
export function wavePath(y, amplitude, period = 100) {
    let d = `M0 ${Number(y.toFixed(2))}`;
    for (let x = 2; x <= period * 2; x += 2) {
        d += `L${x} ${Number((y + Math.sin((x / period) * Math.PI * 2) * amplitude).toFixed(2))}`;
    }
    return d;
}

export default class SectionBackground extends Component.HTMLElement {
    static tag = "ui-section-background";
    static config = {
        properties: {
            pattern: { type: "string", default: "dots" },
            animate: { type: "string", default: "none" },
            duration: { type: "number", default: 20 }
        }
    };
    static get observed() { return { all: ["pattern", "animate", "duration"], attributes: [] }; }

    static html() {
        return `<svg id="svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs id="defs"></defs><rect id="fill" width="100%" height="100%"></rect><g id="waves"></g></svg>`;
    }

    static get style() {
        return `
            :host { display:block; width:100%; height:100%; overflow:hidden; }
            #svg { display:block; width:100%; height:100%; }
            #fill { pointer-events:none; }
        `;
    }

    onFirstConnect() {
        this.paint();
        this.start();
    }

    onAttributeChanged() {
        this.paint();
        this.start();
    }

    onPropertyChanged() {
        this.paint();
        this.start();
    }

    onDisconnect() {
        this.timeline?.cancel();
        this.timeline = null;
    }

    get reduced() {
        return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    paint(phase = 0) {
        const defs = this.ref("defs");
        const fill = this.ref("fill");
        const waves = this.ref("waves");
        if (!defs || !fill || !waves) return;

        const color = this.getAttribute("color") || "currentColor";
        const size = clampNumber(this.getAttribute("size"), 8, 400, 24);
        const weight = clampNumber(this.getAttribute("width"), 0.5, 40, 1.5);
        const angle = clampNumber(this.getAttribute("angle"), 0, 180, 45);
        const pattern = this.pattern;
        const drift = this.animate === "drift" && phase ? (phase / (Math.PI * 2)) * size : 0;

        if (pattern === "waves") {
            const amplitude = clampNumber(this.getAttribute("amplitude"), 0, 30, 8);
            defs.innerHTML = "";
            fill.setAttribute("fill", "none");
            const bands = [0, 1, 2].map((index) => `<path d="${wavePath(30 + index * 20, amplitude + index * 2)}" fill="none" stroke="${color}" stroke-width="${weight}"/>`).join("");
            waves.innerHTML = bands;
            waves.setAttribute("transform", `translate(${-((drift * 2) % 100)} 0)`);
            waves.style.opacity = "";
            return;
        }

        waves.innerHTML = "";
        const tile = {
            dots: `<circle cx="${size / 2}" cy="${size / 2}" r="${weight}" fill="${color}"/>`,
            grid: `<path d="M${size} 0H0V${size}" fill="none" stroke="${color}" stroke-width="${weight}"/>`,
            lines: `<path d="M0 ${size}L${size} 0" fill="none" stroke="${color}" stroke-width="${weight}"/>`
        }[pattern] || "";
        defs.innerHTML = `<pattern id="tile" patternUnits="userSpaceOnUse" width="${size}" height="${size}" patternTransform="rotate(${angle}) translate(${drift % size} ${drift % size})">${tile}</pattern>`;
        fill.setAttribute("fill", "url(#tile)");
    }

    start() {
        this.timeline?.cancel();
        this.timeline = null;
        if (this.animate === "none" || this.reduced) return;
        const duration = Math.max(1, Number(this.duration) || 20);
        this.timeline = new Timeline(this, { defer: true });
        this.timeline.update = (time) => {
            const phase = (time.ms / 1000) * (Math.PI * 2) / duration;
            if (this.animate === "pulse") this.style.opacity = String(0.45 + Easing.easeInOutSine(0.5 + 0.5 * Math.sin(phase)) * 0.55);
            else this.paint(phase);
        };
        this.timeline.play();
    }
}

if (!customElements.get(SectionBackground.tag)) customElements.define(SectionBackground.tag, SectionBackground);
