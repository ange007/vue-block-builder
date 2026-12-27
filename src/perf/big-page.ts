import type { TBaseElementStructure } from '../core/interfaces';

/**
 * A deterministic page of raw schema nodes for the perf specs: `sections` sections, each with
 * 2 columns, each column with 4 blocks in the order header, text, button, image.
 *
 * `sections` x 1 + `sections` x 2 + `sections` x 2 x 4 = 11 x `sections` nodes, so 150 sections
 * give 1650 - big enough to measure history serialisation and trimming without a hand-written
 * schema and small enough to stay readable in a failure message.
 *
 * No store, no history, no DOM: only plain objects, so a spec can parse it in the node
 * environment (and a later stage can hand it to whatever it measures).
 */
export function bigPage(sections = 150): TBaseElementStructure[] {
  const result: TBaseElementStructure[] = [];

  for (let section = 1; section <= sections; section++) {
    const columns: TBaseElementStructure[] = [];

    for (let column = 1; column <= 2; column++) {
      const where = `s${section}c${column}`;

      columns.push({
        identifier: 'column',
        props: { size: 6 },
        items: [
          { identifier: 'header', data: { main: { text: { en: `Heading ${where}` }, size: 2 } } },
          { identifier: 'text', data: { main: { text: { en: `Paragraph ${where}` } } } },
          { identifier: 'button', data: { main: { text: { en: `Button ${where}` }, url: '#' } } },
          { identifier: 'image', data: { main: { src: `/images/${where}.jpg`, alt: { en: `Image ${where}` } } } }
        ]
      });
    }

    result.push({
      identifier: 'section',
      data: { main: { title: { en: `Section ${section}` }, size: 'boxed' } },
      items: columns
    });
  }

  return result;
}
