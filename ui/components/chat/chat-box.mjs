/**
 * Generic chat box web component built on the Juice component base.
 *
 * Attributes:
 * - `api-url` (required): endpoint that receives a POST request with
 *   `{ question, context, mode }` and returns `{ answer }`.
 * - `title`, `description`, `launcher`, `placeholder`, `greeting`,
 *   `error-message`: interface text.
 * - `mode`: value sent in the request body.
 * - `footer-selector`: element the launcher moves above (default `.site-footer`).
 *
 * Example:
 * `<ai-chatbox api-url="/api/chat" title="Support" launcher="Ask us"></ai-chatbox>`
 *
 * @module ui/components/chat/chat-box
 */

import Component from "../../component.mjs";
import "@juice/forms/components/input-button.mjs";
import "@juice/forms/components/input-text.mjs";

class Chatbox extends Component.HTMLElement {
    static tag = "ai-chatbox";

    static config = {
        shadow: true,
        properties: {
            apiUrl: { type: "string", linked: "api-url", default: null },
            mode: { type: "string", linked: true, default: "" },
            title: { type: "string", linked: true, default: "Chat" },
            description: { type: "string", linked: true, default: "" },
            launcher: { type: "string", linked: true, default: "Chat with us" },
            placeholder: { type: "string", linked: true, default: "Type your question" },
            greeting: { type: "string", linked: true, default: "Hi! How can I help?" },
            errorMessage: {
                type: "string",
                linked: "error-message",
                default: "The assistant is not available right now."
            },
            footerSelector: { type: "string", linked: "footer-selector", default: ".site-footer" }
        }
    };

    static get observed() {
        return {
            all: [
                "apiUrl",
                "mode",
                "title",
                "description",
                "launcher",
                "placeholder",
                "greeting",
                "errorMessage",
                "footerSelector"
            ],
            attributes: ["api-url", "error-message", "footer-selector"]
        };
    }

