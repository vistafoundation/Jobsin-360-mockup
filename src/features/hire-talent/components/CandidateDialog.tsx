"use client";

import { useState } from "react";
import { cityLabel, professionLabel } from "@/features/find-a-job/jobs/data/taxonomy";
import { TALENT_BY_ID } from "../data/mockCandidates";
import { dualVerificationNotice } from "../services/contextService";
import { creditLabel, quoteFixed, REWATCH_WINDOW_DAYS, TEST_TARIFF, viewPrice } from "../services/creditService";
import { errorCode, errorMessage } from "../services/errors";
import { payerAccount } from "../services/htStore";
import {
  assertContactable,
  createShortlist,
  directContactKey,
  engagedIds,
  getCandidateForScope,
  activeTalentInterest,
  purchaseDirectContact,
  revealContact,
  SAVED_SHORTLIST_ID,
  sendTalentInterest,
  shortlistsOf,
  toggleShortlistMember,
} from "../services/talentService";
import type { CreditQuote, HireErrorCode } from "../types";
import type { Hub } from "./hubContext";
import {
  Avatar,
  btnSecondary,
  btnSmall,
  btnSmallPrimary,
  Chip,
  Dialog,
  ErrorBanner,
  InfoNote,
  inputClass,
  SimulatedTag,
  Spinner,
} from "./ui";

import { CandidatePresentation } from "./CandidatePresentation";

type Pending = { kind: "contact" | "interest"; quote: CreditQuote } | null;

