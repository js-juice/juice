import ShapeComponent from "./shape.mjs";
import { random, randomBetween, randomInt, pow, cos, sin } from "../../core/Util/Math.mjs";

// @preview <shape-polygon style="width:140px;height:140px" color="#2d6cff"></shape-polygon>

class ShapePolygon extends ShapeComponent {
    static tag = "shape-polygon";

    shapeName = "polygon";

    static config = {
        properties: Object.assign({}, ShapeComponent.config.properties, {
            points: {
                type: "array[vector]",
                linked: true,
                default: [
                    { x: 50, y: 0 },
                    { x: 100, y: 100 },
                    { x: 0, y: 100 }
                ]
            }
        })
    };

    _defineShape() {
        const list =
            Array.isArray(this.points) && this.points.length
                ? this.points
                : [
                      { x: 50, y: 0 },
                      { x: 100, y: 100 },
                      { x: 0, y: 100 }
                  ];
        const points = list.map((point) => `${point.x}% ${point.y}%`).join(", ");
        return `polygon(${points})`;
    }
}

if (typeof customElements !== "undefined" && !customElements.get(ShapePolygon.tag)) {
    customElements.define(ShapePolygon.tag, ShapePolygon);
}

export default ShapePolygon;
