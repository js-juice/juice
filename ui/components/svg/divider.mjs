import Component from "../../component.mjs";
import Timeline from "../../../animation/timeline.mjs";
import Easing from "../../../animation/easing.mjs";

/**
 * <ui-section-divider>: an SVG band that separates two sections.
 *
 * Shapes are percent coordinates, so every preset can be replaced with `points="0,0 100,60"` (x,y
 * pairs in viewBox units, 0–100). `position="top"` mirrors the band for the top edge of a section;
 * `flip` mirrors it horizontally. `animate` uses the Juice animation timeline: `wave` morphs the
 * edge itself, `drift` sways it, `float` bobs the whole band.
 */
export const DIVIDER_SHAPES = {
    diagonal: { points: [[0, 0], [100, 100]], smooth: false },
    curve: { points: [[0, 0], [50, 100], [100, 0]], smooth: true },
    wave: { points: [[0, 35], [25, 65], [50, 35], [75, 65], [100, 35]], smooth: true },
    hills: { points: [[0, 70], [25, 30], [50, 70], [75, 30], [100, 70]], smooth: true },
    arch: { points: [[0, 100], [50, 0], [100, 100]], smooth: true },
    peaks: { points: [[0, 35], [25, 100], [50, 35], [75, 100], [100, 35]], smooth: false },
    clouds: { points: [[0, 46], [10, 28], [22, 36], [34, 18], [46, 28], [58, 14], [70, 24], [82, 16], [92, 32], [100, 26]], smooth: true }
};

const clamp = (value) => Math.min(100, Math.max(0, value));
const fmt = (value) => Number(value.toFixed(2));

/** "0,0 100,60 100,100" → [[0,0],[100,60],[100,100]]. Percent signs and spaces are tolerated. */
export function parsePoints(input) {
    if (typeof input !== "string") return [];
    return input
        .trim()
        .split(/\s+/)
        .map((pair) => pair.split(",").map((part) => Number.parseFloat(part.replace("%", ""))))
        .filter((pair) => pair.length === 2 && pair.every(Number.isFinite))
        .map(([x, y]) => [clamp(x), clamp(y)]);
}

/** Mirror a preset for the top edge or a flipped direction. */
export function orientPoints(points, { flip = false, position = "bottom" } = {}) {
    return points.map(([x, y]) => [flip ? 100 - x : x, position === "top" ? 100 - y : y]);
}

/** Catmull-Rom through the points, emitted as cubic Béziers, then closed along the band edge. */
export function buildPath(points, { smooth = true, position = "bottom" } = {}) {
    const pts = points.map(([x, y]) => [clamp(x), clamp(y)]);
    if (pts.length < 2) return "";
    const edge = position === "top" ? 0 : 100;
    let d = `M${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
    if (smooth) {
        for (let i = 0; i < pts.length - 1; i += 1) {
            const p0 = pts[i - 1] || pts[i];
            const p1 = pts[i];
            const p2 = pts[i + 1];
            const p3 = pts[i + 2] || p2;
            d += `C${fmt(p1[0] + (p2[0] - p0[0]) * 0.2)} ${fmt(p1[1] + (p2[1] - p0[1]) * 0.2)} ${fmt(p2[0] - (p3[0] - p1[0]) * 0.2)} ${fmt(p2[1] - (p3[1] - p1[1]) * 0.2)} ${fmt(p2[0])} ${fmt(p2[1])}`;
        }
    } else {
        for (let i = 1; i < pts.length; i += 1) d += `L${fmt(pts[i][0])} ${fmt(pts[i][1])}`;
    }
    return `${d}L100 ${edge}L0 ${edge}Z`;
}

export default class SectionDivider extends Component.HTMLElement {
    static tag = "ui-section-divider";
    static config = {
        properties: {
            shape: { type: "string", default: "diagonal" },
            points: { type: "string", default: "" },
            position: { type: "string", default: "bottom" },
            animate: { type: "string", default: "none" },
            duration: { type: "number", default: 8 }
        }
    };
    static get observed() { return { all: ["shape", "points", "position", "animate", "duration"], attributes: [] }; }

    static html() {
        return `<div id="frame" part="frame"><svg id="svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path id="shape" part="shape"></path></svg></div>`;
    }

    static get style() {
        return `
            :host { display:block; width:100%; height:var(--divider-height, 8rem); }
            #frame { width:100%; height:100%; }
            svg { display:block; width:100%; height:100%; }
            #shape { fill:var(--divider-color, currentColor); }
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

    pointsList() {
        const custom = parsePoints(this.points);
        const preset = DIVIDER_SHAPES[this.shape] || DIVIDER_SHAPES.diagonal;
        return custom.length >= 2 ? custom : preset.points;
    }

    paint(phase = 0) {
        const shape = this.ref("shape");
        if (!shape) return;
        const preset = DIVIDER_SHAPES[this.shape] || DIVIDER_SHAPES.diagonal;
        const custom = parsePoints(this.points);
        const smooth = custom.length >= 2 ? this.getAttribute("smooth") !== "false" : preset.smooth;
        let points = orientPoints(custom.length >= 2 ? custom : preset.points, {
            flip: this.hasAttribute("flip"),
            position: this.position
        });
        if (this.animate === "wave" && phase) {
            const envelope = 0.4 + 0.6 * Easing.easeInOutSine(0.5 + 0.5 * Math.sin(phase));
            points = points.map(([x, y], index) => [x, clamp(y + Math.sin(phase + index * 0.9) * 6 * envelope)]);
        }
        if (this.animate === "drift" && phase) {
            const shift = Easing.easeInOutSine(0.5 + 0.5 * Math.sin(phase)) * 2 - 1;
            points = points.map(([x, y]) => [x + shift * 2, y]);
        }
        shape.setAttribute("d", buildPath(points, { smooth, position: this.position }));
        const svg = this.ref("svg");
        if (svg) svg.style.transform = this.animate === "float" && phase ? `translateY(${Math.sin(phase) * 0.8}%)` : "";
    }

    start() {
        this.timeline?.cancel();
        this.timeline = null;
        if (this.animate === "none" || this.reduced) return;
        const duration = Math.max(1, Number(this.duration) || 8);
        this.timeline = new Timeline(this, { defer: true });
        this.timeline.update = (time) => this.paint((time.ms / 1000) * (Math.PI * 2) / duration);
        this.timeline.play();
    }
}

if (!customElements.get(SectionDivider.tag)) customElements.define(SectionDivider.tag, SectionDivider);