function QuoteBox({
  hub,
  quote,
  title,
  busy,
  onConfirm,
  onCancel,
}: {
  hub: Hub;
  quote: CreditQuote;
  title: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const balance = payerAccount(hub.api.state, hub.scope.payerId).balance;
  const enough = balance >= quote.units;
  return (
    <div className="rounded-2xl border border-[#bcd3f5] bg-[#eef4ff] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-[#1e3a5f]">{title}</p>
        <SimulatedTag label="Test-only mock tariff" />
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-[#3d5856]">
        <dt>Cost</dt>
        <dd className="font-bold text-[#183638]">{quote.units === 0 ? "Free" : `${quote.units} mock credit${quote.units === 1 ? "" : "s"}`}</dd>
        <dt>Paid by</dt>
        <dd>{hub.scope.payerLabel}</dd>
        <dt>Balance</dt>
        <dd>
          {balance} → {Math.max(0, balance - quote.units)}
        </dd>
        <dt>Price revision</dt>
        <dd>#{quote.priceRevision}</dd>
      </dl>
      {quote.explanation && <p className="mt-2 text-xs text-[#2456a6]">{quote.explanation}</p>}
      {!enough && <p className="mt-2 text-xs font-semibold text-[#b42332]">Not enough credits. Nothing will be charged.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnSmallPrimary} onClick={onConfirm} disabled={busy || !enough}>
          {busy ? <Spinner label="Processing…" /> : "Confirm"}
        </button>
        <button type="button" className={btnSmall} onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        {!enough && (
          <button type="button" className={btnSmall} onClick={() => hub.goTab("credits")}>
            Go to Credits
          </button>
        )}
      </div>
    </div>
  );
}

export function CandidateDialog({
  hub,
  candidateId,
  sequence,
  via,
  onNavigate,
  onClose,
}: {
  hub: Hub;
  candidateId: string;
  sequence: string[];
  /** How the profile was opened: a paid open (Recently viewed / Saved talent) or free as one of your applicants. */
  via: "paid" | "applicant" | "watched";
  onNavigate: (id: string) => void;
  onClose: () => void;
}) {
  const { api, accountKey, scope, data } = hub;
  const { state, commit } = api;
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; code: HireErrorCode | null } | null>(null);
  const [interestOpen, setInterestOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [bucketName, setBucketName] = useState("");

  let candidate;
  let denied = "";
  try {
    candidate = getCandidateForScope(accountKey, state, scope, candidateId);
  } catch (err) {
    denied = errorMessage(err);
  }
  const base = TALENT_BY_ID.get(candidateId);
  const idx = sequence.indexOf(candidateId);
  const nextId = idx >= 0 && idx < sequence.length - 1 ? sequence[idx + 1] : null;
  const prevId = idx > 0 ? sequence[idx - 1] : null;

  const fail = (err: unknown) => setError({ message: errorMessage(err), code: errorCode(err) });

  if (!candidate || !base) {
    return (
      <Dialog title="Candidate" onClose={onClose}>
        <ErrorBanner message={denied || "This profile is no longer available."} />
        <p className="mt-3 text-xs text-[#657d7b]">Saved references remain in your lists, but the profile is hidden while privacy settings don’t allow access.</p>
      </Dialog>
    );
  }
  const c = candidate;
  const contact = revealContact(accountKey, state, scope, c);
  const lists = shortlistsOf(data, "");
  const interest = activeTalentInterest(data, c.id);
  const dualNotice = dualVerificationNotice(accountKey, state);
  const conversation = Object.values(data.conversations).find((cv) => cv.candidateId === c.id);
  const engaged = engagedIds(data).has(c.id);

  function run(fn: () => void) {
    setBusy(true);
    setError(null);
    window.setTimeout(() => {
      try {
        fn();
      } catch (err) {
        fail(err);
      }
      setBusy(false);
    }, 400);
  }

  function confirmPending() {
    if (!pending) return;
    const quote = pending.quote;
    run(() => {
      const out: { state?: string; replayed?: boolean } = {};
      if (pending.kind === "contact") {
        commit((s) => {
          const r = purchaseDirectContact(accountKey, s, scope, c.id, quote.priceRevision);
          out.state = r.operation.state;
          out.replayed = r.replayed;
          return r.state;
        });
        if (out.state === "COMPLETED") hub.notify(out.replayed ? "You already have direct contact access — no new charge." : "Direct contact unlocked.");
        else setError({ message: "The charge could not be completed and was reversed. Nothing was charged.", code: null });
      } else {
        commit((s) => {
          const r = sendTalentInterest(accountKey, s, scope, { candidateId: c.id, message, priceRevision: quote.priceRevision });
          out.state = r.result.operation.state;
          return r.state;
        });
        if (out.state === "COMPLETED") {
          hub.notify("Interest sent with your message. It expires in 7 days if not answered.");
          setInterestOpen(false);
          setMessage("");
        } else setError({ message: "The charge could not be completed and was reversed. Your interest was not sent.", code: null });
      }
      setPending(null);
    });
  }

  function startContact() {
    setError(null);
    try {
      assertContactable(state, c);
      if (!state.demo.testPricingEnabled) {
        setError({ message: "Direct contact is a paid action and the price policy is awaiting approval. Turn on the test-only mock tariff in Credits to try it.", code: "PRODUCT_DISABLED" });
        return;
      }
      setPending({ kind: "contact", quote: quoteFixed(state, "DIRECT_CONTACT", directContactKey(c.id)) });
    } catch (err) {
      fail(err);
    }
  }

  function startInterest() {
    hub.requireReady("engage", () => {
      setError(null);
      setInterestOpen(true);
    });
  }

  function quoteInterest() {
    setError(null);
    if (!message.trim()) return setError({ message: "Write a short message to the candidate.", code: null });
    try {
      if (!state.demo.testPricingEnabled) {
        setError({ message: "Sending interest is a paid action and the price policy is awaiting approval. Turn on the test-only mock tariff in Credits to try it.", code: "PRODUCT_DISABLED" });
        return;
      }
      if (interest?.state === "PENDING") {
        setError({ message: "You already sent interest to this candidate. Wait for their reply.", code: "INVITATION_DUPLICATE" });
        return;
      }
      setPending({ kind: "interest", quote: quoteFixed(state, "INVITATION_SEND", `interest:${c.id}`) });
    } catch (err) {
      fail(err);
    }
  }

  const r = c.resume;

  return (
    <Dialog
      title={c.details.fullName}
      variant="sheet"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-2">
          <button type="button" className={btnSmall} disabled={!prevId} onClick={() => prevId && onNavigate(prevId)}>
            ← Previous{via === "paid" && prevId ? ` · ${creditLabel(viewPrice(state, scope.payerId, prevId).units)}` : ""}
          </button>
          <button type="button" className={btnSmall} disabled={!nextId} onClick={() => nextId && onNavigate(nextId)}>
            Next profile{via === "paid" && nextId ? ` · ${creditLabel(viewPrice(state, scope.payerId, nextId).units)}` : ""} →
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <Avatar name={c.details.fullName} size={56} />
          <div className="min-w-0">
            <p className="text-base font-bold text-[#183638]">{professionLabel(c.professionCode)}</p>
            <p className="text-sm text-[#3d5856]">
              📍 {cityLabel(c.cityCode)} · {c.years === 0 ? "Fresher" : `${c.years} years experience`}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {c.details.skills.slice(0, 3).map((s) => (
                <Chip key={s}>{s}</Chip>
              ))}
              {c.hasVideo && <Chip tone="blue">🎥 Video available</Chip>}
              {engaged && <Chip tone="teal">Engaged with you</Chip>}
            </div>
          </div>
        </div>

        <InfoNote tone={via === "paid" ? "neutral" : "teal"}>
          {via === "applicant"
            ? "This candidate applied to your job, so their full profile is open at no cost. Contact details stay protected."
            : via === "watched"
            ? "Included with the video you watched — no extra charge. Contact details stay protected."
            : `Full profile opened. Seeing this candidate again costs 1 credit for ${REWATCH_WINDOW_DAYS} days after a full-price view, then 2. Contact details stay protected.`}
        </InfoNote>

        {error && (
          <div className="space-y-2">
            <ErrorBanner message={error.message} onDismiss={() => setError(null)} />
            {(error.code === "PRODUCT_DISABLED" || error.code === "INSUFFICIENT_CREDITS") && (
              <button type="button" className={btnSmall} onClick={() => hub.goTab("credits")}>
                Open Credits
              </button>
            )}
            {error.code === "DUAL_VERIFICATION_REQUIRED" && (
              <button type="button" className={btnSmall} onClick={() => hub.openVerify()}>
                View verification status
              </button>
            )}
          </div>
        )}

        {dualNotice && (
          <InfoNote tone="amber">
            ⚠ {dualNotice}
            <button type="button" className="ml-1 cursor-pointer font-semibold underline" onClick={() => hub.openVerify()}>
              Verify now
            </button>
          </InfoNote>
        )}

        {/* Full profile — opens automatically (no separate review charge) */}
        <section className="rounded-2xl border border-[#dce6e3] p-4">
          <h3 className="text-sm font-bold text-[#1e3a5f]">Full profile</h3>

            <div className="mt-3 space-y-3 text-sm text-[#3d5856]">
              {r.summary && <p>{r.summary}</p>}
              <div>
                <p className="text-xs font-bold text-[#183638]">Skills</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {r.skills.map((s) => (
                    <Chip key={s}>{s}</Chip>
                  ))}
                </div>
              </div>
              {r.experience.map((e) => (
                <div key={e.id}>
                  <p className="text-xs font-bold text-[#183638]">
                    {e.title} · {e.organization}
                  </p>
                  <p className="text-[11px] text-[#657d7b]">{e.period}</p>
                  <ul className="ml-4 list-disc text-xs">
                    {e.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                <dt className="font-semibold">Education</dt>
                <dd>{r.education || c.details.qualification}</dd>
                <dt className="font-semibold">Looking for</dt>
                <dd>{c.preferences.desiredRole || "—"}</dd>
                <dt className="font-semibold">Job type / mode</dt>
                <dd>
                  {c.preferences.jobType || "—"} · {c.preferences.workMode || "—"}
                </dd>
                <dt className="font-semibold">Availability</dt>
                <dd>{c.preferences.availability || "—"}</dd>
                <dt className="font-semibold">Languages</dt>
                <dd>{c.languages.join(", ")}</dd>
              </dl>
              <p className="text-[11px] text-[#8ca09d]">Contact details are shared only through Direct contact.</p>
            </div>
        </section>

        <CandidatePresentation candidate={c} />

        {/* Direct contact */}
        <section className="rounded-2xl border border-[#dce6e3] p-4">
          <h3 className="text-sm font-bold text-[#1e3a5f]">Direct contact</h3>
          {contact && "blocked" in contact ? (
            <p className="mt-2 text-xs font-semibold text-[#b42332]">{contact.blocked}</p>
          ) : contact ? (
            <dl className="mt-2 grid grid-cols-[80px_1fr] gap-1 text-sm">
              <dt className="text-[#657d7b]">Email</dt>
              <dd className="font-semibold text-[#183638]">{contact.email}</dd>
              <dt className="text-[#657d7b]">Mobile</dt>
              <dd className="font-semibold text-[#183638]">{contact.phone}</dd>
            </dl>
          ) : pending?.kind === "contact" ? (
            <div className="mt-2">
              <QuoteBox hub={hub} quote={pending.quote} title="Unlock direct contact" busy={busy} onConfirm={confirmPending} onCancel={() => setPending(null)} />
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className={btnSecondary} onClick={startContact}>
                Direct contact · {TEST_TARIFF.directContact} credits
              </button>
              <span className="text-[11px] text-[#657d7b]">Needs the candidate’s consent. Paid once per candidate.</span>
            </div>
          )}
        </section>

        {/* Send interest */}
        <section className="rounded-2xl border border-[#dce6e3] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1e3a5f]">Send interest</h3>
            {conversation && (
              <button type="button" className={btnSmall} onClick={() => hub.openChat(conversation.key)}>
                💬 Open chat
              </button>
            )}
          </div>
          {interest ? (
            <div className="mt-2 space-y-2 text-xs text-[#3d5856]">
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone={interest.state === "ACCEPTED" ? "teal" : "blue"}>{interest.state === "ACCEPTED" ? "Interest accepted" : "Interest sent · awaiting reply"}</Chip>
                <span className="text-[11px] text-[#657d7b]">Track it in Applicants → Interests.</span>
              </div>
              {interest.message && <p className="rounded-lg bg-[#f6f9f8] px-3 py-2">“{interest.message}”</p>}
            </div>
          ) : pending?.kind === "interest" ? (
            <div className="mt-2">
              <QuoteBox hub={hub} quote={pending.quote} title="Send interest" busy={busy} onConfirm={confirmPending} onCancel={() => setPending(null)} />
            </div>
          ) : !interestOpen ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className={btnSecondary} onClick={startInterest}>
                ⭐ Send interest · {TEST_TARIFF.invitationSend} credits
              </button>
              <span className="text-[11px] text-[#657d7b]">Tell the candidate you are interested, with a personal message.</span>
            </div>
          ) : (
            <div className="mt-2 space-y-2">
              <label className="block text-xs font-semibold text-[#183638]" htmlFor={`interest-${c.id}`}>
                Your message to {c.details.fullName.split(" ")[0]}
              </label>
              <textarea
                id={`interest-${c.id}`}
                rows={3}
                maxLength={500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g. Hi, I liked your video resume. We have a Mathematics teacher opening — would you like to talk this week?"
                className={inputClass()}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#8ca09d]">{message.trim().length}/500</span>
                <div className="flex gap-2">
                  <button type="button" className={btnSmall} onClick={() => setInterestOpen(false)}>
                    Cancel
                  </button>
                  <button type="button" className={btnSmallPrimary} onClick={quoteInterest} disabled={!message.trim()}>
                    Continue
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Shortlists */}
        <section className="rounded-2xl border border-[#dce6e3] p-4">
          <h3 className="text-sm font-bold text-[#1e3a5f]">Shortlists · free</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {lists.map((l) => {
              const on = l.members.some((m) => m.candidateId === c.id);
              return (
                <label key={l.id} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#dce6e3] px-3 py-1 text-xs">
                  <input
                    type="checkbox"
                    className="accent-[#176b5b]"
                    checked={on}
                    onChange={() => {
                      commit((s) => toggleShortlistMember(s, scope, l.id, c.id, !on));
                      hub.notify(on ? `Removed from ${l.name}.` : `Added to ${l.name}.`);
                    }}
                  />
                  {l.id === SAVED_SHORTLIST_ID ? "♥ " : ""}
                  {l.name}
                </label>
              );
            })}
          </div>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                commit((s) => {
                  const [id, next] = createShortlist(s, scope, bucketName);
                  return toggleShortlistMember(next, scope, id, c.id, true);
                });
                hub.notify(`Bucket “${bucketName.trim()}” created.`);
                setBucketName("");
              } catch (err) {
                fail(err);
              }
            }}
          >
            <input value={bucketName} maxLength={40} onChange={(e) => setBucketName(e.target.value)} placeholder="New bucket name" aria-label="New bucket name" className={inputClass()} />
            <button type="submit" className={btnSmall} disabled={!bucketName.trim()}>
              + Create &amp; add
            </button>
          </form>
        </section>
      </div>
    </Dialog>
  );
}
