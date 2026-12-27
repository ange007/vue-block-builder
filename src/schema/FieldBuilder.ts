/**
 * A minimal fluent builder for the edit-form field schemas the built-in elements and sections
 * declare (`getEditOptionsMainTab()`).
 *
 * It produces the same plain objects as `vue-edit-form-inputs`' `InputBuilder` for the handful of
 * calls the render-side classes use, WITHOUT importing that package: the render path
 * (`vue-block-builder/renderer`) registers these classes, and a page that only renders must not
 * need the form library installed. The editor feeds the objects to `EditFormInputs` as before.
 */
export type FieldSchema = Record<string, unknown> & { type: string };

export class FieldBuilder {
  private readonly config: FieldSchema;

  constructor(type: string) {
    this.config = { type };
  }

  static text(key?: string): FieldBuilder {
    return FieldBuilder.of('text', key);
  }

  static select(key?: string): FieldBuilder {
    return FieldBuilder.of('select', key);
  }

  static checkbox(key?: string): FieldBuilder {
    return FieldBuilder.of('checkbox', key);
  }

  private static of(type: string, key?: string): FieldBuilder {
    const builder = new FieldBuilder(type);

    if (key) {
      builder.setKey(key);
    }

    return builder;
  }

  setKey(key: string): this {
    this.config.key = key;

    return this;
  }

  setLabel(label: string): this {
    this.config.label = label;

    return this;
  }

  setRules(rules: string[]): this {
    this.config.rules = rules;

    return this;
  }

  setOption(key: string, value: unknown): this {
    const options = (this.config.options ?? {}) as Record<string, unknown>;

    options[key] = value;
    this.config.options = options;

    return this;
  }

  toObject(): Record<string, unknown> {
    return JSON.parse(JSON.stringify(this.config));
  }
}
