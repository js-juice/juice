/**
 * AUTODOC:START
 * Component: <input-password>
 * Class: InputPasswordComponent
 * Overview: Masked password input with selectable complexity validation and a live strength gauge.
 *
 * Features:
 * - Native password masking with inherited form, label, and validation behavior.
 * - Complexity levels set validation rules for weak, medium, and strong passwords.
 * - Live 16-segment strength gauge below the input.
 *
 * Example:
 * `<input-password label="Password" placeholder="Type a strong password" complexity="1"></input-password>`
 *
 * Attribute Reference:
 * - `complexity`: Validation level (`0` weak, `1` medium, `2` strong; default `0`).
 * - Inherits full InputComponent attribute set (`label`, `value`, `placeholder`, `required`, `validation`, etc).
 *
 * Property Reference:
 * - Inherits base properties (`value`, `disabled`, `nativeInput`, ...).
 *
 * CSS Variables:
 * - `--password-guage-gap`: Gap between strength gauge segments.
 * - `--password-guage-height`: Height of each gauge segment.
 * - `--password-guage-track`: Background color of unfilled gauge segments.
 * - `--password-guage-weak`, `--password-guage-medium`, `--password-guage-strong`: Filled segment colors for each strength level.
 * - Inherits shared InputComponent variables.
 *
 * Part Names:
 * - `input-wrapper` (inherited from InputComponent).
 * - `.password-guage` strength gauge container.
 * AUTODOC:END
 */

import InputComponent from "./input-component.mjs";

class InputPasswordComponent extends InputComponent {
    static tag = "input-password";

    static complexityScale = [
        {
            value: 0,
            label: "Weak",
            validation: ["min:6", "max:12", "contains:uppercase", "contains:lowercase", "contains:number"]
        },
        {
            value: 1,
            label: "Medium",
            validation: [
                "min:8",
                "max:16",
                "contains:uppercase",
                "contains:lowercase",
                "contains:number",
                "contains:symbol"
            ]
        },
        {
            value: 2,
            label: "Strong",
            validation: [
                "min:12",
                "max:24",
                "contains:uppercase",
                "contains:lowercase",
                "contains:number",
                "contains:symbol"
            ]
        }
    ];

    static get observed() {
        return ["complexity"];
    }

    static get config() {
        return {
            value: { type: "string", default: "" },
            native: { tag: "input", attrs: { type: "password", autocomplete: "off" } },
            format: undefined,
            validation: undefined
        };
    }

    static get styles() {
        return {
            ":host": {
                display: "block"
            },
            ".password-guage": {
                display: "block",
                width: "100%",
                marginTop: "0.35rem"
            },
            ".chars": {
                display: "flex",
                alignItems: "center",
                gap: "var(--password-guage-gap, 4px)"
            },
            ".chars b": {
                flex: "1 1 0",
                display: "block",
                minWidth: 0,
                height: "var(--password-guage-height, 5px)",
                width: "5px",
                borderRadius: "999px",
                backgroundColor: "var(--password-guage-track, #d9dde3)",
                transition: "background-color 0.15s ease"
            },
            ".password-guage[data-strength='weak'] .chars b.filled": {
                backgroundColor: "var(--password-guage-weak, var(--juice-validation-color-invalid, #d41111))"
            },
            ".password-guage[data-strength='medium'] .chars b.filled": {
                backgroundColor: "var(--password-guage-medium, var(--juice-validation-color-incomplete, #ffab1a))"
            },
            ".password-guage[data-strength='strong'] .chars b.filled": {
                backgroundColor: "var(--password-guage-strong, var(--juice-validation-color-valid, #73c322))"
            }
        };
    }

    static html() {
        return `
            <div class="password-guage" role="meter" aria-label="Password strength" aria-valuemin="0" aria-valuemax="16" aria-valuenow="0">
                <div class="chars">${"<b></b>".repeat(16)}</div>
            </div>
        `;
    }

    constructor() {
        super({ _layout: "label:input:>:native:status:<:default:validation" });
        this.inputType = "password";
        this.syncCharWidth = false;
        this.guage = null;
        this._handleValidationChange = () => this.updatePasswordGuage();
    }

