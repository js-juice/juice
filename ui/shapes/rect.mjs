import ShapeComponent from "./shape.mjs";

// @preview <shape-rect style="width:140px;height:140px" color="#2d6cff"></shape-rect>

class ShapeRect extends ShapeComponent {
    static tag = "shape-rect";

    shapeName = "rect";

    _defineShape() {
        return "inset(0)";
    }
}

if (typeof customElements !== "undefined" && !customElements.get(ShapeRect.tag)) {
    customElements.define(ShapeRect.tag, ShapeRect);
}

export default ShapeRect;
