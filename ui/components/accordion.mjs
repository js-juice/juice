import Component from "../component.mjs";

/** Native details/summary semantics, with exclusive expansion and state icons. */
export default class Accordion extends Component.HTMLElement {
    static tag = "ui-accordion";
    static config = {
        shadow: false,
        renderable: false,
        properties: Object.fromEntries(["multiple", "open-index", "gap", "icon-position", "collapsed-icon", "expanded-icon"].map(name => [name, { type: "string" }]))
    };
    static get observed() { return { all: [], attributes: Object.keys(this.config.properties) }; }
    get items() { return Array.from(this.children).filter(child => child.localName === 'details'); }
    get multiple() { return this.hasAttribute('multiple') && this.getAttribute('multiple') !== 'false'; }
    onFirstConnect() {
        this.addEventListener("toggle", event => {
            const item = event.target;
            if (item.parentElement !== this || item.localName !== "details") return;
            if (item.open && !this.multiple) this.items.forEach(other => { if (other !== item) other.open = false; });
            this.syncIcons();
            this.dispatchEvent(new CustomEvent("accordion-change", { bubbles:true, detail:{ open: this.items.flatMap((item, index) => item.open ? [index] : []) } }));
        }, true);
        this.addEventListener("keydown", event => {
            const summaries = this.items.map(item => item.querySelector(":scope > summary")).filter(Boolean);
            const index = summaries.indexOf(event.target);
            if (index < 0) return;
            const targets = { ArrowDown:(index + 1) % summaries.length, ArrowUp:(index - 1 + summaries.length) % summaries.length, Home:0, End:summaries.length - 1 };
            if (event.key in targets) { event.preventDefault(); summaries[targets[event.key]].focus(); }
        });
        this._observer = new MutationObserver(() => this.sync());
        this.onConnect();
        this.sync();
    }
    onConnect() {
        this._observer?.observe(this, { childList:true, subtree:true });
        if (this._observer) this.sync();
    }
    onDisconnect() { this._observer?.disconnect(); }
    onAttributeChanged() { if (this._observer) this.sync(); }
    sync() {
        const index = this.getAttribute("open-index");
        if (!this._initialOpenApplied && index !== null && /^\d+$/.test(index) && this.items[Number(index)]) {
            this._initialOpenApplied = true;
            this.items.forEach((item, i) => { item.open = i === Number(index); });
        }
        const gap = this.getAttribute("gap");
        if (gap && CSS.supports("gap", gap)) this.style.setProperty("--accordion-gap", gap);
        else this.style.removeProperty("--accordion-gap");
        if (!this.multiple) this.items.filter(item => item.open).slice(1).forEach(item => { item.open = false; });
        this.syncIcons();
    }
    syncIcons() {
        for (const item of this.items) {
            const summary = item.querySelector(":scope > summary");
            if (!summary) continue;
            for (const [state, fallback] of [["collapsed", "+"], ["expanded", "−"]]) {
                const slot = `${state}-icon`;
                const supplied = summary.querySelector(`:scope > [slot="${slot}"]:not([data-accordion-generated])`);
                let generated = summary.querySelector(`:scope > [slot="${slot}"][data-accordion-generated]`);
                const source = this.getAttribute(slot);
                let url = null;
                try {
                    const parsed = new URL(source, document.baseURI);
                    if (source && ["http:", "https:"].includes(parsed.protocol)) url = parsed.href;
                } catch { /* Invalid image URLs use the default indicator. */ }
                if (supplied && generated) { generated.remove(); generated = null; }
                if (!supplied && (!generated || generated.localName !== (url ? "img" : "span"))) {
                    generated?.remove();
                    generated = document.createElement(url ? "img" : "span");
                    generated.slot = slot;
                    generated.dataset.accordionGenerated = "";
                    summary.append(generated);
                }
                const icon = supplied || generated;
                icon.setAttribute("aria-hidden", "true");
                if (generated) {
                    if (url) { if (generated.src !== url) generated.src = url; generated.alt = ""; }
                    else if (generated.textContent !== fallback) generated.textContent = fallback;
                }
                icon.hidden = state === "expanded" ? !item.open : item.open;
            }
        }
    }
}

if (!customElements.get(Accordion.tag)) customElements.define(Accordion.tag, Accordion);
