// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

// Everything a host needs comes from the render-only entry (`vue-block-builder/renderer`): no editor import.
import Render, {
  defineBlock,
  blockProps,
  useBlock,
  useDataSource,
  registerPlugin,
  getRegisteredBlock,
  type IDataSourceConfig
} from '../../entries/renderer';

/** A host's own section: one tariff, read from the host's endpoint. */
const TariffNative = defineComponent({
  props: blockProps,
  setup(props) {
    const block = useBlock(props as never);

    useDataSource(() => props.element as never);

    return () => h('p', { class: 'tariff' }, `${block.getData('main.name', '')} ${block.getData('main.price', '')}`);
  }
});

const SOURCE: IDataSourceConfig = {
  mode: 'single',
  description: 'One tariff: name and price.',
  sample: { name: 'Basic', price: '450' }
};
const define = (identifier: string) =>
  defineBlock({ identifier, title: 'Tariff', render: TariffNative, dataSource: SOURCE });

afterEach(() => {
  document.body.innerHTML = '';
});

describe('a custom block defined through the render-only entry', () => {
  it('with a data source draws what the endpoint of the page returned', async () => {
    define('tariff-remote');

    const pinia = createPinia();

    setActivePinia(pinia);

    const dataSourceFetch = vi.fn(() => Promise.resolve({ name: 'Guard', price: 'from 450' }));
    const page = mount(Render, {
      attachTo: document.body,
      global: { plugins: [pinia] },
      props: {
        schema: [{ identifier: 'tariff-remote', data: { 'data-source': { url: '/api/tariff' } } }],
        dataSourceFetch
      }
    } as never);

    await vi.waitFor(() => expect(page.find('.tariff').text()).toBe('Guard from 450'));
    await flushPromises();
    expect(dataSourceFetch.mock.calls[0][0]).toMatchObject({ url: '/api/tariff' });
  });

  it('with a data source offers the data-source tab with its sample, like a built-in section', () => {
    const Tariff = define('tariff-with-tab') as unknown as new () => {
      getEditOptionsDataSourceTab(): Array<{ key: string; value?: string }>;
    };
    const tab = new Tariff().getEditOptionsDataSourceTab();

    expect(tab.map(input => input.key)).toEqual(expect.arrayContaining(['url', 'path']));
    expect(JSON.parse(tab.find(input => input.key === '_sample')?.value ?? 'null')).toEqual(SOURCE.sample);
  });

  it('a class registered with registerPlugin is found by its identifier', () => {
    const Later = defineBlock({ identifier: 'tariff-later', title: 'Tariff', render: TariffNative, register: false });

    registerPlugin({ name: 'host-pack', sections: [Later] });

    expect(getRegisteredBlock('tariff-later')).toBe(Later);
  });
});
