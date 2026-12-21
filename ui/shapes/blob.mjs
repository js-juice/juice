import ShapeComponent from "./shape.mjs";
import { randomBetween } from "../../core/Util/Math.mjs";

// @preview <shape-blob style="width:140px;height:140px" points="7" radius="60" variance="14" color="#2d6cff"></shape-blob>

class ShapeBlob extends ShapeComponent {
    static tag = "shape-blob";

    static config = {
        properties: Object.assign({}, ShapeComponent.config.properties, {
            points: { type: "int", default: 5, linked: true },
            depth: { type: "int", default: 3, linked: true },
            radius: { type: "int", default: 50, linked: true },
            variance: { type: "int", default: 20, linked: true }
        })
    };

    static get observed() {
        return {
            all: ["points", "depth", "radius", "variance", "color"]
        };
    }

    shapeName = "shape";

    _defineShape() {
        const count = Math.max(3, Math.round(Number(this.points) || 5));
        const radius = Math.max(1, Number(this.radius) || 50);
        const variance = Math.max(0, Number(this.variance) || 0);
        const depth = Math.max(0, Math.min(5, Math.round(Number(this.depth) || 0)));

        let points = [];
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const length = Math.max(1, radius + randomBetween(-variance, variance)) * 0.5;
            points.push({
                x: 50 + Math.cos(angle) * length,
                y: 50 + Math.sin(angle) * length
            });
        }

        for (let step = 0; step < depth; step++) {
            const rounded = [];
            for (let i = 0; i < points.length; i++) {
                const current = points[i];
                const next = points[(i + 1) % points.length];
                rounded.push({
                    x: current.x * 0.75 + next.x * 0.25,
                    y: current.y * 0.75 + next.y * 0.25
                });
                rounded.push({
                    x: current.x * 0.25 + next.x * 0.75,
                    y: current.y * 0.25 + next.y * 0.75
                });
            }
            points = rounded;
        }

        this.clipPath = `polygon(${points.map((point) => `${point.x.toFixed(2)}% ${point.y.toFixed(2)}%`).join(", ")})`;
        return this.clipPath;
    }
}

if (typeof customElements !== "undefined" && !customElements.get(ShapeBlob.tag)) {
    customElements.define(ShapeBlob.tag, ShapeBlob);
}

export default ShapeBlob;
