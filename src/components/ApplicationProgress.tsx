import type { ReactNode } from "react";

type Stage = {
  key: string;
  label: string;
  count: number;
};

type LatestUpdate = {
  title: string;
  status: string;
  updatedAt: string;
};

export type ApplicationProgressProps = {
  stages: readonly Stage[];
  total: number;
  latest?: LatestUpdate;
  children?: ReactNode;
};

const MAX_STAGES = 11;

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function ApplicationProgress({
  stages,
  total,
  latest,
  children,
}: ApplicationProgressProps) {
  const visibleStages = stages.slice(0, MAX_STAGES);
  const isEmpty = total <= 0;

  return (
    <section
      aria-labelledby="application-progress-title"
      className="glass w-full min-w-0 rounded-3xl border border-white/15 p-4 sm:p-7"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="application-progress-title"
          className="font-display text-ink text-2xl font-extrabold sm:text-3xl"
        >
          Application progress
        </h2>
        {!isEmpty && (
          <p className="text-ink-soft text-sm">
            <span className="text-ink font-semibold">{total}</span>{" "}
            {total === 1 ? "role" : "roles"} tracked
          </p>
        )}
      </header>

      <p className="text-ink-mute mt-1 text-sm">
        Your saved roles and local application log, with duplicate links counted once.
      </p>

      {isEmpty ? (
        <div className="neu-inset mt-5 rounded-xl p-4 sm:p-5">
          <p className="text-ink text-base font-medium">
            You&apos;re ready to start tracking.
          </p>
          <p className="text-ink-soft mt-1 text-sm">
            Add a job link or import
            your existing list to see your progress through each stage here.
          </p>
          {children && (
            <div className="mt-4 flex flex-wrap gap-3">{children}</div>
          )}
        </div>
      ) : (
        <>
          {visibleStages.length > 0 && (
            <ul
              aria-label="Applications by stage"
              className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7"
            >
              {visibleStages.map((stage) => {
                return (
                  <li
                    key={stage.key}
                    className="neu-inset flex min-w-0 flex-col rounded-xl p-3"
                  >
                    <span className="text-ink text-3xl font-bold tabular-nums leading-none">
                      {stage.count}
                    </span>
                    <span className="text-ink-soft mt-2 break-words text-sm font-medium">
                      {stage.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-5 border-t border-white/10 pt-4">
            <h3 className="text-ink-mute text-xs font-semibold uppercase tracking-wide">
              Latest update
            </h3>
            {latest ? (
              <dl className="mt-2 grid min-w-0 gap-1 text-sm">
                <dt className="sr-only">Role</dt>
                <dd className="text-ink [overflow-wrap:anywhere] font-medium">
                  {latest.title}
                </dd>
                <dt className="sr-only">Status</dt>
                <dd className="text-ink-soft break-words">
                  Status: {latest.status}
                </dd>
                <dt className="sr-only">Updated</dt>
                <dd className="text-ink-mute">
                  Updated{" "}
                  <time dateTime={latest.updatedAt}>
                    {formatUpdatedAt(latest.updatedAt)}
                  </time>
                </dd>
              </dl>
            ) : (
              <p className="text-ink-soft mt-2 text-sm">
                No recent updates recorded yet.
              </p>
            )}
          </div>
          {children && <div className="mt-5 flex flex-wrap gap-3">{children}</div>}
        </>
      )}
    </section>
  );
}