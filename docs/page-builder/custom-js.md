# Custom JavaScript per Element

Per-element JS snippets that run on mount, scoped to the element's DOM node. **Disabled by default** — host opts in explicitly via the `allow-custom-js` prop.

## When to use

- Wire a counter that animates on scroll
- Trigger analytics events on element view
- Submit a form to a custom endpoint
- Initialize a third-party widget bound to the element
- Toggle classes / attributes based on URL params

## Security model

User-supplied JavaScript is evaluated via `new Function()` in the browser when:
1. The schema field `data.custom.js` contains a non-empty string.
2. The host wraps `<pb-render>` (or `<pb-editor>`) with `:allow-custom-js="true"`.

Without (2), the renderer is purely schema-driven and never executes string-as-code. **The editor never executes user JS regardless** — only `<pb-render>` does, and only when the host opts in. This keeps the editing experience safe even if a malicious schema is loaded.

When opted in, user JS runs in a function-level scope (IIFE wrapped). Globals are still reachable (`window`, `document`, etc.) — there is **no sandbox**. The host opts in only when the schema source is trusted.

## Available scope

The user's JS runs with three explicit identifiers:

| Identifier | Type                    | Description                                                            |
|------------|-------------------------|------------------------------------------------------------------------|
| `el`       | `HTMLElement`           | The DOM node for this element. Equivalent to `document.getElementById(this id)`. Bound as `this` of the IIFE. |
| `data`     | `IElementData`          | Read-only snapshot of the element's data bag (`main`, `additional`, `custom`, `responsive`). |
| `pb`       | `PbCustomJsHelpers`     | Host-provided helpers via `provide('pb-custom-js-helpers', { ... })`. Empty `{}` if not wired. |

Standard browser globals (`window`, `document`, `console`, `fetch`, `setTimeout`, etc.) are also reachable.

## Cleanup

If the user JS returns a function, it's stored as a cleanup callback and invoked on unmount. Use this to remove listeners, cancel intervals, etc.

```js
const onScroll = () => console.log('scroll');

window.addEventListener('scroll', onScroll);

return () => window.removeEventListener('scroll', onScroll);
```

## Usage in editor

1. Select an element in the canvas.
2. Open the **Custom** tab in the sidebar.
3. Below "Style (CSS)" and "Classes" you'll see "JavaScript (on mount)".
4. Type your snippet (CodeMirror autocompletes `el`, `data`, `pb`, `pb.fetch`, `pb.emit`, etc.).
5. Save the page.

## Wiring the host (optional helpers)

```vue
<template>
  <pb-render
    :structure="page.schema"
    :allow-custom-js="trustsSchema"
  />
</template>

<script>
import { provide } from 'vue';
import { PageBuilderRenderer as PbRender } from 'vue-block-builder';

export default {
  components: { PbRender },
  setup() {
    // Provide helpers reachable as `pb` inside user JS
    provide('pb-custom-js-helpers', {
      fetch: (...args) => window.fetch(...args),
      emit: (event, payload) => window.dispatchEvent(new CustomEvent(event, { detail: payload }))
    });

    return { trustsSchema: true };
  }
};
</script>
```

## Example snippets

### Animate counter on scroll

```js
const target = parseInt(el.dataset.count ?? '100', 10);
let current = 0;
const obs = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting || current >= target) {
        return;
    }

    const tick = () => {
        current = Math.min(current + Math.ceil(target / 60), target);
        el.textContent = String(current);

        if (current < target) {
            requestAnimationFrame(tick);
        }
    };

    tick();
});

obs.observe(el);
return () => obs.disconnect();
```

### Initialize a third-party chart

```js
import('chart.js').then(({ Chart }) => {
    new Chart(el.querySelector('canvas'), {
        type: 'bar',
        data: data.main.chartData ?? { labels: [], datasets: [] }
    });
});
```

### Track view event

```js
const obs = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
        pb.emit?.('section-view', { id: el.id, label: data.meta?.name });
        obs.disconnect();
    }
});

obs.observe(el);
return () => obs.disconnect();
```

## Limits

- No `import` statements at the top level — the snippet runs as a function body, not a module. Use dynamic `import()` instead.
- No top-level `await` — wrap in an `async` IIFE if needed.
- Errors are caught, logged via `console.error`, and don't crash the page.
- Cleanup function runs on unmount; if user JS doesn't return one, no cleanup happens.

## Best practices

- Keep snippets short. If logic exceeds ~15 lines, lift it to a host-provided `pb.helper(name, fn)` and call from JS.
- Always return a cleanup function for any subscriptions / observers / timers.
- Don't rely on globals being writable — the host may freeze them in production.
- Test on the renderer side; editor never runs the JS.
