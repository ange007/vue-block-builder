// Starter sections the editor can add. `builder` is the page builder instance.

export function addSection(builder: any): void {
  builder.addByName('section', {
    items: [
      {
        identifier: 'column',
        index: 1,
        items: [],
        props: {
          size: 6
        }
      },
      {
        identifier: 'column',
        index: 2,
        items: [],
        props: {
          size: 6
        }
      }
    ]
  });
}

export function addCustomSection(builder: any): void {
  builder.addByName('section', {
    items: [
      {
        identifier: 'column',
        index: 1,
        props: {
          size: 6
        },
        items: [
          {
            identifier: 'image',
            data: {}
          },
          {
            identifier: 'text',
            data: {
              main: {
                text: 'Text'
              }
            }
          },
          {
            identifier: 'raw',
            data: {}
          }
        ]
      },
      {
        identifier: 'column',
        index: 2,
        props: {
          size: 6
        },
        items: [
          {
            identifier: 'header',
            data: {
              main: {
                text: 'Header',
                size: 3
              }
            }
          },
          {
            identifier: 'text',
            data: {}
          }
        ]
      }
    ]
  });
}
