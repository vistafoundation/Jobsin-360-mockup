"use client";

import { btnPrimary, btnSecondary } from "../../components/ui";
import { isHiddenNow, isLive } from "../services/discoveryService";
import type { Application, CareerState, Vacancy } from "../types";
import { formatDate, timeAgo } from "../utils/jobFormat";
import { JobCard, type JobCardActions } from "./JobCard";
import { EmptyState } from "./parts";

interface ListProps extends JobCardActions {
  state: CareerState;
  byId: Map<string, Vacancy>;
  appByVacancy: Map<string, Application>;
  now: number;
  onBrowse: () => void;
}

export function SavedTab(props: ListProps & { onRemoveUnavailable: (ids: string[]) => void }) {
  const { state, byId, now } = props;
  const savedIds = Object.entries(state.feedback)
    .filter(([, f]) => f.saved)
    .sort((a, b) => new Date(b[1].savedAt ?? 0).getTime() - new Date(a[1].savedAt ?? 0).getTime())
    .map(([id]) => id);
  const live = savedIds.map((id) => byId.get(id)).filter((v): v is Vacancy => Boolean(v && isLive(v, now)));
  const unavailable = savedIds.filter((id) => !live.some((v) => v.id === id));

  return (
    <div className="space-y-3">
      {unavailable.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f0dca8] bg-[#fdf7e6] px-4 py-2.5 text-sm text-[#7a5b12]">
          <span>
            {unavailable.length} saved job{unavailable.length === 1 ? " is" : "s are"} no longer available.
          </span>
          <button type="button" className="cursor-pointer font-bold underline" onClick={() => props.onRemoveUnavailable(unavailable)}>
            Remove from saved
          </button>
        </div>
      )}
      {live.length === 0 ? (
        <EmptyState
          icon="♡"
          title="No saved jobs"
          text="Tap the heart on any job to save it for later. Saving doesn't need a complete profile."
          action={<button type="button" className={btnPrimary} onClick={props.onBrowse}>Browse jobs</button>}
        />
      ) : (
        <Grid>
          {live.map((v) => (
            <JobCard
              key={v.id}
              {...props}
              vacancy={v}
              saved
              application={props.appByVacancy.get(v.id)}
              meta={<span>Saved {timeAgo(state.feedback[v.id].savedAt ?? v.publishedAt, now)}</span>}
            />
          ))}
        </Grid>
      )}
    </div>
  );
}

export function RecentTab(props: ListProps & { onClear: () => void }) {
  const { state, byId, now } = props;
  const items = Object.entries(state.views)
    .sort((a, b) => new Date(b[1].lastViewedAt).getTime() - new Date(a[1].lastViewedAt).getTime())
    .map(([id, view]) => ({ v: byId.get(id), view }))
    .filter((x): x is { v: Vacancy; view: (typeof x)["view"] } => Boolean(x.v && isLive(x.v, now)))
    .slice(0, 50);

  if (items.length === 0) {
    return (
      <EmptyState
        icon="🕘"
        title="Nothing viewed yet"
        text="Jobs you open appear here so you can find them again. Only you can see this list."
        action={<button type="button" className={btnPrimary} onClick={props.onBrowse}>Browse jobs</button>}
      />
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#657d7b]">
        <span>Private to you. Closed or expired jobs are removed automatically.</span>
        <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={props.onClear}>
          Clear history
        </button>
      </div>
      <Grid>
        {items.map(({ v, view }) => (
          <JobCard
            key={v.id}
            {...props}
            vacancy={v}
            saved={Boolean(state.feedback[v.id]?.saved)}
            application={props.appByVacancy.get(v.id)}
            meta={
              <span>
                Viewed {timeAgo(view.lastViewedAt, now)}
                {view.openCount > 1 ? ` · ${view.openCount} times` : ""}
              </span>
            }
          />
        ))}
      </Grid>
    </div>
  );
}

export function HiddenTab({
  state,
  byId,
  now,
  onUnhide,
  onUndoNotInterested,
  onOpen,
}: {
  state: CareerState;
  byId: Map<string, Vacancy>;
  now: number;
  onUnhide: (id: string) => void;
  onUndoNotInterested: (id: string) => void;
  onOpen: (v: Vacancy) => void;
}) {
  const hidden = Object.entries(state.feedback)
    .map(([id, f]) => ({ v: byId.get(id), f }))
    .filter((x): x is { v: Vacancy; f: (typeof x)["f"] } => Boolean(x.v && isLive(x.v, now) && isHiddenNow(x.v, x.f)));
  const reports = Object.values(state.reports).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const statusText = { RECEIVED: "Received", UNDER_REVIEW: "Under review", RESOLVED: "Resolved" };

  return (
    <div className="space-y-6">
      <section aria-labelledby="fj-hidden">
        <h2 id="fj-hidden" className="mb-1 text-lg font-bold text-[#1e3a5f]">
          Hidden jobs
        </h2>
        <p className="mb-3 text-xs text-[#657d7b]">
          Hidden and “Not interested” jobs stay out of your feed. If the hirer makes a significant change, the job can appear again.
        </p>
        {hidden.length === 0 ? (
          <EmptyState icon="🙈" title="No hidden jobs" text="Use the ⋯ menu on a job card to hide it or mark it as not interested." />
        ) : (
          <ul className="divide-y divide-[#eef3f2] overflow-hidden rounded-2xl border border-[#dce6e3] bg-white">
            {hidden.map(({ v, f }) => {
              const ni = Boolean(f.notInterestedAt) && f.notInterestedMaterialRevision === v.materialRevision;
              const hd = f.hidden && f.hiddenMaterialRevision === v.materialRevision;
              return (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <button type="button" onClick={() => onOpen(v)} className="cursor-pointer text-left text-sm font-bold text-[#183638] hover:underline">
                      {v.title}
                    </button>
                    <div className="text-xs text-[#657d7b]">
                      {v.hirerName} · {ni ? `Not interested${f.notInterestedReason ? ` (${f.notInterestedReason})` : ""}` : "Hidden"}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {ni && (
                      <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => onUndoNotInterested(v.id)}>
                        Undo not interested
                      </button>
                    )}
                    {hd && (
                      <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => onUnhide(v.id)}>
                        Unhide
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="fj-reports">
        <h2 id="fj-reports" className="mb-1 text-lg font-bold text-[#1e3a5f]">
          My reports
        </h2>
        <p className="mb-3 text-xs text-[#657d7b]">Trust &amp; Safety reviews every report. Outcomes for the hirer are kept private.</p>
        {reports.length === 0 ? (
          <EmptyState icon="⚑" title="No reports" text="If a job looks like a scam or asks you to pay, report it from the job's ⋯ menu." />
        ) : (
          <ul className="divide-y divide-[#eef3f2] overflow-hidden rounded-2xl border border-[#dce6e3] bg-white">
            {reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#183638]">{r.vacancyTitle}</div>
                  <div className="text-xs text-[#657d7b]">
                    {r.reason} · reported {formatDate(r.createdAt)} · ref #{r.id}
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    r.status === "RESOLVED" ? "bg-[#e8f5ef] text-[#176b5b]" : r.status === "UNDER_REVIEW" ? "bg-[#eef4ff] text-[#2456a6]" : "bg-[#f2f4f4] text-[#5b6b69]"
                  }`}
                >
                  {statusText[r.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">{children}</div>;
}