    _getComplexityIndex() {
        const scale = this.constructor.complexityScale;
        const requested = Number.parseInt(this.getAttribute("complexity") ?? "", 10);
        if (!Number.isFinite(requested)) return 0;
        return Math.min(scale.length - 1, Math.max(0, requested));
    }

    _getComplexityProperties() {
        const scale = this.constructor.complexityScale;
        return scale[this._getComplexityIndex()] || scale[0];
    }

    _getActiveValidationRules() {
        const rules = this._getComplexityProperties().validation;
        return Array.isArray(rules) ? rules : [];
    }

    _getInputValidationSpec() {
        return this._getActiveValidationRules().join("|");
    }

    _matchesRules(value, rules = []) {
        const text = String(value ?? "");
        if (!text) return false;
        return rules.every((rule) => {
            const [rawType, rawArg = ""] = String(rule).split(":");
            const type = rawType.trim().toLowerCase();
            const arg = rawArg.trim();
            switch (type) {
                case "required":
                    return text.length > 0;
                case "min":
                    return text.length >= Number.parseInt(arg, 10);
                case "max":
                    return text.length <= Number.parseInt(arg, 10);
                case "length": {
                    const [min, max] = arg.split(",").map((part) => Number.parseInt(part.trim(), 10));
                    return text.length >= min && text.length <= max;
                }
                case "contains":
                    switch (arg.toLowerCase()) {
                        case "uppercase":
                            return /\p{Lu}/u.test(text);
                        case "lowercase":
                            return /\p{Ll}/u.test(text);
                        case "number":
                            return /\p{N}/u.test(text);
                        case "symbol":
                            return /[^\p{L}\p{N}\s]/u.test(text);
                        default:
                            return false;
                    }
                default:
                    return true;
            }
        });
    }

    _getStrengthIndex(value) {
        if (!value) return -1;
        const scale = this.constructor.complexityScale;
        for (let i = scale.length - 1; i >= 0; i -= 1) {
            if (this._matchesRules(value, scale[i].validation)) return i;
        }
        return 0;
    }

    ensurePasswordGuage() {
        const guage = this._dom?.default?.querySelector(".password-guage") || this.shadowRoot?.querySelector(".password-guage") || null;
        this.guage = guage;
        return guage;
    }

    updatePasswordGuage() {
        const guage = this.ensurePasswordGuage();
        if (!guage) return;

        const dots = Array.from(guage.querySelectorAll(".chars b"));
        const value = this.value || "";
        const filled = Math.min(dots.length, value.length);
        const strengthIndex = this._getStrengthIndex(value);
        const strength = strengthIndex >= 0 ? this.constructor.complexityScale[strengthIndex] : null;

        dots.forEach((dot, index) => {
            dot.classList.toggle("filled", index < filled);
        });

        guage.dataset.strength = strength ? strength.label.toLowerCase() : "empty";
        guage.dataset.complexity = String(this._getComplexityIndex());
        guage.setAttribute("aria-valuenow", String(filled));
        guage.setAttribute("aria-valuetext", strength ? `${strength.label} password, ${filled} of ${dots.length} segments` : "No password entered");
    }

    validateCurrentValue() {
        const value = this.value || "";
        if (!value) return false;
        return this._matchesRules(value, this._getActiveValidationRules());
    }

    _onNativeChangeEvent() {
        this.updatePasswordGuage();
    }

    _syncVisualState() {
        this.updatePasswordGuage();
    }

    _afterRender() {
        this.guage = null;
        this.updatePasswordGuage();
    }

    _onCreate() {
        this.addEventListener("validation:change", this._handleValidationChange);
        this.updatePasswordGuage();
    }

    resetInput() {
        super.resetInput();
        this.updatePasswordGuage();
    }

    attributeChangedCallback(name, oldValue, newValue) {
        super.attributeChangedCallback(name, oldValue, newValue);
        if (name === "complexity" && oldValue !== newValue) {
            if (!this._dom?.native) return;
            this._setupValidation();
            this._queueValidation();
            this._syncFieldFeedback();
            this.updatePasswordGuage();
        }
    }
}

export default InputPasswordComponent;

customElements.define(InputPasswordComponent.tag, InputPasswordComponent);
