// The canvas context menu: a right click on a block selects it and opens the menu there.
// `ctx` is the Editor component instance (it holds `ctxVisible`, `ctxX`, `ctxY`).

/** Right click inside the editor: select the block under the pointer and show the menu at it. */
export function openContextMenu(ctx: any, e: MouseEvent): void {
  let node = e.target as HTMLElement | null;

  while (node && node !== (ctx.$el as HTMLElement)) {
    if (node.classList?.contains('pb-base-element') && node.id) {
      e.preventDefault();
      ctx.pageBuilderStore.selectElementById(ctx.builder.items(), node.id);
      ctx.ctxX = e.clientX;
      ctx.ctxY = e.clientY;
      ctx.ctxVisible = true;

      return;
    }

    node = node.parentElement;
  }

  ctx.ctxVisible = false;
}
