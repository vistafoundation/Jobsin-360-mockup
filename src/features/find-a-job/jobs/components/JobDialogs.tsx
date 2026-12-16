"use client";

import { useState } from "react";
import { ResumeDocument } from "../../components/ResumeDocument";
import { btnPrimary, btnSecondary, inputClass } from "../../components/ui";
import { NOT_INTERESTED_REASONS, REPORT_REASONS } from "../data/taxonomy";
import type { Application, Conversation, Vacancy } from "../types";
import { formatDateTime } from "../utils/jobFormat";
import { Dialog } from "./Dialog";
import { ErrorBanner, SimulatedTag } from "./parts";

export function NotInterestedDialog({
  vacancy,
  onConfirm,
  onClose,
}: {
  vacancy: Vacancy;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <Dialog
      title="Not interested"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={btnPrimary} onClick={() => onConfirm(reason)}>
            Remove from my feed
          </button>
        </div>
      }
    >
      <p className="text-sm text-[#3d5856]">
        We&apos;ll stop showing <strong>{vacancy.title}</strong> in your feed. If the hirer makes a significant change to the job,
        it may appear again. You can undo this from <em>Hidden &amp; reports</em>.
      </p>
      <fieldset className="mt-4">
        <legend className="mb-2 text-xs font-bold text-[#183638]">Tell us why (optional, private)</legend>
        <div className="space-y-1.5">
          {NOT_INTERESTED_REASONS.map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2 text-sm text-[#3d5856]">
              <input type="radio" name="fjNotInterested" className="accent-[#176b5b]" checked={reason === r} onChange={() => setReason(r)} />
              {r}
            </label>
          ))}
        </div>
      </fieldset>
    </Dialog>
  );
}

