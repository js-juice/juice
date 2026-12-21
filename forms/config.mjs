import layoutDefaults from "./presets/layout.mjs";
import formatDefaults from "./presets/format.mjs";
import validationDefaults from "./presets/validation.mjs";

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
    styles: {},
    initialize: function () {
        const config = formsConfig;
        function stylesheetLoaded() {
            //Get Standard Input Height
            const input = document.createElement("input");
            input.type = "text";
            // Match the native input styles used inside the form components.
            input.style.position = "absolute";
            input.style.visibility = "hidden";
            input.style.pointerEvents = "none";
            input.style.display = "block";
            input.style.boxSizing = "border-box";
            input.style.height = "auto";
            input.style.width = "100%";
            input.style.margin = "0";
            input.style.border = "0";
            input.style.padding = "0";
            input.style.backgroundColor = "transparent";
            input.style.color = "var(--input-color, #293241)";
            input.style.fontFamily =
                "var(--form-input-font-family, var(--form-font-family, system-ui, Segoe UI, Roboto, Arial, sans-serif))";
            input.style.fontSize = "var(--input-font-size, var(--form-font-size, inherit))";
            input.tabIndex = -1;
            input.setAttribute("aria-hidden", "true");

            document.body.appendChild(input);
            const inputHeight = getComputedStyle(input).height;
            input.remove();

            config.styles["--input-height"] = inputHeight;
            //Compile Stylesheet
            let style = document.head.querySelector("style[data-juice-forms-root-styles]");
            if (!style) {
                style = document.createElement("style");
                style.setAttribute("data-juice-forms-root-styles", "");
                document.head.appendChild(style);
            }
            // Keep config overrides after the stylesheet, including when it is re-enabled.
            if (link?.isConnected) link.after(style);
            const declarations = Object.entries(config.styles || {})
                .filter(([property, value]) => property.startsWith("--") && value != null)
                .map(([property, value]) => `    ${property}: ${String(value)};`)
                .join("\n");

            style.textContent = declarations ? `:where(:root, body) {\n${declarations}\n}` : "";
        }

        let link = document.head.querySelector("link[data-juice-forms-stylesheet]");
        const href = this.stylesheet;
        if (href) {
            if (!link) {
                link = document.createElement("link");
                link.rel = "stylesheet";
                link.setAttribute("data-juice-forms-stylesheet", "");
                document.head.appendChild(link);
            }
            link.addEventListener("load", stylesheetLoaded);
            const resolved = new URL(href, document.baseURI).href;
            if (link.href !== resolved) {
                link.href = resolved;
            }
        } else {
            link?.remove();
        }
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
