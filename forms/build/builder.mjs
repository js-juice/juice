export { default as InputBuilder } from "./input.mjs";

export class FormFieldSet {
    constructor(title, inputs) {
        this.title = title;
        this.inputs = inputs;
    }

    build() {
        const fieldset = document.createElement("input-fieldset");
        fieldset.className = "form-fieldset";
        fieldset.setAttribute("label", this.title);

        for (let i = 0; i < this.inputs.length; i++) {
            fieldset.appendChild(this.inputs[i]);
        }
        return fieldset;
    }
}

export class FormRow {
    constructor(...inputs) {
        this.inputs = inputs;
    }
    build() {
        const formRow = document.createElement("div");
        formRow.className = "form-row";
        for (let i = 0; i < this.inputs.length; i++) {
            formRow.appendChild(this.inputs[i]);
        }
        return formRow;
    }
}

export function formRow(...inputs) {
    return new FormRow(...inputs);
}

export function type(object) {
    // Determine input type without mutating the input object
    let inputType = object.type || "text";
    if (typeof object.type === "string" && object.type.includes("input-") && !object.tag) {
        // If type includes the input prefix set input tag
        object.tag = object.type;
        object.type = object.type.replace("input-", "");
    }
    return inputType;
}

export function name(object) {
    return object.name ?? object.id ?? null;
}

export function input(object) {
    const inputFn = input;
    object = { ...object };
    const inputType = type(object);
    const tagName = inputType.startsWith("input-") ? inputType : `input-${inputType}`;
    const input = document.createElement(tagName);
    delete object.type;
    input.name = name(object);
    if (inputType == "fieldset") {
        if (Array.isArray(object.fields)) {
            object.fields.map((schema) => input.appendChild(inputFn(schema)));
        } else {
            for (let key in object.fields) {
                const schema = object.fields[key];
                input.appendChild(inputFn(schema));
            }
        }
    }
    input.value =
        object.value !== undefined && object.value !== null
            ? String(object.value)
            : object.default !== undefined && object.default !== null
              ? String(object.default)
              : "";

    if (object.class) {
        if (typeof object.class === "string") {
            // Merge class string with any existing className
            input.className = [input.className, object.class].filter(Boolean).join(" ");
        } else if (Array.isArray(object.class)) {
            for (let i = 0; i < object.class.length; i++) {
                input.classList.add(object.class[i]);
            }
        }
    }
    if (object.options || object.set) {
        let options = object.options || object.set;
        // If options is an object (not array), convert to array of { value, label }
        if (!Array.isArray(options) && typeof options === "object") {
            options = Object.entries(options).map(([label, value]) => ({ label, value }));
        }
        for (let i = 0; i < options.length; i++) {
            let value = options[i].value !== undefined ? options[i].value : options[i];
            let label = options[i].label !== undefined ? options[i].label : options[i];
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            input.appendChild(option);
        }
        delete object.options;
    }

    for (let key of Object.keys(object)) {
        const value = object[key];
        // Only set attribute if value is a primitive (string, number, boolean)
        if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
            input.setAttribute(key, value);
        }
        // Optionally, serialize arrays or objects if needed
        // else if (Array.isArray(value) || typeof value === "object") {
        //     input.setAttribute(key, JSON.stringify(value));
        // }
    }
    return input;
}

