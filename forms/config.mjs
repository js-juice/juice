import layoutDefaults from "./presets/layout.mjs";
import formatDefaults from "./presets/format.mjs";
import validationDefaults from "./presets/validation.mjs";

const bodyStyle = getComputedStyle(document.body);
// The theme font is applied after this module loads, so fall back to its default stack.
const formsFontFamily =
    bodyStyle.getPropertyValue("--form-font-family").trim() ||
    "system-ui, Segoe UI, Roboto, Arial, sans-serif";

const input = document.createElement("input");
input.type = "text";
// Measure the text line height in the forms font without layout chrome.
input.tabIndex = -1;
input.setAttribute("aria-hidden", "true");
Object.assign(input.style, {
    position: "absolute",
    visibility: "hidden",
    pointerEvents: "none",
    margin: "0",
    padding: "0",
    border: "0",
    font: "inherit",
    fontFamily: formsFontFamily
});

document.body.appendChild(input);
const measuredHeight = input.getBoundingClientRect().height;
input.remove();
const inputHeight = Number.isFinite(measuredHeight) && measuredHeight > 0 ? `${measuredHeight}px` : "1.2em";

const formsConfig = {
    layout: layoutDefaults.layout,
    presets: layoutDefaults.presets,
    groups: layoutDefaults.groups,
    formatters: formatDefaults.presets,
    validation: validationDefaults,
    // Per-input-type configuration, keyed by input alias (the part after `input-`).
    // Apps (e.g. the admin panel) extend this via
    // configureJuice({ forms: { inputs: { <type>: { ... } } } }).
    //
    // Every type entry is consulted by the base input component:
    // - `attributes`: map applied as default host attributes (markup wins).
    // - `validation`: rule string/array merged with the host's rules
    //   (host attribute > config > native-derived, deduped by rule type).
    // - `format` / `formatters`: merged with shared `forms` formatting config.
    inputs: {
        wysiwyg: {
            // Default toolbar when an <input-wysiwyg> has no `tools` attribute.
            tools: ["strong", "em", "u", "s", "source"],
            // Named toolsets referenced with tools="@name".
            presets: {}
        }
    },
    // Show the "Required" and "Optional" tags after labels. Per-input attributes override these.
    showRequiredLabel: true,
    showOptionalLabel: false,
    // Set to another CSS URL to replace the default theme, or false to load none.
    stylesheet: new URL("./styles.css", import.meta.url).href,
    // Small runtime overrides; static defaults belong in styles.css.
    styles: {
        "--input-height": inputHeight
    }
};

export const layout = formsConfig.layout;
export const presets = formsConfig.presets;
export const groups = formsConfig.groups;
export const formatters = formsConfig.formatters;
export const validation = formsConfig.validation;
export const inputs = formsConfig.inputs;
export const styles = formsConfig.styles;
export const stylesheet = formsConfig.stylesheet;

export default formsConfig;
