import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Loader2,
  Mail,
  Inbox,
  Send,
  CalendarClock,
  Dot,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import ApplicationProgress from '../components/ApplicationProgress';
import { envFlag } from '../lib/apiFetch';
import { Chip } from '../components/ui/Chip';
import { ParallaxLayer, TiltCard } from '../components/ui/Parallax';
import { useUser } from '../context/UserContext';
import { useTrackedJobs } from '../context/TrackedJobsContext';
import { fetchMatchedJobsWithMeta } from '../lib/jobs';
import { careerChange, careerKeys, readLocal, type LocalApplication } from '../lib/localCareer';
import { jobResultMessage, mergeApplications, type JobResultSource } from '../lib/localOverview';
import { useEmailFeed } from '../lib/useEmailFeed';
import type { Job } from '../lib/types';
import type { EmailStatus } from '../lib/email';

export function Dashboard() {
  const { preferences } = useUser();
  const { tracked } = useTrackedJobs();

  const readApplications = () => {
    try { return { rows: readLocal<LocalApplication>(careerKeys.applications), available: true }; }
    catch { return { rows: [], available: false }; }
  };
  const [localLog, setLocalLog] = useState(readApplications);
  useEffect(() => {
    const update = () => setLocalLog(readApplications());
    window.addEventListener(careerChange, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(careerChange, update);
      window.removeEventListener('storage', update);
    };
  }, []);
  const local = localLog.rows.filter((row) => typeof row.status === 'string').map((row) => ({
    url: row.url, title: row.title, updatedAt: row.updatedAt, id: 'local-' + row.id, status: row.status.toLowerCase(), company: 'Local log', icon: '•',
  }));
  const tracker = tracked.map((t) => ({
    id: 'tracked-' + t.jobId, url: t.job.url ?? '', status: t.status, updatedAt: t.updatedAt,
    company: t.job.company, icon: t.job.companyEmoji, title: t.job.title,
  }));
  const merged = mergeApplications(local, tracker);
  const stages = [
    { key: 'planning', label: 'Saved / preparing', statuses: ['saved', 'interested', 'preparing'] },
    { key: 'applied', label: 'Applied', statuses: ['applied'] },
    { key: 'screening', label: 'Screening', statuses: ['screening'] },
    { key: 'interview', label: 'Interview', statuses: ['interview'] },
    { key: 'offer', label: 'Offer', statuses: ['offer'] },
    { key: 'rejected', label: 'Rejected', statuses: ['rejected'] },
    { key: 'withdrawn', label: 'Withdrawn', statuses: ['withdrawn'] },
  ];
  const counts = stages.map((stage) => ({
    key: stage.key, label: stage.label,
    count: merged.filter((row) => stage.statuses.includes(row.status)).length,
  }));
  const mostRecent = merged.filter((row) => Number.isFinite(Date.parse(row.updatedAt)))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
  const latest = mostRecent ? {
    title: mostRecent.title, updatedAt: mostRecent.updatedAt,
    status: mostRecent.status.charAt(0).toUpperCase() + mostRecent.status.slice(1),
  } : undefined;

  const [recent, setRecent] = useState<Job[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [source, setSource] = useState<JobResultSource | null>(null);
  const [lastRun, setLastRun] = useState<string | null>(null);
  const showEmailActivity = envFlag('VITE_USE_REAL_EMAIL');

  useEffect(() => {
    let cancelled = false;
    setLoadingMatches(true);
    fetchMatchedJobsWithMeta({
      preferences,
      resumeSkills: preferences.resumeSkills,
      limit: 4,
    })
      .then((result) => {
        if (cancelled) return;
        setRecent(result.jobs);
        setSource(result.source);
        setLastRun(result.lastSuccessfulRun);
      })
      .catch(() => {
        if (cancelled) return;
        setRecent([]);
        setSource('unavailable');
        setLastRun(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingMatches(false);
      });
    return () => {
      cancelled = true;
    };
  }, [preferences]);

  return (
    <div className="space-y-12" style={{ perspective: '1200px' }}>
      {!localLog.available && <p role="alert">The local application log could not be read. These totals may be incomplete.</p>}
      <ApplicationProgress stages={counts} total={merged.length} latest={latest}>
        <Link to="/tracked#local-application-log" className="bg-accent-grad rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2">
          {merged.length ? 'Update an application' : 'Add or import applications'}
        </Link>
      </ApplicationProgress>

      {showEmailActivity && (
        <ParallaxLayer depth={8}><ConnectedEmailActivity /></ParallaxLayer>
      )}

      {/* Recent + filter snapshot */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <ParallaxLayer depth={7} className="xl:col-span-2">
          <Card className="!p-8">
            <div className="flex items-center justify-between mb-7">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">Job matches</h2>
                <p className="text-sm text-ink-mute mt-1">
                  {loadingMatches ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={14} className="animate-spin" />
                      Matching against your resume…
                    </span>
                  ) : (
                    source ? jobResultMessage(source, lastRun).detail : 'Checking local results…'
                  )}
                </p>
              </div>
              <Link to="/jobs">
                <Button variant="glass" size="sm" rightIcon={<ArrowUpRight size={14} />}>
                  Browse jobs
                </Button>
              </Link>
            </div>
            <div className="space-y-4">
              {recent.map((j, i) => (
                <ParallaxLayer key={j.id} depth={4 + i * 2}>
                  <div className="glass rounded-2xl p-5 flex items-center gap-4 hover:bg-white/60 transition">
                    <div className="h-14 w-14 grid place-items-center text-2xl rounded-2xl neu-sm shrink-0">
                      {j.companyEmoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-ink truncate">{j.title}</span>
                        <span className="chip !text-[10px]">{j.type}</span>
                      </div>
                      <div className="text-sm text-ink-mute mt-1">
                        {j.company} · {j.location}
                      </div>
                    </div>
                    <div className="hidden md:flex flex-col items-end shrink-0">
                      <div className="text-sm font-bold text-grad">{j.matchStatus === 'insufficient' ? 'N/A' : `${j.matchScore}%`}</div>
                      <div className="text-xs text-ink-mute">match</div>
                    </div>
                    <Link to="/jobs">
                      <Button variant="primary" size="sm">
                        View
                      </Button>
                    </Link>
                  </div>
                </ParallaxLayer>
              ))}
            </div>
          </Card>
        </ParallaxLayer>

        <ParallaxLayer depth={12}>
          <TiltCard max={4}>
            <Card className="!p-8">
              <h2 className="font-display text-2xl font-bold text-ink">Active filters</h2>
              <p className="text-sm text-ink-mute mt-1">
                Filters used when matching available job results.
              </p>

              <div className="mt-6 space-y-5">
                <FilterRow title="Job type">
                  {preferences.jobTypes.map((t) => (
                    <Chip key={t} active className="capitalize">
                      {t}
                    </Chip>
                  ))}
                </FilterRow>
                <FilterRow title="Locations">
                  {preferences.locations.slice(0, 4).map((l) => (
                    <Chip key={l}>{l}</Chip>
                  ))}
                  {preferences.locations.length > 4 && (
                    <Chip>+{preferences.locations.length - 4}</Chip>
                  )}
                </FilterRow>
                <FilterRow title="Roles">
                  {preferences.desiredRoles.map((r) => (
                    <Chip key={r}>{r}</Chip>
                  ))}
                </FilterRow>
                <FilterRow title="Keywords">
                  {preferences.keywords.slice(0, 6).map((k) => (
                    <Chip key={k}>{k}</Chip>
                  ))}
                </FilterRow>
                <div className="neu-inset rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-ink-mute">
                      Salary
                    </div>
                    <div className="font-bold text-ink mt-0.5">
                      ${(preferences.minSalary / 1000).toFixed(0)}k — $
                      {(preferences.maxSalary / 1000).toFixed(0)}k
                    </div>
                  </div>
                  {preferences.visaSponsorship && (
                    <span className="chip-active !text-[10px]">Visa sponsored</span>
                  )}
                </div>
              </div>

              <Link to="/settings" className="block">
                <Button variant="neu" className="w-full mt-7">
                  Edit preferences
                </Button>
              </Link>
            </Card>
          </TiltCard>
        </ParallaxLayer>
      </div>
    </div>
  );
}

function ConnectedEmailActivity() {
  const { status, loading } = useEmailFeed();
  return <EmailActivity status={status} loading={loading} />;
}
function FilterRow({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wider text-ink-mute mb-2.5">
        {title}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const RELATIVE_TIME = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
function relativeTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const diffMin = Math.round((Date.parse(iso) - Date.now()) / 60_000);
  if (Math.abs(diffMin) < 60) return RELATIVE_TIME.format(diffMin, 'minute');
  const diffHr = Math.round(diffMin / 60);
  if (Math.abs(diffHr) < 48) return RELATIVE_TIME.format(diffHr, 'hour');
  const diffDay = Math.round(diffHr / 24);
  return RELATIVE_TIME.format(diffDay, 'day');
}

function EmailActivity({
  status,
  loading,
}: {
  status: EmailStatus | null;
  loading: boolean;
}) {
  return (
    <Card className="!p-8">
      <div className="flex items-center gap-3 mb-7">
        <div className="h-12 w-12 grid place-items-center rounded-2xl bg-accent-grad text-white shadow-[0_8px_24px_rgba(124,92,255,0.45)]">
          <Mail size={20} />
        </div>
        <div className="flex-1">
          <h2 className="font-display text-2xl font-bold text-ink">Inbox &amp; outreach</h2>
          <p className="text-sm text-ink-mute mt-0.5">
            Live activity from your connected email — updates stream in as the agent works.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          {loading ? 'CONNECTING' : 'LIVE'}
        </span>
      </div>

      {!status ? (
        <div className="text-sm text-ink-mute inline-flex items-center gap-2">
          <Loader2 size={14} className="animate-spin" />
          Loading email activity…
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Outbound */}
          <div className="neu-inset rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-mute mb-3">
              <Send size={14} />
              Outbound
            </div>
            <div className="font-display font-extrabold text-3xl text-ink leading-none">
              {status.outbound.sentToday}
            </div>
            <div className="text-xs text-ink-mute mt-1">
              sent today · {status.outbound.sentTotal} all-time
            </div>
            <div className="mt-4 space-y-1.5 text-xs text-ink-soft">
              <div className="flex items-center justify-between">
                <span>In flight</span>
                <span className="font-semibold text-ink">{status.outbound.inFlight}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last sent</span>
                <span className="font-semibold text-ink">
                  {relativeTime(status.outbound.lastSentAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Inbound */}
          <div className="neu-inset rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-mute mb-3">
              <Inbox size={14} />
              Inbound replies
            </div>
            <div className="font-display font-extrabold text-3xl text-ink leading-none">
              {status.inbound.unread}
              <span className="text-base text-ink-mute font-bold"> unread</span>
            </div>
            <div className="text-xs text-ink-mute mt-1">
              {status.inbound.repliesToday} replied today · {status.inbound.threadsTotal} threads
            </div>
            <div className="mt-4 space-y-2.5">
              {status.inbound.latestThreads.slice(0, 3).map((t) => (
                <div key={t.threadId} className="glass rounded-xl p-2.5">
                  <div className="flex items-center gap-1.5 text-xs">
                    {t.unread && (
                      <Dot size={20} className="text-accent-violet shrink-0 -mx-1.5" />
                    )}
                    <span className="font-semibold text-ink truncate">{t.from.name}</span>
                    <span className="ml-auto text-ink-mute text-[10px] shrink-0">
                      {relativeTime(t.receivedAt)}
                    </span>
                  </div>
                  <div className="text-xs text-ink-mute truncate mt-0.5">{t.subject}</div>
                </div>
              ))}
              {status.inbound.latestThreads.length === 0 && (
                <div className="text-xs text-ink-mute italic">no replies yet</div>
              )}
            </div>
          </div>

          {/* Follow-ups */}
          <div className="neu-inset rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-mute mb-3">
              <CalendarClock size={14} />
              Scheduled follow-ups
            </div>
            <div className="font-display font-extrabold text-3xl text-ink leading-none">
              {status.followUps.scheduledTotal}
            </div>
            <div className="text-xs text-ink-mute mt-1">in queue</div>
            <div className="mt-4 space-y-2.5">
              {status.followUps.items.slice(0, 3).map((f) => (
                <div key={f.id} className="glass rounded-xl p-2.5">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="font-semibold text-ink truncate">{f.to.name}</span>
                    <span className="ml-auto text-ink-mute text-[10px] shrink-0">
                      {relativeTime(f.scheduledFor)}
                    </span>
                  </div>
                  <div className="text-xs text-ink-mute truncate mt-0.5">
                    {f.template.replace(/-/g, ' ')}
                  </div>
                </div>
              ))}
              {status.followUps.items.length === 0 && (
                <div className="text-xs text-ink-mute italic">queue empty</div>
              )}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
