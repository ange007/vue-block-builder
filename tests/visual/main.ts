import { createApp } from 'vue';
import App from './App.vue';

import * as bvn from 'bootstrap-vue-next';
import 'bootstrap/dist/css/bootstrap.css';
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css';

import { createI18n } from 'vue-i18n';
import { createPinia } from 'pinia';

import { createBootstrapVue3Adapter, PB_ADAPTER_KEY } from '../../src/adapters';
import { registerAdapter, setAdapter } from '../../src/adapters/registry';
import pbMessages from '../../src/locales';

// Register the adapter in the global registry so BaseSchemaElement.getRenderTemplate()
// can resolve template functions (it uses getAdapter(), not Vue inject).
const adapter = createBootstrapVue3Adapter();
registerAdapter(adapter);
setAdapter(adapter.name);

// Side-effect: registerPlugin calls
import '../../src/sections';
import '../../src/blocks';
import '../../src/elements';

const i18n = createI18n({
  legacy: true,
  locale: 'en',
  fallbackLocale: 'en',
  messages: pbMessages as any,
  silentTranslationWarn: true,
  silentFallbackWarn: true
});

const app = createApp(App);

// bootstrap-vue-next 1.x does not register its components on the app: the host does, because the
// adapter names them as strings ('BModal', 'BOffcanvas').
for (const [name, value] of Object.entries(bvn)) {
  if (/^B[A-Z]/.test(name) && value && typeof value === 'object') {
    app.component(name, value as any);
  }
}

app.use(bvn.createBootstrap());
app.use(createPinia());
app.use(i18n);
app.provide(PB_ADAPTER_KEY as symbol, createBootstrapVue3Adapter());
app.mount('#app');
