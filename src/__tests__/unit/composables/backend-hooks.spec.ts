import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { useImageBrowser } from '../../../composables/useImageBrowser';
import { buildFormPayload, submitForm } from '../../../composables/useFormSubmit';

/**
 * Backend integrations as host functions: image browse, forms. (Upload and the link picker mount
 * components: backend-hooks-components.spec.ts; data sources: backend-hooks-data-source.spec.ts.)
 * Each case checks the host function is used AND the network is not touched.
 */
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('image browse as a function', () => {
  test('a bare function lists files: no fetch, the page of the host is shown', async () => {
    const browse = vi.fn().mockResolvedValue({
      items: [
        { url: 'a.jpg', name: 'a.jpg' },
        { url: 'b.jpg', name: 'b.jpg', thumb: 't/b.jpg' }
      ],
      directories: [{ path: 'holidays', name: 'holidays' }],
      total: 40
    });
    const browser = useImageBrowser(browse, { urlPrefix: '/cdn' });

    expect(browser.enabled).toBe(true);
    await browser.load();

    expect(browse).toHaveBeenCalledWith({ page: 1, pageSize: 24, query: '', path: '' });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(browser.items.value.map((i: any) => i.url)).toEqual(['/cdn/a.jpg', '/cdn/b.jpg']);
    expect(browser.items.value[1].thumb).toBe('/cdn/t/b.jpg');
    expect(browser.directories.value).toEqual([{ path: 'holidays', name: 'holidays' }]);
    expect(browser.total.value).toBe(40);
    expect(browser.hasNextPage.value).toBe(true);
  });

  test('paging, searching and entering a folder call the function again with the new state', async () => {
    const browse = vi.fn().mockResolvedValue([{ url: 'x.png' }]);
    const browser = useImageBrowser(browse);

    await browser.load();
    browser.setPage(2);
    await vi.waitFor(() => expect(browse).toHaveBeenLastCalledWith({ page: 2, pageSize: 24, query: '', path: '' }));

    browser.setQuery('logo');
    await vi.advanceTimersByTimeAsync(400);
    expect(browse).toHaveBeenLastCalledWith({ page: 1, pageSize: 24, query: 'logo', path: '' });

    await browser.enterDir('holidays');
    expect(browse).toHaveBeenLastCalledWith({ page: 1, pageSize: 24, query: '', path: 'holidays' });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('a bare array is a page of items; a failing function shows the error and does not throw', async () => {
    const ok = useImageBrowser(() => [{ url: 'one.jpg' }, { url: '' }]);

    await ok.load();
    expect(ok.items.value.map((i: any) => i.url)).toEqual(['one.jpg']);

    const bad = useImageBrowser(() => Promise.reject(new Error('quota')));

    await bad.load();
    expect(bad.error.value).toBe('quota');
  });

  test('the REST config object still works, and { fetch } is the same hook inside the object form', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ data: { files: [{ path: 'r.jpg', name: 'r.jpg' }] } })
    });

    const rest = useImageBrowser({ url: '/api/files' });

    await rest.load();
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(rest.items.value[0].url).toBe('r.jpg');

    const fn = vi.fn().mockResolvedValue({ items: [{ url: 'f.jpg' }] });
    const inObject = useImageBrowser({ fetch: fn, pageSize: 5 });

    await inObject.load();
    expect(fn).toHaveBeenCalledWith({ page: 1, pageSize: 5, query: '', path: '' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});

describe('form submission as a function', () => {
  const fields = [
    { type: 'text', label: 'Name' },
    { type: 'email', label: 'Email', name: 'email_address' },
    { type: 'file', label: 'CV' },
    { type: 'iframe', label: 'Map' }
  ];
  const file = new File(['x'], 'cv.pdf');
  const input = (over: Record<string, unknown> = {}) => ({
    blockId: 'blk-1',
    actionType: 'webhook',
    actionUrl: 'https://hook.test/in',
    fields,
    formData: ['Ann', 'ann@x.test', 'cv.pdf', ''],
    fileData: { 2: file },
    ...over
  });

  test('buildFormPayload: values by label, files apart, stable names, iframes skipped', () => {
    const payload = buildFormPayload(input() as any);

    expect(payload.blockId).toBe('blk-1');
    expect(payload.formKey).toBe('form');
    expect(payload.values).toEqual({ Name: 'Ann', Email: 'ann@x.test' });
    expect(payload.files).toEqual({ CV: file });
    expect(payload.fields.map(f => f.name)).toEqual(['name', 'email_address', 'cv']);
  });

  test('with a host function the submission goes to it and nothing is posted', async () => {
    const handler = vi.fn().mockResolvedValue(undefined);

    await submitForm(buildFormPayload(input() as any), handler);

    expect(handler).toHaveBeenCalledOnce();
    expect(handler.mock.calls[0][0].values.Name).toBe('Ann');
    expect(handler.mock.calls[0][0].actionUrl).toBe('https://hook.test/in');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('a rejecting host function rejects the submission (the form shows the error)', async () => {
    await expect(
      submitForm(buildFormPayload(input() as any), () => Promise.reject(new Error('captcha')))
    ).rejects.toThrow('captcha');
  });

  test('without a host function the webhook is the default: JSON, then multipart with a file', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, status: 200 });

    await submitForm(buildFormPayload(input({ fileData: {} }) as any), null);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://hook.test/in',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Name: 'Ann', Email: 'ann@x.test', CV: 'cv.pdf' })
      })
    );

    await submitForm(buildFormPayload(input() as any), null);
    const body = (global.fetch as any).mock.calls[1][1].body as FormData;

    expect(body).toBeInstanceOf(FormData);
    expect(body.get('Name')).toBe('Ann');
    expect(body.get('CV')).toBeInstanceOf(File);
  });

  test('the webhook default throws on a non-2xx answer; action-type none posts nothing', async () => {
    (global.fetch as any).mockResolvedValue({ ok: false, status: 422 });
    await expect(submitForm(buildFormPayload(input() as any), null)).rejects.toThrow('HTTP 422');

    (global.fetch as any).mockClear();
    await submitForm(buildFormPayload(input({ actionType: 'none' }) as any), null);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