export function ReportJobDialog({
  vacancy,
  onSubmit,
  onClose,
}: {
  vacancy: Vacancy;
  onSubmit: (reason: string, details: string, evidence: string[]) => string | null;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [evidence, setEvidence] = useState<string[]>(["title", "description"]);
  const [error, setError] = useState("");
  const [tried, setTried] = useState(false);
  const evidenceOptions = [
    ["title", "Job title"],
    ["description", "Job description"],
    ["salary", "Salary information"],
    ["hirer", "Hirer name and verification label"],
  ];
  const needsDetails = reason === "Other" && details.trim().length < 10;

  function submit() {
    setTried(true);
    if (!reason || needsDetails) return;
    const err = onSubmit(reason, details, evidence);
    if (err) setError(err);
  }

  return (
    <Dialog
      title="Report this job"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SimulatedTag label="Trust & Safety simulated" />
          <div className="flex gap-2">
            <button type="button" className={btnSecondary} onClick={onClose}>
              Cancel
            </button>
            <button type="button" className={`${btnPrimary} bg-[#b42332] hover:bg-[#8f1b28]`} onClick={submit}>
              Submit report
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-[#3d5856]">
          Reporting <strong>{vacancy.title}</strong> · {vacancy.hirerName}. Our Trust &amp; Safety team reviews every report. The hirer
          is not told who reported the job.
        </p>
        <ErrorBanner message={error} />
        <fieldset>
          <legend className="mb-2 text-xs font-bold text-[#183638]">
            Reason <span className="text-[#c63636]">*</span>
          </legend>
          <div className="space-y-1.5">
            {REPORT_REASONS.map((r) => (
              <label key={r} className="flex cursor-pointer items-center gap-2 text-sm text-[#3d5856]">
                <input type="radio" name="fjReportReason" className="accent-[#b42332]" checked={reason === r} onChange={() => setReason(r)} />
                {r}
              </label>
            ))}
          </div>
          {tried && !reason && (
            <p role="alert" className="mt-1 text-[11px] font-semibold text-[#c63636]">
              Choose a reason.
            </p>
          )}
        </fieldset>
        <div>
          <label htmlFor="fjReportDetails" className="mb-1 block text-xs font-bold text-[#183638]">
            Details {reason === "Other" ? <span className="text-[#c63636]">*</span> : "(optional)"}
          </label>
          <textarea
            id="fjReportDetails"
            rows={3}
            maxLength={1000}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className={inputClass(tried && needsDetails)}
            placeholder="What looks wrong? Do not include passwords or bank details."
          />
          {tried && needsDetails && (
            <p role="alert" className="mt-1 text-[11px] font-semibold text-[#c63636]">
              Please describe the problem in at least 10 characters.
            </p>
          )}
        </div>
        <fieldset>
          <legend className="mb-2 text-xs font-bold text-[#183638]">Attach these parts of the listing as evidence</legend>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {evidenceOptions.map(([id, label]) => (
              <label key={id} className="flex cursor-pointer items-center gap-2 text-sm text-[#3d5856]">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#176b5b]"
                  checked={evidence.includes(id)}
                  onChange={(e) => setEvidence((ev) => (e.target.checked ? [...ev, id] : ev.filter((x) => x !== id)))}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </Dialog>
  );
}

export function WithdrawDialog({
  application,
  onConfirm,
  onClose,
}: {
  application: Application;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      title="Withdraw application?"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Keep application
          </button>
          <button type="button" className={`${btnPrimary} bg-[#b42332] hover:bg-[#8f1b28]`} onClick={onConfirm}>
            Withdraw
          </button>
        </div>
      }
    >
      <p className="text-sm text-[#3d5856]">
        <strong>{application.vacancySummary.title}</strong> · {application.vacancySummary.hirerName}
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#3d5856]">
        <li>The hirer will see that you withdrew. Any open chat for this application becomes read-only.</li>
        <li>You can apply again later while the job is open. A fresh copy of your details will be sent.</li>
        <li>Your earlier submissions stay in your history.</li>
      </ul>
    </Dialog>
  );
}

export function DeclineInvitationDialog({
  title,
  onConfirm,
  onClose,
}: {
  title: string;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <Dialog
      title="Decline invitation"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={btnPrimary} onClick={() => onConfirm(reason)}>
            Decline
          </button>
        </div>
      }
    >
      <p className="text-sm text-[#3d5856]">
        Decline the invitation for <strong>{title}</strong>? The hirer only sees that you declined.
      </p>
      <label htmlFor="fjDeclineReason" className="mb-1 mt-4 block text-xs font-bold text-[#183638]">
        Note to yourself (optional, private — never shown to the hirer)
      </label>
      <textarea
        id="fjDeclineReason"
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className={inputClass()}
      />
    </Dialog>
  );
}

/** What was actually sent — the immutable application snapshot. */
export function SnapshotDialog({ application, onClose }: { application: Application; onClose: () => void }) {
  const [rev, setRev] = useState(application.submissionCount);
  const sub = application.submissions.find((s) => s.revision === rev) ?? application.submissions.at(-1)!;
  return (
    <Dialog title="What you shared" onClose={onClose} wide>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-[#3d5856]">
            Sent to <strong>{sub.recipient.name}</strong> on {formatDateTime(sub.submittedAt)}. This copy doesn&apos;t change when you
            edit your profile.
          </p>
          {application.submissions.length > 1 && (
            <label className="flex items-center gap-2 text-xs font-semibold text-[#3d5856]">
              Submission
              <select
                value={rev}
                onChange={(e) => setRev(Number(e.target.value))}
                className="cursor-pointer rounded-[9px] border border-[#cbdad7] bg-white px-2 py-1 text-sm"
              >
                {application.submissions.map((s) => (
                  <option key={s.revision} value={s.revision}>
                    #{s.revision} · {formatDateTime(s.submittedAt)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <ul className="divide-y divide-[#eef3f2] rounded-xl border border-[#e5eeeb]">
          {sub.fields.map((f) => (
            <li key={f.id} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
              <span className="font-semibold text-[#3d5856]">
                {f.locked ? "🔒 " : "✓ "}
                {f.label}
              </span>
              <span className="min-w-0 break-words text-right text-[#183638]">{f.value}</span>
            </li>
          ))}
        </ul>
        <div className="rounded-xl bg-[#f6f9f8] p-3 text-[11px] text-[#657d7b]">
          <div>Consent: “{sub.consentEvidence.statement}” · policy v{sub.consentPolicyVersion}</div>
          <div className="break-all">Snapshot SHA-256: {sub.snapshotHash}</div>
        </div>
        {sub.resume && (
          <div className="rounded-xl border border-[#e5eeeb] p-3">
            <ResumeDocument resume={sub.resume} />
          </div>
        )}
      </div>
    </Dialog>
  );
}

export function ConversationDialog({
  conversation,
  onSend,
  onClose,
}: {
  conversation: Conversation;
  onSend: (text: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  return (
    <Dialog
      title={conversation.title}
      onClose={onClose}
      footer={
        conversation.readOnly ? (
          <p className="text-xs text-[#657d7b]">This conversation is read-only.</p>
        ) : (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              onSend(text);
              setText("");
            }}
          >
            <input
              aria-label="Message"
              value={text}
              maxLength={2000}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message"
              className={inputClass()}
            />
            <button type="submit" className={btnPrimary} disabled={!text.trim()}>
              Send
            </button>
          </form>
        )
      }
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[#657d7b]">{conversation.subtitle}</span>
        <SimulatedTag label="Chat preview · Messaging module" />
      </div>
      <ol className="space-y-2" aria-live="polite">
        {conversation.messages.map((m, i) => (
          <li
            key={i}
            className={
              m.from === "system"
                ? "text-center text-[11px] text-[#657d7b]"
                : `max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                    m.from === "me" ? "ml-auto bg-[#176b5b] text-white" : "bg-[#f2f7f6] text-[#183638]"
                  }`
            }
          >
            {m.text}
            {m.from !== "system" && (
              <span className={`mt-0.5 block text-[10px] ${m.from === "me" ? "text-white/70" : "text-[#8ca09d]"}`}>
                {formatDateTime(m.at)}
              </span>
            )}
          </li>
        ))}
      </ol>
    </Dialog>
  );
}
