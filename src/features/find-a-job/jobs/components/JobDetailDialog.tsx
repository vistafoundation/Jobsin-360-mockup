"use client";

import { cityLabel, industryLabel, professionLabel } from "../data/taxonomy";
import { isLive } from "../services/discoveryService";
import type { Vacancy } from "../types";
import {
  employmentLabel,
  formatDate,
  formatExperience,
  formatPay,
  initials,
  timeAgo,
  timeLeft,
  workModeLabel,
} from "../utils/jobFormat";
import { ApplyPanel } from "./ApplyPanel";
import { Dialog } from "./Dialog";
import { Chip, EmptyState, VerificationBadge } from "./parts";

type ApplyProps = Omit<React.ComponentProps<typeof ApplyPanel>, "vacancy">;

interface JobDetailDialogProps {
  vacancy: Vacancy | undefined;
  saved: boolean;
  hiddenNow: boolean;
  apply: ApplyProps;
  onClose: () => void;
  onToggleSave: (v: Vacancy) => void;
  onHide: (v: Vacancy) => void;
  onNotInterested: (v: Vacancy) => void;
  onReport: (v: Vacancy) => void;
  onOpenChat?: () => void;
}

export function JobDetailDialog({
  vacancy: v,
  saved,
  hiddenNow,
  apply,
  onClose,
  onToggleSave,
  onHide,
  onNotInterested,
  onReport,
  onOpenChat,
}: JobDetailDialogProps) {
  const now = apply.now;

  // Closed, expired, paused or restricted vacancies are denied as not found.
  if (!v || (!isLive(v, now) && !apply.application)) {
    return (
      <Dialog title="Job unavailable" onClose={onClose}>
        <EmptyState icon="🚫" title="This job is no longer available" text="It may have been filled, closed or removed by the hirer." />
      </Dialog>
    );
  }

  const action =
    "inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] border border-[#cbdad7] bg-white px-3 py-1.5 text-xs font-bold text-[#183638] hover:border-[#176b5b]";

  return (
    <Dialog title={v.title} onClose={onClose} variant="sheet">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#e8f1ef] text-lg font-bold text-[#176b5b]">
            {initials(v.hirerName)}
          </div>
          <div className="min-w-0">
            <h3 className="text-xl font-bold leading-tight text-[#1e3a5f]">{v.title}</h3>
            <div className="mt-0.5 text-sm text-[#3d5856]">{v.hirerName}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <VerificationBadge mode={v.representationMode} />
              <Chip>{industryLabel(v.industryCode)}</Chip>
              <Chip>{professionLabel(v.professionCode)}</Chip>
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-2 rounded-2xl border border-[#e5eeeb] bg-[#fbfdfc] p-3 text-sm sm:grid-cols-2">
          <Fact label="Location" value={`${v.locality ? `${v.locality}, ` : ""}${cityLabel(v.cityCode)}`} />
          <Fact label="Work mode" value={workModeLabel(v)} />
          <Fact label="Job type" value={employmentLabel(v)} />
          <Fact label="Experience" value={formatExperience(v)} />
          <Fact label="Salary" value={formatPay(v)} />
          <Fact label="Openings" value={String(v.openings)} />
          <Fact label="Posted" value={`${formatDate(v.publishedAt)} (${timeAgo(v.publishedAt, now)})`} />
          <Fact label="Apply by" value={isLive(v, now) ? `${formatDate(v.expiresAt)} · ${timeLeft(v.expiresAt, now)}` : "Closed"} />
        </dl>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={action} aria-pressed={saved} onClick={() => onToggleSave(v)}>
            {saved ? "♥ Saved" : "♡ Save"}
          </button>
          {!hiddenNow && (
            <>
              <button type="button" className={action} onClick={() => onHide(v)}>
                🙈 Hide
              </button>
              <button type="button" className={action} onClick={() => onNotInterested(v)}>
                👎 Not interested
              </button>
            </>
          )}
          <button type="button" className={`${action} text-[#b42332]`} onClick={() => onReport(v)}>
            ⚑ Report
          </button>
          {onOpenChat && (
            <button type="button" className={`${action} border-[#176b5b] text-[#176b5b]`} onClick={onOpenChat}>
              💬 Open chat
            </button>
          )}
        </div>

        <section aria-label="Apply">
          <ApplyPanel {...apply} vacancy={v} />
        </section>

        <Section title="About the role">
          <p className="text-sm leading-relaxed text-[#3d5856]">{v.description}</p>
        </Section>
        <Section title="Responsibilities">
          <List items={v.responsibilities} />
        </Section>
        <Section title="Requirements">
          <List items={v.requirements} />
        </Section>
        <Section title="Skills">
          <div className="flex flex-wrap gap-1.5">
            {v.skills.map((s) => (
              <Chip key={s.label} tone={s.mandatory ? "teal" : "neutral"}>
                {s.label}
                {s.mandatory ? " · required" : ""}
              </Chip>
            ))}
          </div>
        </Section>
        <Section title="About the hirer">
          <p className="text-sm text-[#3d5856]">
            {v.representationMode === "OFFICIAL" &&
              `${v.hirerName} is a verified organisation on JOBSIN-360.`}
            {v.representationMode === "COMPANY_SELF_SERVICE" &&
              `Posted by a recruiter hiring for ${v.hirerName}, verified through a work email. The organisation itself is not yet officially verified.`}
            {v.representationMode === "PERSONAL" &&
              `${v.hirerName} is hiring personally (not on behalf of a company).`}
          </p>
          <p className="mt-2 text-xs text-[#657d7b]">
            Never pay to apply. JOBSIN-360 jobs are free for candidates — report any request for money.
          </p>
        </Section>
      </div>
    </Dialog>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 sm:block">
      <dt className="text-xs font-semibold text-[#657d7b]">{label}</dt>
      <dd className="text-right font-semibold text-[#183638] sm:text-left">{value}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h4 className="mb-1.5 text-sm font-bold text-[#1e3a5f]">{title}</h4>
      {children}
    </section>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-[#3d5856]">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}