    static get style() {
        return [
            {
                ":host": {
                    position: "fixed",
                    right: "clamp(0.75rem, 3vw, 1.5rem)",
                    bottom: "var(--chatbox-bottom, clamp(0.75rem, 3vw, 1.5rem))",
                    zIndex: 60,
                    display: "block",
                    width: "min(390px, calc(100vw - 1.5rem))",
                    fontFamily: "var(--font-family, sans-serif)",
                    transition:
                        "bottom 160ms ease-out, opacity 160ms ease-out, transform 160ms ease-out, visibility 160ms"
                },
                ":host([data-page-end])": {
                    visibility: "hidden",
                    opacity: 0,
                    pointerEvents: "none",
                    transform: "translateY(1rem)"
                },
                ".chatbox": {
                    display: "grid",
                    justifyItems: "end",
                    gap: "0.65rem"
                },
                ".panel": {
                    display: "grid",
                    width: "100%",
                    maxHeight: "min(650px, calc(100svh - 6rem))",
                    overflow: "hidden",
                    border: "1px solid rgb(0 0 0 / 10%)",
                    borderRadius: "14px",
                    background: "#fff",
                    boxShadow: "0 1.25rem 3.5rem rgb(0 0 0 / 22%)"
                },
                ".panel[hidden]": {
                    display: "none"
                },
                ".header": {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "1rem",
                    padding: "0.9rem 1rem",
                    color: "#fff",
                    background: "var(--chatbox-header-bg, #073b63)"
                },
                ".header-copy": {
                    display: "grid",
                    gap: "0.15rem"
                },
                ".header strong": {
                    fontSize: "1rem"
                },
                ".header span": {
                    color: "rgb(255 255 255 / 72%)",
                    fontSize: "0.78rem"
                },
                ".header span:empty": {
                    display: "none"
                },
                ".close": {
                    flex: "0 0 auto",
                    fontSize: "0.75rem",
                    "--input-height": "1.8rem",
                    "--input-padding": "0px",
                    "--input-button-bgcolor": "rgb(255 255 255 / 14%)",
                    "--input-button-color": "#fff"
                },
                ".messages": {
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.65rem",
                    minHeight: "230px",
                    padding: "1rem",
                    overflowY: "auto",
                    background: "#f3f6f8"
                },
                ".bubble": {
                    width: "fit-content",
                    maxWidth: "85%",
                    padding: "0.7rem 0.85rem",
                    borderRadius: "12px",
                    color: "#253442",
                    background: "#fff",
                    boxShadow: "0 0.2rem 0.8rem rgb(0 0 0 / 7%)",
                    fontSize: "0.92rem",
                    lineHeight: "1.5",
                    overflowWrap: "anywhere",
                    whiteSpace: "pre-wrap"
                },
                ".bubble.customer": {
                    alignSelf: "flex-end",
                    color: "#fff",
                    background: "var(--chatbox-accent, #007f78)",
                    borderBottomRightRadius: "4px"
                },
                ".bubble.assistant": {
                    alignSelf: "flex-start",
                    borderBottomLeftRadius: "4px"
                },
                ".bubble.status": {
                    color: "#64717d",
                    fontStyle: "italic"
                },
                ".bubble.error": {
                    color: "#7b2020",
                    background: "#fff0f0"
                },
                form: {
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) auto",
                    gap: "0.65rem",
                    alignItems: "end",
                    padding: "0.85rem",
                    borderTop: "1px solid rgb(0 0 0 / 8%)",
                    background: "#fff"
                },
                "input-text": {
                    marginBottom: "0"
                },
                ".send": {
                    "--input-height": "2.75rem",
                    "--input-padding": "0px",
                    "--input-button-bgcolor": "var(--chatbox-accent, #007f78)",
                    "--input-button-color": "#fff"
                },
                ".launcher": {
                    "--input-height": "3rem",
                    "--input-padding": "0px",
                    "--input-button-bgcolor": "var(--chatbox-header-bg, #073b63)",
                    "--input-button-color": "#fff",
                    boxShadow: "0 0.7rem 1.8rem rgb(0 0 0 / 20%)"
                }
            }
        ];
    }

    static html() {
        return /* html */ `
            <div class="chatbox">
                <section id="panel" class="panel" role="dialog" aria-labelledby="title" hidden>
                    <div class="header">
                        <div class="header-copy">
                            <strong id="title">Chat</strong>
                            <span id="description"></span>
                        </div>
                        <input-button id="close" class="close" type="button" label="Close" aria-label="Close chat"></input-button>
                    </div>
                    <div id="messages" class="messages" role="log" aria-live="polite" aria-relevant="additions"></div>
                    <form id="form">
                        <input-text id="question" name="question" required placeholder="Type your question" aria-label="Your question"></input-text>
                        <input-button id="send" class="send" type="submit" label="Send"></input-button>
                    </form>
                </section>
                <input-button id="launcher" class="launcher" type="button" label="Chat with us"></input-button>
            </div>
        `;
    }

    exchanges = [];

    maxRetries = 3;

    pending = false;

    footer = null;

    onFirstConnect() {
        this._onLauncherClick = () => this.open();
        this._onCloseClick = () => this.close();
        this._onSubmit = (event) => {
            event.preventDefault();
            this.sendMessage();
        };

        this.ref("launcher").addEventListener("input-button-click", this._onLauncherClick);
        this.ref("close").addEventListener("input-button-click", this._onCloseClick);
        this.ref("form").addEventListener("submit", this._onSubmit);

        this.syncContent();

        if (this.greeting) this.addBubble(this.greeting, "assistant");

        this.watchFooter();
    }

    onDisconnect() {
        this.ref("launcher")?.removeEventListener("input-button-click", this._onLauncherClick);
        this.ref("close")?.removeEventListener("input-button-click", this._onCloseClick);
        this.ref("form")?.removeEventListener("submit", this._onSubmit);
        window.removeEventListener("scroll", this._onScroll);
        window.removeEventListener("resize", this._onScroll);
    }

    onPropertyChanged(property) {
        if (["title", "description", "launcher", "placeholder"].includes(property)) {
            this.syncContent();
        }
    }

    syncContent() {
        const title = this.ref("title");
        if (!title) return;

        title.textContent = this.title || "Chat";
        this.ref("description").textContent = this.description || "";
        this.ref("launcher").setAttribute("label", this.launcher || "Chat with us");
        this.ref("question").setAttribute("placeholder", this.placeholder || "Type your question");
        this.ref("question").setAttribute("aria-label", this.placeholder || "Your question");
        this.ref("close").setAttribute("aria-label", `Close ${this.title || "chat"}`);
    }

    watchFooter() {
        let footer = null;
        try {
            footer = this.footerSelector ? document.querySelector(this.footerSelector) : null;
        } catch {
            footer = null;
        }
        if (!footer) return;

        this.footer = footer;
        this.lastScrollY = window.scrollY;
        this._onScroll = () => this.updateFooterOffset();

        window.addEventListener("scroll", this._onScroll, { passive: true });
        window.addEventListener("resize", this._onScroll);
        this.updateFooterOffset();
    }

    updateFooterOffset() {
        if (!this.footer) return;

        const scrollY = window.scrollY;
        const maximumScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const reachedPageEnd = maximumScroll > 0 && scrollY >= maximumScroll - 1;
        const footerTop = this.footer.getBoundingClientRect().top;
        const footerOverlap = Math.max(0, window.innerHeight - footerTop);

        if (reachedPageEnd) {
            this.setAttribute("data-page-end", "");
        } else if (scrollY < this.lastScrollY) {
            this.removeAttribute("data-page-end");
        }

        if (footerOverlap > 0) {
            const gap = 2 * parseFloat(getComputedStyle(document.documentElement).fontSize || "16");
            this.style.setProperty("--chatbox-bottom", `${footerOverlap + gap}px`);
        } else {
            this.style.removeProperty("--chatbox-bottom");
        }

        this.lastScrollY = scrollY;
    }

    open() {
        this.ref("panel").hidden = false;
        this.ref("launcher").hidden = true;
        this.ref("question").focus?.();
        this.dispatchEvent(new CustomEvent("chat-open", { bubbles: true, composed: true }));
    }

    close() {
        this.ref("panel").hidden = true;
        this.ref("launcher").hidden = false;
        this.ref("launcher").focus?.();
        this.dispatchEvent(new CustomEvent("chat-close", { bubbles: true, composed: true }));
    }

    addBubble(message, side = "assistant", extraClass = "") {
        const bubble = document.createElement("div");
        bubble.className = ["bubble", side, extraClass].filter(Boolean).join(" ");
        bubble.textContent = message;

        this.ref("messages").append(bubble);
        this.ref("messages").scrollTop = this.ref("messages").scrollHeight;

        return bubble;
    }

    conversationContext() {
        return this.exchanges
            .slice(-10)
            .flatMap((exchange) => [`Customer: ${exchange.question}`, `Assistant: ${exchange.answer}`])
            .join("\n")
            .slice(-8000);
    }

    async request(question) {
        const response = await fetch(this.apiUrl, {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                question,
                context: this.conversationContext(),
                ...(this.mode ? { mode: this.mode } : {})
            })
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok || typeof data.answer !== "string" || !data.answer.trim()) {
            throw new Error(data.message || "The assistant could not answer right now.");
        }

        return data.answer.trim();
    }

    async sendMessage() {
        if (this.pending) return;

        const input = this.ref("question");
        const question = String(input?.value || "").trim();
        if (!question) return;

        if (!this.apiUrl) {
            this.addBubble("This chat box has no API URL. Set the api-url attribute.", "assistant", "error");
            return;
        }

        this.pending = true;
        input.value = "";
        input.disabled = true;
        this.ref("send").disabled = true;

        this.addBubble(question, "customer");
        const statusBubble = this.addBubble("Thinking…", "assistant", "status");

        let answer = "";
        for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
            if (attempt > 0) statusBubble.textContent = "Trying again…";
            try {
                answer = await this.request(question);
                break;
            } catch {
                answer = "";
            }
        }

        statusBubble.remove();

        if (answer) {
            this.exchanges.push({ question, answer });
            this.addBubble(answer, "assistant");
        } else {
            this.addBubble(this.errorMessage, "assistant", "error");
        }

        this.pending = false;
        input.disabled = false;
        this.ref("send").disabled = false;
        input.focus?.();
    }
}

if (typeof customElements !== "undefined" && !customElements.get("ai-chatbox")) {
    customElements.define("ai-chatbox", Chatbox);
}

export { Chatbox };
export default Chatbox;
