import { afterEach, expect, it, vi } from 'vitest';
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });
it('never sends a resume to a remote server from local mode', async () => {
  vi.stubEnv('VITE_LOCAL_ONLY', 'true');
  vi.stubEnv('VITE_API_BASE_URL', 'https://remote.example.test');
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  const { parseResumeSkills } = await import('./resume');
  await expect(parseResumeSkills(new File(['synthetic'], 'synthetic.pdf'))).rejects.toThrow('will not send');
  expect(request).not.toHaveBeenCalled();
});
it('never sends job preferences to a remote server from local mode', async () => {
  vi.stubEnv('VITE_LOCAL_ONLY', 'true');
  vi.stubEnv('VITE_USE_REAL_JOBS', 'true');
  vi.stubEnv('VITE_API_BASE_URL', 'https://remote.example.test');
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  const { fetchMatchedJobsWithMeta } = await import('./jobs');
  const { DEFAULT_STATE } = await import('./userState');
  await expect(fetchMatchedJobsWithMeta({preferences:DEFAULT_STATE.preferences,resumeSkills:[]})).rejects.toThrow('loopback');
  expect(request).not.toHaveBeenCalled();
});
