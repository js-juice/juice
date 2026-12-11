import Component from "../../component.mjs";

/**
 * <ui-media-player>: a small, themeable video/audio player.
 *
 * Everything is a CSS variable so a site can restyle it without a fork:
 *   --media-player-accent, --media-player-background, --media-player-surface, --media-player-text,
 *   --media-player-track, --media-player-radius, --media-player-aspect, --media-player-gap,
 *   --media-player-control-size, --media-player-font
 *
 * Attributes: src, poster, type (video|audio), controls (custom|native|none), autoplay, loop, muted,
 * playsinline, preload (metadata|auto|none), and hide-timeline / hide-time / hide-volume / hide-rate /
 * hide-fullscreen.
 */
const ICONS = {
    play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>`,
    pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>`,
    volume: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    muted: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    expand: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    compress: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
};

const RATES = [1, 1.25, 1.5, 2, 0.75, 0.5];

/** Seconds to a compact clock: 0:07, 4:12, 1:04:12. */
export function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const total = Math.floor(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = String(total % 60).padStart(2, "0");
    return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${secs}` : `${minutes}:${secs}`;
}

export default class MediaPlayer extends Component.HTMLElement {
    static tag = "ui-media-player";
    static config = {
        properties: {
            src: { type: "string", default: "", linked: true },
            poster: { type: "string", default: "", linked: true },
            type: { type: "string", default: "video", linked: true }
        }
    };
    static get observed() { return { all: ["src", "poster", "type"], attributes: [] }; }

    static html() {
        return `<div id="frame" part="frame">
            <div id="stage" part="stage"></div>
            <div id="controls" part="controls">
                <button id="play" part="play" type="button" aria-label="Play">
                    <span data-icon="play">${ICONS.play}</span><span data-icon="pause">${ICONS.pause}</span>
                </button>
                <input id="timeline" part="timeline" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek">
                <span id="time" part="time">0:00 / 0:00</span>
                <button id="mute" part="mute" type="button" aria-label="Mute">
                    <span data-icon="volume">${ICONS.volume}</span><span data-icon="muted">${ICONS.muted}</span>
                </button>
                <input id="volume" part="volume" type="range" min="0" max="100" value="100" step="1" aria-label="Volume">
                <button id="rate" part="rate" type="button" aria-label="Playback speed">1×</button>
                <button id="fullscreen" part="fullscreen" type="button" aria-label="Fullscreen">
                    <span data-icon="expand">${ICONS.expand}</span><span data-icon="compress">${ICONS.compress}</span>
                </button>
            </div>
        </div>`;
    }

    static get style() {
        return `
            :host { display:block; width:100%; color:var(--media-player-text, #f8fafc); font-family:var(--media-player-font, inherit); }
            #frame { position:relative; overflow:hidden; border-radius:var(--media-player-radius, .9rem); background:var(--media-player-background, #0b1220); }
            #stage { position:relative; display:block; background:var(--media-player-background, #0b1220); }
            #media { display:block; width:100%; height:100%; aspect-ratio:var(--media-player-aspect, 16 / 9); background:#000; object-fit:cover; }
            :host([type="audio"]) #stage { display:none; }
            :host([empty]) #stage::after { content:"No media source"; position:absolute; inset:0; display:grid; place-items:center; min-height:6rem; background:var(--media-player-background, #0b1220); color:var(--media-player-text, #f8fafc); opacity:.6; font-size:.9rem; }
            #controls { display:flex; align-items:center; gap:var(--media-player-gap, .5rem); padding:.55rem .7rem; background:var(--media-player-surface, rgba(9,15,26,.92)); }
            :host(:not([type="audio"])) #controls { position:absolute; inset:auto 0 0; background:linear-gradient(to top, rgba(4,8,16,.94), rgba(4,8,16,.55) 60%, transparent); }
            button { display:grid; place-items:center; width:var(--media-player-control-size, 2rem); height:var(--media-player-control-size, 2rem); padding:0; border:0; border-radius:.5rem; background:transparent; color:inherit; font:inherit; font-size:.8rem; cursor:pointer; }
            button:hover { background:color-mix(in srgb, currentColor 16%, transparent); }
            button:focus-visible { outline:2px solid var(--media-player-accent, #2d6cff); outline-offset:2px; }
            button svg { width:1.1rem; height:1.1rem; fill:currentColor; }
            [data-icon] { display:grid; }
            #play [data-icon="pause"], #play[data-playing] [data-icon="play"],
            #mute [data-icon="muted"], #mute[data-muted] [data-icon="volume"],
            #fullscreen [data-icon="compress"], #fullscreen[data-fullscreen] [data-icon="expand"] { display:none; }
            #play[data-playing] [data-icon="pause"], #mute[data-muted] [data-icon="muted"], #fullscreen[data-fullscreen] [data-icon="compress"] { display:grid; }
            #time { font-variant-numeric:tabular-nums; font-size:.78rem; white-space:nowrap; opacity:.85; }
            input[type="range"] { appearance:none; -webkit-appearance:none; height:4px; min-width:0; margin:0; border-radius:999px; cursor:pointer; background:linear-gradient(to right, var(--media-player-accent, #2d6cff) 0 var(--progress, 0%), var(--media-player-track, #2b3a52) var(--progress, 0%) 100%); }
            input[type="range"]:focus-visible { outline:2px solid var(--media-player-accent, #2d6cff); outline-offset:3px; }
            input[type="range"]::-webkit-slider-thumb { appearance:none; width:12px; height:12px; border:0; border-radius:50%; background:var(--media-player-accent, #2d6cff); }
            input[type="range"]::-moz-range-thumb { width:12px; height:12px; border:0; border-radius:50%; background:var(--media-player-accent, #2d6cff); }
            #timeline { flex:1; }
            #volume { width:clamp(3rem, 12%, 5rem); }
            [hidden] { display:none !important; }
            @media (max-width: 30rem) { #volume, #rate { display:none; } }
            @media (prefers-reduced-motion: reduce) { * { transition:none !important; } }
        `;
    }

    onFirstConnect() {
        this.wire();
        this.build();
        this.sync();
    }

    onPropertyChanged(property) {
        if (["src", "poster", "type"].includes(property)) this.build();
    }

    onAttributeChanged() { this.build(); }

    onDisconnect() { this.timeline?.cancel(); }

    wire() {
        if (this._wired) return;
        this._wired = true;
        this.ref("play").addEventListener("click", () => this.toggle());
        this.ref("mute").addEventListener("click", () => { if (this.media) this.media.muted = !this.media.muted; });
        this.ref("volume").addEventListener("input", (event) => {
            if (!this.media) return;
            const value = Number(event.target.value) / 100;
            this.media.volume = value;
            this.media.muted = value === 0;
        });
        this.ref("timeline").addEventListener("input", (event) => {
            const duration = Number(this.media?.duration);
            if (Number.isFinite(duration)) this.media.currentTime = (Number(event.target.value) / 1000) * duration;
        });
        this.ref("rate").addEventListener("click", () => this.cycleRate());
        this.ref("fullscreen").addEventListener("click", () => this.toggleFullscreen());
        this._fullscreenListener = () => {
            this.ref("fullscreen").toggleAttribute("data-fullscreen", document.fullscreenElement === this);
            this.ref("fullscreen").setAttribute("aria-label", document.fullscreenElement === this ? "Exit fullscreen" : "Fullscreen");
        };
        document.addEventListener("fullscreenchange", this._fullscreenListener);
        for (const name of ["timeline", "time", "volume", "rate", "fullscreen"]) {
            const control = this.ref(name);
            if (control) control.hidden = this.hasAttribute(`hide-${name}`) || (name === "volume" && this.hasAttribute("hide-volume"));
        }
        const mute = this.ref("mute");
        if (mute) mute.hidden = this.hasAttribute("hide-volume");
    }

    build() {
        const stage = this.ref("stage");
        if (!stage || this._building) return;
        this._building = true;
        const tag = this.type === "audio" ? "audio" : "video";
        if (this.getAttribute("type") !== tag) this.setAttribute("type", tag);
        if (!this.media || this.media.localName !== tag) {
            this.media?.remove();
            this.media = document.createElement(tag);
            this.media.id = "media";
            this.media.setAttribute("part", "media");
            stage.append(this.media);
            this.bindMedia();
        }
        const media = this.media;
        media.loop = this.hasAttribute("loop");
        media.muted = this.hasAttribute("muted");
        media.autoplay = this.hasAttribute("autoplay");
        media.controls = (this.getAttribute("controls") || "custom") === "native";
        media.preload = ["metadata", "auto", "none"].includes(this.getAttribute("preload")) ? this.getAttribute("preload") : "metadata";
        if (tag === "video") {
            media.playsInline = this.hasAttribute("playsinline");
            media.poster = this.poster || "";
        }
        if (this.src && media.getAttribute("src") !== this.src) media.src = this.src;
        const controls = this.ref("controls");
        if (controls) controls.hidden = ["none", "native"].includes(this.getAttribute("controls") || "custom");
        this.toggleAttribute("empty", !this.src);
        this._building = false;
    }

    bindMedia() {
        const media = this.media;
        for (const event of ["loadedmetadata", "timeupdate", "play", "pause", "ended", "volumechange", "ratechange", "durationchange"]) {
            media.addEventListener(event, () => this.sync());
        }
        media.addEventListener("click", () => this.toggle());
    }

    toggle() {
        if (!this.media) return;
        if (this.media.paused) this.media.play().catch(() => {});
        else this.media.pause();
    }

    cycleRate() {
        if (!this.media) return;
        const index = RATES.indexOf(this.media.playbackRate);
        this.media.playbackRate = RATES[(index + 1) % RATES.length] ?? 1;
    }

    toggleFullscreen() {
        if (document.fullscreenElement === this) document.exitFullscreen?.();
        else if (this.requestFullscreen) this.requestFullscreen().catch(() => {});
    }

    sync() {
        const media = this.media;
        if (!media) return;
        const duration = Number.isFinite(media.duration) ? media.duration : 0;
        const ratio = duration > 0 ? Math.min(100, (media.currentTime / duration) * 100) : 0;
        const timeline = this.ref("timeline");
        if (timeline) {
            timeline.value = String(Math.round(ratio * 10));
            timeline.style.setProperty("--progress", `${ratio}%`);
            timeline.setAttribute("aria-valuetext", `${formatTime(media.currentTime)} of ${formatTime(duration)}`);
            timeline.disabled = duration === 0;
        }
        const time = this.ref("time");
        if (time) time.textContent = `${formatTime(media.currentTime)} / ${formatTime(duration)}`;
        const play = this.ref("play");
        if (play) {
            play.toggleAttribute("data-playing", !media.paused);
            play.setAttribute("aria-label", media.paused ? "Play" : "Pause");
        }
        const mute = this.ref("mute");
        if (mute) {
            mute.toggleAttribute("data-muted", media.muted || media.volume === 0);
            mute.setAttribute("aria-label", media.muted ? "Unmute" : "Mute");
        }
        const volume = this.ref("volume");
        if (volume) {
            const level = media.muted ? 0 : Math.round(media.volume * 100);
            volume.value = String(level);
            volume.style.setProperty("--progress", `${level}%`);
            volume.setAttribute("aria-valuetext", `${level}%`);
        }
        const rate = this.ref("rate");
        if (rate) rate.textContent = `${media.playbackRate}×`;
    }
}

if (!customElements.get(MediaPlayer.tag)) customElements.define(MediaPlayer.tag, MediaPlayer);
