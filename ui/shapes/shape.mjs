import Component from "../component.mjs";
import { random, randomBetween, randomInt, pow, cos, sin } from "../../core/Util/Math.mjs";

class ShapeComponent extends Component.HTMLElement {
    static config = {
        properties: {
            width: { type: "int", default: 100, linked: true },
            height: { type: "int", default: 100, linked: true },
            color: { type: "string", default: "#000", linked: true }
        }
    };

    static get observed() {
        return {
            all: ["width", "height", "color"]
        };
    }

    static get style() {
        return [
            {
                ":host": {
                    display: "block",
                    width: "100%",
                    height: "100%"
                },
                ".shape": {
                    position: "absolute",
                    inset: "0",
                    backgroundColor: "var(--color, #000)",
                    clipPath: "var(--shape-clip, none)"
                }
            }
        ];
    }

    static html() {
        return `<div class="shape"></div>`;
    }

    shapeName = "shape";

    _defineShape() {
        return "none";
    }

    onFirstConnect() {
        this.updateShape();
    }

    onPropertyChanged() {
        this.updateShape();
    }

    updateShape() {
        if (!this.style) return;
        const clip = typeof this._defineShape === "function" ? this._defineShape() : "none";
        this.style.setProperty("--shape-clip", clip || "none");
        this.style.setProperty("--color", this.color || "#000");
    }
}

export default ShapeComponent;
