import { expect, it } from 'vitest';
import { jobResultMessage, summarizeApplications } from './localOverview';
it('combines both sources, counts exact URL once, and excludes unsubmitted records', () => {
 const local = [{url:'https://example.test/1',status:'Interview',updatedAt:'2026-12-16T12:00:00Z'}, { status: 'Preparing' }];
 const other = [{url:'https://example.test/1',status:'saved',updatedAt:'2026-12-17T11:00:00Z'}, { status:'Offer',updatedAt:'invalid' }];
 expect(summarizeApplications(local,other,Date.parse('2026-12-17T12:00:00Z'))).toEqual({applications:2,appliedThisWeek:1,interviews:1,offers:1});
 expect(other[0].status).toBe('saved');
});
it('distinguishes samples, no snapshot, and unavailable', () => {
 expect(jobResultMessage('samples').detail).toContain('never live');
 expect(jobResultMessage('saved').detail).toContain('does not fetch');
 expect(jobResultMessage('no_snapshot').label).not.toBe(jobResultMessage('unavailable').label);
});
