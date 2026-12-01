import { expect, it, vi } from 'vitest';
import { ApiError } from './apiFetch';
import { fetchSavedSkills, parseResumeSkills, resumeErrorMessage } from './resume';

const respond = (status: number, body: unknown) => {
  const f = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', f);
  return f;
};

it('uploads the real file and returns what the server found', async () => {
  const f = respond(200, { skills: ['Python'] });
  const file = new File(['%PDF-'], 'cv.pdf');
  expect(await parseResumeSkills(file)).toEqual({ skills: ['Python'] });
  const [url, init] = f.mock.calls[0];
  expect(String(url)).toMatch(/\/api\/resume\/skills$/);
  expect(init?.method).toBe('POST');
  expect(init?.body).toBe(file);
  expect(new Headers(init?.headers).get('content-type')).toBe('application/pdf');
});

it('loads saved skills with GET', async () => {
  const f = respond(200, { skills: [] });
  await fetchSavedSkills();
  expect(f.mock.calls[0][1]?.method).toBeUndefined();
});

it('rejects on a server error rather than inventing skills', async () => {
  respond(422, {});
  await expect(parseResumeSkills(new File([''], 'x.pdf'))).rejects.toBeInstanceOf(ApiError);
});

it.each([[413, /10 MB/], [415, /PDF/], [422, /read any text/], [500, /manually/]])(
  'explains a %s', (status, msg) => {
    expect(resumeErrorMessage(new ApiError(status, null))).toMatch(msg);
  });

it('explains a network failure', () => {
  expect(resumeErrorMessage(new TypeError('failed'))).toMatch(/manually/);
});
