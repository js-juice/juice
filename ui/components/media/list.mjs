import Component from "../../component.mjs";

// @preview <media-list style="width:160px;height:120px;display:block"><img slot="img" src="/vendor/juice/ui/components/media/assets/default.svg" alt="Preview" style="display:block;width:100%;height:120px;object-fit:contain"></media-list>

class MediaList extends Component.HTMLElement {
    static tag = "media-list";

    media = [];

    static config = {
        properties: {}
    };

    static get style() {
        return [
            {
                ":host": {
                    display: "block"
                },
                ".media-list-wrapper": {
                    position: "relative",
                    display: "block",
                    width: "100%",
                    height: "100%"
                }
            }
        ];
    }

    static html() {
        return `
            <div class="media-list-wrapper">
                <slot id="img-slot" name="img"></slot>
            </div>
        `;
    }
    constructor() {
        super();
    }

    onFirstConnect() {
        const children = Array.from(this.children);

        children.forEach((child) => {
            const tagname = child.tagName.toLowerCase();
            switch (tagname) {
                case "script":
                    if (child.getAttribute("type") === "application/json") {
                        const json = JSON.parse(child.textContent);
                        if (Array.isArray(json)) {
                            json.forEach((item) => {
                                if (item.type === "media-item") {
                                    this.media.push(item);
                                }
                            });
                        }
                    }
                    break;
                case "img":
                    break;
                case "media-item":
                    this.media.push(child);
                    break;
                default:
                    break;
            }
        });
    }
}

if (typeof customElements !== "undefined" && !customElements.get(MediaList.tag)) {
    customElements.define(MediaList.tag, MediaList);
}

export default MediaList;