/**
Example Form Schema 
Properties:
    type: basetype:subtype(optional) 
        basetypes[string, number, integer, boolean, date, datetime, measurement],
    label: The text for the label of the input,
    default: The default value for the field,
    tag|field: The tag name of the input,
    description: Input Description Text,
    set|options: Either a object (key:value) or an array ([value, value]) constraining the acceptable values allowed,
    if-value: Object where keys represent the value that a field could be if it matches then the action value should apply value should apply
    hidden: Should this input be hidden by default,
    verification: If input requires a verification or validation add it here,
    format: If input text should be formatted specify the format here,
    attributes: If not covered in the properties above Custom attributes can be added using the attributes property

Typed Properties:
    number|integer|decimal|float: Each numeric type can include a min and max property


{
      "href": {
        "type": "string:link",
        "default": "#",
        "field": "input-text",
        "description": "Link destination: HTTP(S), mailto, tel, /path, or #anchor."
      },
      "text": {
        "type": "string",
        "default": "Learn more",
        "field": "input-text",
        "description": "Link text and accessible name, including when the label is hidden."
      },
      "label": {
        "type": "boolean",
        "default": true,
        "field": "input-select",
        "description": "Show the text label.",
        "set": {
          "No": false,
          "Yes": true
        }
      },
      "icon": {
        "type": "boolean",
        "default": true,
        "field": "input-select",
        "description": "Show the icon when an image is supplied.",
        "set": {
          "No": false,
          "Yes": true
        },
        "if-value": {
          "true": {
            "action": "show",
            "target": "icon-properties"
          },
          "false": {
            "action": "hide",
            "target": "icon-properties"
          }
        }
      },
      "icon-properties": {
        "hidden": true,
        "type": "fieldset",
        "label": "Icon Detail",
        "fields": {
          "icon-src": {
            "type": "url",
            "default": null,
            "field": {
              "tag": "input-image",
              "attributes": {
                "view": "compact"
              }
            },
            "description": "Image used as the decorative link icon."
          },
          "icon-position": {
            "type": "string",
            "default": "before",
            "field": "input-select",
            "description": "Where should the icon appear in relation to the text?",
            "set": [
              "before",
              "after"
            ]
          },
          "icon-width": {
            "type": "integer",
            "default": 40,
            "field": "input-number",
            "description": "Icon width in pixels.",
            "min": 1,
            "max": 512
          },
          "icon-height": {
            "type": "integer",
            "default": 40,
            "field": "input-number",
            "description": "Icon height in pixels.",
            "min": 1,
            "max": 512
          },
          "icon-gap": {
            "type": "string:measurement",
            "default": "0.5rem",
            "field": "input-text",
            "description": "Space between the icon and label."
          }
        }
      },
      "icon-src": {
        "type": "url",
        "default": null,
        "field": {
          "tag": "input-image",
          "attributes": {
            "view": "compact"
          }
        },
        "description": "Image used as the decorative link icon."
      },
      "layout": {
        "type": "string",
        "default": "inline",
        "field": "input-select",
        "description": "Arrange the icon beside or above the label.",
        "set": [
          "inline",
          "stacked"
        ]
      },
      "icon-width": {
        "type": "integer",
        "default": 40,
        "field": "input-number",
        "description": "Icon width in pixels.",
        "min": 1,
        "max": 512
      },
      "icon-height": {
        "type": "integer",
        "default": 40,
        "field": "input-number",
        "description": "Icon height in pixels.",
        "min": 1,
        "max": 512
      },
      "gap": {
        "type": "string:measurement",
        "default": "0.5rem",
        "field": "input-text",
        "description": "Space between the icon and label."
      },
      "target": {
        "type": "string",
        "default": "_self",
        "field": "input-select",
        "description": "Open in the same tab or a new tab.",
        "set": [
          "_self",
          "_blank"
        ]
      }

**/

export class FormBuilder extends EventTarget {
    title = "form";
    inputs = [];
    layout = [];

    fromSchema(schema) {
        const fragment = document.createDocumentFragment();
        for (let name in schema) {
            const data = schema[name];
            if (!data.name) data.name = name;
            fragment.appendChild(input(data));
        }
    }

    fromMap(formMap) {
        const form = document.createElement("form");
        for (let i = 0; i < formMap.length; i++) {
            if (Array.isArray(formMap[i])) {
                const row = this.fromMap(formMap[i]);
                form.appendChild(row);
            } else if (typeof formMap[i] == "object") {
                const el = input(formMap[i]);
                form.appendChild(el);
            }
        }
        return form;
    }

    constructor(name, title, config = {}) {
        super();
        this.name = name;
        this.title = title;
        this.config = config;
        this.listeners = {
            input: [],
            change: [],
            submit: []
        };
    }

    add(...asset) {
        this.layout.push(...asset);
    }

    row(label = null) {
        const row = document.createElement("div");
        row.className = "row";
        if (label) {
            const labelEl = document.createElement("label");
            labelEl.innerText = label;
            row.appendChild(labelEl);
        }
        return row;
    }

    build() {
        const config = this.config;
        const form = document.createElement("form");
        form.name = this.name;

        const formHeader = document.createElement("header");
        formHeader.innerText = this.title || "Form";
        const formBody = document.createElement("main");
        formBody.className = "form-body";

        if (config.includeInfo || this.includeInfo) {
            const info = document.createElement("form-info");
            form.appendChild(info);
        }

        form.appendChild(formBody);

        this.layout.forEach((asset) => {
            formBody.appendChild(asset.build ? asset.build() : asset);
        });

        form.addEventListener("submit", (e) => {
            if (this.listeners.submit) this.listeners.submit.forEach((fn) => fn(e));
            this.dispatchEvent(new CustomEvent("formsubmit", { detail: e }));
        });
        form.addEventListener("input", (e) => {
            if (this.listeners.input) this.listeners.input.forEach((fn) => fn(e));
            this.dispatchEvent(new CustomEvent("forminput", { detail: e }));
        });
        form.addEventListener("change", (e) => {
            if (this.listeners.change) this.listeners.change.forEach((fn) => fn(e));
            this.dispatchEvent(new CustomEvent("formchange", { detail: e }));
        });

        return form;
    }

    subscribe(fn) {
        this.onInput(fn);
        this.onChange(fn);
        this.onSubmit(fn);
    }

    onInput(fn) {
        if (!this.listeners.input) this.listeners.input = [];
        this.listeners.input.push(fn);
    }

    onChange(fn) {
        if (!this.listeners.change) this.listeners.change = [];
        this.listeners.change.push(fn);
    }

    onSubmit(fn) {
        if (!this.listeners.submit) this.listeners.submit = [];
        this.listeners.submit.push(fn);
    }
}

export default FormBuilder;
