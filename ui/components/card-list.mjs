import Component from "../component.mjs";
import "../../forms/components/input-button.mjs";

/** Slotted cards retain their content and events. CSS variables provide responsive sizing. */
export default class CardList extends Component.HTMLElement {
    static tag = "card-list";
    static config = {
        shadow: false,
        renderable: false,
        properties: {
            direction: { type: "string" },
            wrap: { type: "exists" },
            columns: { type: "string" },
            rows: { type: "string" },
            overflow: { type: "string" },
            transition: { type: "string" },
            control: { type: "string" },
            gap: { type: "string" },
            "pagination-gap": { type: "string" },
            "pagination-class": { type: "string" },
            "pagination-active-class": { type: "string" },
            "pagination-hover-class": { type: "string" }
        }
    };
    static get observed() { return { all: [], attributes: Object.keys(this.config.properties) }; }
    ref(name) { return this.querySelector(':scope > [data-card-list="' + name + '"]') || this.querySelector(':scope > .card-list-controls [data-card-list="' + name + '"]'); }
    onFirstConnect() {
        if (!this.ref("viewport")) return;
        this._connected = true;
        this.ref("previous").addEventListener("click", () => this.previous());
        this.ref("next").addEventListener("click", () => this.next());
        const viewport = this.ref("viewport");
        // A captured pager (dots, thumbnails) is slotted in. Its items are the source's own markup, so
        // they only need paging and the current-page flag wired to them.
        const pagination = this.querySelector(':scope > .card-list-pagination');
        if (pagination && pagination.children.length) {
            const items = [...pagination.children];
            this._paginationItems = items;
            items.forEach((item, index) => {
                item.addEventListener("click", (event) => {
                    event.preventDefault();
                    this.page(index);
                });
                // The hover design is a class, so it is toggled while the pointer is over an item.
                item.addEventListener("pointerenter", () => this.togglePaginationHover(item, true));
                item.addEventListener("pointerleave", () => this.togglePaginationHover(item, false));
            });
            viewport.addEventListener("scroll", () => this.markPage(items), { passive: true });
            this.markPage(items);
        }
        viewport.addEventListener("keydown", (event) => {
            if (event.target !== viewport) return;
            const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
            if (delta) { event.preventDefault(); this.move(delta); }
        });
        viewport.addEventListener("pointermove", (event) => {
            if (this.getAttribute("control") !== "follow-mouse" || event.pointerType !== "mouse") return;
            const vertical = this.vertical;
            const rect = viewport.getBoundingClientRect();
            const size = vertical ? rect.height : rect.width;
            if (!size) return;
            const ratio = Math.max(0, Math.min(1, (vertical ? event.clientY - rect.top : event.clientX - rect.left) / size));
            viewport.scrollTo({ [vertical ? "top" : "left"]: ratio * (vertical ? viewport.scrollHeight - viewport.clientHeight : viewport.scrollWidth - viewport.clientWidth), behavior: "instant" });
        });
        this.syncLayout();
    }
    onConnect() { if (this._connected) this.syncLayout(); }
    onAttributeChanged() { if (this._connected) this.syncLayout(); }
    onDisconnect() { this._animation?.cancel(); }
    get vertical() { return ["column", "grid"].includes(this.getAttribute("direction")); }
    syncLayout() {
        if (!this.ref("viewport")) return;
        const count = (name) => {
            const value = Number(this.getAttribute(name));
            return Number.isInteger(value) && value >= 1 && value <= 20 ? value : null;
        };
        const columns = count("columns"), rows = count("rows");
        const gap = this.getAttribute("gap");
        if (gap && CSS.supports("gap", gap)) this.style.setProperty("--card-list-gap", gap);
        else this.style.removeProperty("--card-list-gap");
        const set = (key, value) => value === null ? this.style.removeProperty(key) : this.style.setProperty(key, value);
        set("--card-list-columns", columns);
        set("--card-list-item-width", columns ? `calc((100% - (${columns - 1} * var(--card-list-gap))) / ${columns})` : null);
        set("--card-list-viewport-height", rows ? `calc(${rows} * var(--card-list-height) + ${rows - 1} * var(--card-list-gap))` : null);
        const paginationGap = this.getAttribute("pagination-gap");
        if (paginationGap && CSS.supports("gap", paginationGap)) this.style.setProperty("--card-list-pagination-gap", paginationGap);
        else this.style.removeProperty("--card-list-pagination-gap");
        this.applyPaginationState(this._paginationIndex ?? 0);
    }
    paginationClass(name) {
        const value = this.getAttribute(name);
        return value && value.trim() !== "" ? value.trim() : null;
    }
    // A captured pager item is often a wrapper (li) around the control that carries the design, so
    // the design classes go on the control when there is one.
    paginationTarget(item) { return item.matches("button, a") ? item : item.querySelector("button, a") || item; }
    togglePaginationHover(item, on) {
        const hover = this.paginationClass("pagination-hover-class");
        const target = this.paginationTarget(item);
        if (!hover || !target) return;
        if (on) target.classList.add(hover);
        else target.classList.remove(hover);
    }
    applyPaginationState(index) {
        const items = this._paginationItems || [];
        if (!items.length) return;
        const base = this.paginationClass("pagination-class");
        const active = this.paginationClass("pagination-active-class");
        items.forEach((item, itemIndex) => {
            const current = itemIndex === index;
            const target = this.paginationTarget(item);
            // The active design replaces the inactive one rather than stacking on it.
            if (base) target.classList.add(base);
            if (active && current) target.classList.add(active);
            else if (active) target.classList.remove(active);
            if (base && active && base !== active && current) target.classList.remove(base);
            if (current) item.setAttribute("aria-current", "true");
            else item.removeAttribute("aria-current");
        });
    }
    page(index) {
        const viewport = this.ref("viewport");
        if (!viewport) return;
        const vertical = this.vertical;
        const size = (vertical ? viewport.clientHeight : viewport.clientWidth) + (parseFloat(getComputedStyle(viewport).gap) || 0);
        if (!size) return;
        const maximum = vertical ? viewport.scrollHeight - viewport.clientHeight : viewport.scrollWidth - viewport.clientWidth;
        const target = Math.max(0, Math.min(maximum, index * size));
        viewport.scrollTo({ [vertical ? "top" : "left"]: target, behavior: "smooth" });
    }
    markPage(items) {
        const viewport = this.ref("viewport");
        if (!viewport) return;
        const vertical = this.vertical;
        const size = (vertical ? viewport.clientHeight : viewport.clientWidth) + (parseFloat(getComputedStyle(viewport).gap) || 0);
        if (!size) return;
        const position = vertical ? viewport.scrollTop : viewport.scrollLeft;
        const current = Math.max(0, Math.min(items.length - 1, Math.round(position / size)));
        this._paginationIndex = current;
        this.applyPaginationState(current);
    }
    previous() { this.move(-1); }
    next() { this.move(1); }
    move(direction) {
        const viewport = this.ref("viewport");
        if (!viewport) return;
        const vertical = this.vertical;
        const transition = this.getAttribute("transition") || "none";
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const size = vertical ? viewport.clientHeight : viewport.clientWidth;
        const gap = parseFloat(getComputedStyle(viewport).gap) || 0;
        const axis = vertical ? "top" : "left";
        const position = vertical ? viewport.scrollTop : viewport.scrollLeft;
        const maximum = vertical ? viewport.scrollHeight - size : viewport.scrollWidth - size;
        const target = Math.max(0, Math.min(maximum, position + direction * (size + gap)));
        if (target === position) return;
        viewport.scrollTo({ [axis]: target, behavior: !reduced && ["scroll", "slide"].includes(transition) ? "smooth" : "instant" });
        const effects = {
            "slide-scale": [{ transform: `translate${vertical ? "Y" : "X"}(${direction * 10}%) scale(.9)`, opacity: .5 }, { transform: "none", opacity: 1 }],
            scale: [{ transform: "scale(.85)", opacity: 0 }, { transform: "none", opacity: 1 }],
            "scale-linear": [{ transform: "scale(.85)", opacity: 0 }, { transform: "none", opacity: 1 }],
            roll: [{ transform: `perspective(800px) rotate${vertical ? "X" : "Y"}(${direction * 15}deg)`, opacity: .5 }, { transform: "none", opacity: 1 }]
        };
        this._animation?.cancel();
        if (!reduced && effects[transition]) this._animation = viewport.animate(effects[transition], { duration: 300, easing: transition === "scale-linear" ? "linear" : "ease-out" });
        this.dispatchEvent(new CustomEvent("card-list-change", { bubbles: true, detail: { position: target, direction } }));
    }
}

if (!customElements.get(CardList.tag)) customElements.define(CardList.tag, CardList);
