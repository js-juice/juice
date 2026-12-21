import Component from "../../component.mjs";
const defaultIcon = new URL("./assets/default.svg", import.meta.url).href;

// @preview <media-thumbnail width="160" height="120" style="width:160px;height:120px" src="/vendor/juice/ui/components/media/assets/default.svg"></media-thumbnail>

class MediaThumbnail extends Component.HTMLElement {
    static tag = "media-thumbnail";
    static config = {
        tag: "media-thumbnail",
        properties: {
            mediaSrc: { type: "url", default: "", null: true, linked: "media-src" },
            src: { type: "url", default: "", null: true, linked: true, render: true },
            width: { type: "int", null: true, linked: true },
            height: { type: "int", null: true, linked: true },
            aspect: { type: "number", null: true, linked: true }
        }
    };

    static get observed() {
        return {
            all: ["mediaSrc", "src", "width", "height", "aspect"]
        };
    }

    static get style() {
        return [
            {
                ":host": {
                    display: "block",
                    position: "relative",
                    width: "var(--width, auto)",
                    height: "var(--height, auto)",
                    border: "1px solid #d2d2d2",
                    overflow: "hidden"
                },
                "#html": {
                    height: "100%"
                },
                "#thumbnail": {
                    display: "block",
                    position: "relative",
                    width: "100%",
                    height: "100%"
                },
                "#image": {
                    display: "block",
                    width: "100%",
                    height: "100%",
                    objectFit: "contain"
                },
                "#thumbnail.default": {
                    display: "block",
                    position: "absolute",
                    top: "0",
                    left: "0",
                    width: "100%",
                    height: "100%",
                    maskImage: `url(${defaultIcon})`,
                    maskSize: "contain",
                    maskPosition: "center",
                    maskRepeat: "no-repeat",
                    background: "#d2d2d2"
                }
            }
        ];
    }

    static html() {
        return `
        <div id="thumbnail" class="default" part="thumbnail">
            <div class="active" part="active">
                <slot name="active"></slot>
            </div>
            <img id="image" alt="" part="image">
        </div>
        <div class="metadata" part="metadata">
            <slot></slot>
        </div>
        `;
    }

    constructor() {
        super();
    }

    onFirstConnect() {
        this.updateThumbnail();
    }

    onPropertyChanged() {
        this.updateThumbnail();
    }

    updateThumbnail() {
        if (!this.style) return;
        if (this.width) this.style.setProperty("--width", `${this.width}px`);
        if (this.height) this.style.setProperty("--height", `${this.height}px`);
        const src = this.src || this.mediaSrc || "";
        const image = this.ref("image");
        const thumbnail = this.ref("thumbnail");
        if (image) {
            image.src = src;
            image.style.display = src ? "block" : "none";
        }
        if (thumbnail) thumbnail.classList.toggle("default", !src);
    }
}

if (typeof customElements !== "undefined" && !customElements.get(MediaThumbnail.tag)) {
    customElements.define(MediaThumbnail.tag, MediaThumbnail);
}

export default MediaThumbnail;
