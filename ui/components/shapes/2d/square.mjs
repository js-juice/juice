import Shape2d from "./shape2d.mjs";

// @preview <shape-square width="120" height="120" size="120" bg="#2d6cff"></shape-square>

class SquareComponent extends Shape2d {
    static tag = "shape-square";

    static get style() {
        return {
            ".square": {}
        };
    }

    static html() {
        return `<div class="bg square width height rotation scale"></div>`;
    }
}

if (typeof customElements !== "undefined" && !customElements.get(SquareComponent.tag)) {
    customElements.define(SquareComponent.tag, SquareComponent);
}

export default SquareComponent;
