"use client";

import { useEffect, useRef, useState } from "react";
import { cityLabel, professionLabel } from "@/features/find-a-job/jobs/data/taxonomy";
import type { TalentCandidate } from "../data/mockCandidates";
import { creditLabel, REWATCH_WINDOW_DAYS, TEST_TARIFF, viewPrice, type ViewPrice } from "../services/creditService";
import { errorMessage } from "../services/errors";
import { payerAccount, withScoped } from "../services/htStore";
import {
  activeTalentInterest,
  assertContactable,
  getCandidateForScope,
  purchaseDirectContact,
  revealContact,
  SAVED_SHORTLIST_ID,
  sendTalentInterest,
  startVideoResume,
  toggleShortlistMember,
} from "../services/talentService";
import type { Hub } from "./hubContext";
import { Dialog, initials } from "./ui";

// ───────────── shared bits ─────────────

const CONTACT_COST = TEST_TARIFF.directContact;
const INTEREST_COST = TEST_TARIFF.invitationSend;
const MESSAGE_MAX = 500;
const NAME_TOKEN = "{name}";
const SUGGESTED_MESSAGE =
  "Hi {name}, I watched your video resume and liked what I saw. We're hiring for a role that looks like a strong fit for your experience. Would you be open to a quick conversation this week?";

/** One gradient per candidate, stable across renders. */
const GRADIENTS = [
  "from-[#7c3aed] via-[#5b21b6] to-[#2e1065]",
  "from-[#0d9488] via-[#0f766e] to-[#134e4a]",
  "from-[#e11d48] via-[#be123c] to-[#4c0519]",
  "from-[#059669] via-[#047857] to-[#064e3b]",
  "from-[#db2777] via-[#9d174d] to-[#500724]",
  "from-[#2563eb] via-[#1d4ed8] to-[#172554]",
];
function gradientFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}

function firstName(c: TalentCandidate) {
  return c.details.fullName.split(" ")[0] || c.details.fullName;
}
function roleOf(c: TalentCandidate) {
  return c.preferences.desiredRole || c.details.designation || professionLabel(c.professionCode);
}
export function personalise(message: string, c: TalentCandidate) {
  return message.split(NAME_TOKEN).join(firstName(c));
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** Plain-language price for the next view of a candidate, e.g. "1 credit · rewatch rate till 17 Jan". */
export function priceLine(p: ViewPrice) {
  if (p.firstView) return `${creditLabel(p.units)} · first watch`;
  if (p.discounted && p.windowEndsAt) return `${creditLabel(p.units)} · rewatch rate till ${shortDate(p.windowEndsAt)}`;
  return `${creditLabel(p.units)} · ${REWATCH_WINDOW_DAYS}-day rate ended`;
}

/** Small gold coin used wherever a price is shown. */
export function Coin({ size = 10 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-full bg-linear-to-br from-[#fde68a] via-[#fbbf24] to-[#d97706] shadow-[inset_0_-1px_0_rgba(0,0,0,0.25)]"
      style={{ width: size, height: size }}
    />
  );
}

type ContactInfo = { email: string; phone: string };
function contactOf(hub: Hub, c: TalentCandidate): ContactInfo | null {
  const r = revealContact(hub.accountKey, hub.api.state, hub.scope, c);
  return r && !("blocked" in r) ? r : null;
}

function Icon({ d, filled = false, size = 22 }: { d: string; filled?: boolean; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const ICONS = {
  heart: "M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z",
  share: "M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12",
  phone: "M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  send: "M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3Z",
  skip: "M5 12h14m0 0-5.5-5.5M19 12l-5.5 5.5",
  mail: "M3.5 6.5h17v11h-17zM3.5 7l8.5 6.5L20.5 7",
  copy: "M9 9h10v11H9zM5 15V4h10",
  up: "M12 19V5m0 0-6 6m6-6 6 6",
  down: "M12 5v14m0 0-6-6m6 6 6-6",
  check: "M5 12.5 10 17.5 19 7",
  play: "M8 5.5v13l10.5-6.5L8 5.5Z",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9.5h-13z",
  pen: "M4 20h4L19 9l-4-4L4 16v4Z",
};

// ───────────── player card ─────────────

type Sheet = null | "contact-confirm" | "contact" | "interest";

/** One candidate's short: paid video start, Like, Share, Contact, Interest and Skip. Also used by Saved talent. */
export function ResumePlayer({ hub, candidate, paused, onDismiss, command }: {
  hub: Hub;
  candidate: TalentCandidate;
  paused: boolean;
  /** Feed only: Skip hides the candidate. Hidden when omitted. */
  onDismiss?: () => void;
  /** Lets the page open a sheet (e.g. "Unlock contact" in the Snapshot card). `n` changes on every request. */
  command?: { kind: "contact" | "interest"; n: number };
}) {
  const { api, accountKey, scope, data } = hub;
  const { state } = api;
  const clips = candidate.videos.length ? candidate.videos : candidate.videoResume ? [{ src: candidate.videoResume.src, title: "Introduction" }] : [];
  const video = useRef<HTMLVideoElement>(null);
  /** The paid visit in progress. All of the candidate's clips play inside it; pause / resume is free. */
  const playback = useRef<{ id: string; priceRevision: number } | null>(null);
  const [session, setSession] = useState(false);
  const [clip, setClip] = useState(0);
  const [ended, setEnded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [more, setMore] = useState(false);

  const saved = data.shortlists[SAVED_SHORTLIST_ID]?.members.some((m) => m.candidateId === candidate.id) ?? false;
  const payer = payerAccount(state, scope.payerId);
  const price = viewPrice(state, scope.payerId, candidate.id);
  const cost = price.units;
  const watchedBefore = !price.firstView;
  /** Brief "−2" coin animation after any charge, so spending is always felt. */
  const [deduct, setDeduct] = useState<{ units: number; balance: number; n: number } | null>(null);
  useEffect(() => {
    if (!deduct) return;
    const t = window.setTimeout(() => setDeduct(null), 1800);
    return () => window.clearTimeout(t);
  }, [deduct]);
  const showDeduct = (units: number) => setDeduct({ units, balance: payerAccount(api.state, scope.payerId).balance - units, n: Date.now() });
  const blockedReason = session
    ? null
    : !state.demo.testPricingEnabled
      ? "Turn on test credits to watch shorts."
      : payer.balance < cost
        ? `You need ${creditLabel(cost)} to watch. Balance: ${creditLabel(payer.balance)}.`
        : null;
  const contact = contactOf(hub, candidate);
  const interest = activeTalentInterest(data, candidate.id);
  const interestSent = interest?.state === "PENDING" || interest?.state === "ACCEPTED";
  const { fullName, skills, summary } = candidate.details;
  const sheetOpen = sheet !== null;
  const active = !paused && !sheetOpen;

  /** Charges for this visit (2 first / outside window, 1 inside the 30-day window) and starts playback. */
  function chargeAndPlay(fromClip = 0) {
    if (playback.current || blockedReason || !clips.length) return;
    setError(null);
    const next = { id: crypto.getRandomValues(new Uint32Array(4)).join("-"), priceRevision: state.demo.priceRevision };
    playback.current = next; // guard against a double charge while the commit runs
    try {
      let ok = false;
      api.commit((s) => {
        const result = startVideoResume(s, accountKey, scope, candidate, next);
        ok = result.operation.state === "COMPLETED";
        return result.state;
      });
      if (!ok) {
        playback.current = null;
        return setError("The charge was reversed and nothing was deducted.");
      }
    } catch (err) {
      playback.current = null;
      return setError(errorMessage(err));
    }
    setClip(fromClip);
    setEnded(false);
    setProgress(0);
    setSession(true);
    showDeduct(cost);
    hub.notify(
      price.discounted
        ? `−${creditLabel(cost)} · rewatch rate`
        : `−${creditLabel(cost)} · rewatches cost 1 credit for the next ${REWATCH_WINDOW_DAYS} days`
    );
  }

  // Auto-start: once the card has been on screen briefly (so fast scrolling past is free).
  useEffect(() => {
    if (!active || session || ended || playback.current || document.hidden) return;
    if (blockedReason) return;
    const t = window.setTimeout(() => chargeAndPlay(0), 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, session, ended, blockedReason]);

  // Keep the element in step with session / visibility / sheets.
  useEffect(() => {
    const player = video.current;
    if (!player) return;
    const update = () => {
      if (document.hidden || !active || !session) player.pause();
      else if (!player.ended) void player.play().catch(() => {});
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, [active, session, clip]);

  function goClip(n: number) {
    if (n < 0 || n >= clips.length) return;
    setClip(n);
    setProgress(0);
  }

  /** Story-style taps: left third = previous clip, right third = next clip, middle = pause / resume / replay. */
  function onTap(e: React.MouseEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    if (ended) return chargeAndPlay(0);
    if (!session) return;
    if (x < 0.3) return goClip(clip - 1);
    if (x > 0.7) return goClip(clip + 1);
    const player = video.current;
    if (!player) return;
    if (player.paused) void player.play().catch(() => {});
    else player.pause();
  }

  // Requests from outside the card (Snapshot → Unlock contact).
  const lastCommand = useRef(command?.n);
  useEffect(() => {
    if (!command || command.n === lastCommand.current) return;
    lastCommand.current = command.n;
    if (command.kind === "contact") startContact();
    else startInterest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);


  function toggleLike() {
    try {
      api.commit((s) => {
        getCandidateForScope(accountKey, s, scope, candidate.id);
        return toggleShortlistMember(s, scope, SAVED_SHORTLIST_ID, candidate.id, !saved);
      });
      hub.notify(saved ? "Removed from Saved talent." : "Liked · saved to Saved talent.");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function share() {
    const text = `${fullName} — ${roleOf(candidate)}, ${cityLabel(candidate.cityCode)} · on JOBSIN-360 Hire Talent`;
    try {
      if (navigator.share) await navigator.share({ title: fullName, text });
      else {
        await navigator.clipboard.writeText(text);
        hub.notify("Candidate summary copied — paste it to your team.");
      }
    } catch {
      /* share sheet dismissed */
    }
  }

  function startContact() {
    setError(null);
    if (contact) return setSheet("contact");
    try {
      assertContactable(state, candidate);
    } catch (err) {
      return setError(errorMessage(err));
    }
    if (!state.demo.testPricingEnabled) {
      return setError("Direct contact is a paid action. Turn on the test-only tariff in Credits to try it.");
    }
    setSheet("contact-confirm");
  }

  function confirmContact() {
    try {
      let done = false;
      let replayed = false;
      api.commit((s) => {
        const r = purchaseDirectContact(accountKey, s, scope, candidate.id, s.demo.priceRevision);
        done = r.operation.state === "COMPLETED";
        replayed = r.replayed;
        return r.state;
      });
      if (!done) {
        setSheet(null);
        return setError("The charge could not be completed and was reversed. Nothing was charged.");
      }
      if (!replayed) showDeduct(CONTACT_COST);
      hub.notify(replayed ? "You already had contact access — no new charge." : `−${creditLabel(CONTACT_COST)} · contact unlocked`);
      setSheet("contact");
    } catch (err) {
      setSheet(null);
      setError(errorMessage(err));
    }
  }

  function startInterest() {
    setError(null);
    if (interestSent) return hub.notify(`Interest already sent to ${firstName(candidate)}. Waiting for a reply.`);
    hub.requireReady("engage", () => {
      if (!state.demo.testPricingEnabled) {
        setError("Sending interest is a paid action. Turn on the test-only tariff in Credits to try it.");
        return;
      }
      setSheet("interest");
    });
  }

  const meta = [`${candidate.years} yrs`, cityLabel(candidate.cityCode), candidate.preferences.availability].filter(Boolean).join(" · ");

  return (
    <article className={`relative isolate h-full w-full overflow-hidden bg-linear-to-b ${gradientFor(candidate.id)} text-white`} aria-label={`${fullName} — short`}>
      {/* Portrait placeholder until the paid visit starts */}
      {!session && (
        <div aria-hidden="true" className="absolute inset-x-0 top-[22%] flex justify-center">
          <span className="flex h-44 w-44 items-center justify-center rounded-full bg-white/20 text-5xl font-bold tracking-tight text-white/90 ring-1 ring-white/25 backdrop-blur-sm">
            {initials(fullName)}
          </span>
        </div>
      )}
      {clips[clip] && (
        <video
          key={`${clip}-${clips[clip].src}`}
          ref={video}
          src={clips[clip].src}
          aria-label={`${clips[clip].title} — ${fullName}`}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${session ? "opacity-100" : "opacity-0"}`}
          muted={muted}
          playsInline
          autoPlay={session && active}
          preload={session ? "auto" : "none"}
          onPlay={() => {
            if (!playback.current || !active || document.hidden) return video.current?.pause();
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            if (clip < clips.length - 1) return goClip(clip + 1); // next clip, same paid visit
            playback.current = null;
            setSession(false);
            setEnded(true);
            setProgress(1);
          }}
          onTimeUpdate={(e) => {
            const { currentTime, duration } = e.currentTarget;
            if (Number.isFinite(duration) && duration > 0) setProgress(Math.min(1, currentTime / duration));
          }}
          onError={() => setError("This video is unavailable. Swipe to the next one.")}
        />
      )}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-black/30" />

      {/* Tap zones (story-style). Sits under the controls so buttons still work. */}
      <div className="absolute inset-0" onClick={onTap} aria-hidden="true" />

      {/* Top: one segment per clip, clip title, sound */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 px-3 pt-3">
        <div className="flex gap-1" role="progressbar" aria-label={`Clip ${clip + 1} of ${clips.length}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          {clips.map((c, i) => (
            <span key={c.src + i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span
                className="block h-full rounded-full bg-white transition-[width] duration-200 ease-linear"
                style={{ width: `${(i < clip || (ended && i === clip) ? 1 : i === clip && session ? progress : 0) * 100}%` }}
              />
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1 text-[10px] font-semibold text-white/90 ring-1 ring-white/15 backdrop-blur">
            {clips[clip]?.title ?? "Video"}
            {clips.length > 1 && <span className="text-white/60">· {clip + 1}/{clips.length}</span>}
          </span>
          {session && (
            <button
              type="button"
              onClick={() => setMuted(!muted)}
              className="pointer-events-auto cursor-pointer rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold backdrop-blur hover:bg-black/50"
            >
              {muted ? "Unmute" : "Mute"}
            </button>
          )}
        </div>
      </div>

      {/* Center: paused / ended / blocked hints (no watch button — playback starts automatically) */}
      {session && !playing && active && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/35 backdrop-blur">
            <Icon d={ICONS.play} size={26} filled />
          </span>
        </div>
      )}
      {ended && (
        <div className="pointer-events-none absolute inset-x-0 top-[46%] flex justify-center">
          <span className="flex items-center gap-1.5 rounded-full bg-black/45 px-3.5 py-2 text-xs font-semibold backdrop-blur">
            ↻ Tap to replay · <Coin /> {creditLabel(cost)}
          </span>
        </div>
      )}
      {blockedReason && !ended && (
        <div className="absolute inset-x-6 top-[44%] flex flex-col items-center gap-2 rounded-2xl bg-black/45 px-4 py-3 text-center backdrop-blur">
          <span className="text-xs font-medium">{blockedReason}</span>
          <button type="button" onClick={() => hub.goTab("credits")} className="cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1f1235]">
            Go to Credits
          </button>
        </div>
      )}

      {/* Credit deduction feedback */}
      {deduct && (
        <div key={deduct.n} aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[38%] z-10 flex flex-col items-center">
          <span className="flex animate-[credit-pop_1.8s_ease-out_forwards] items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-base font-bold text-[#1f1235] shadow-xl">
            <Coin size={16} /> −{deduct.units}
          </span>
          <span className="mt-1.5 animate-[credit-fade_1.8s_ease-out_forwards] rounded-full bg-black/45 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur">
            Balance {creditLabel(Math.max(0, deduct.balance))}
          </span>
        </div>
      )}

      {/* Right action rail */}
      <div className="absolute right-3 bottom-6 flex flex-col items-center gap-3.5">
        <RailButton label={saved ? "Liked" : "Like"} active={saved} activeClass="bg-[#f43f5e] ring-[#f43f5e]" onClick={toggleLike} icon={<Icon d={ICONS.heart} filled={saved} />} />
        <RailButton label="Share" onClick={share} icon={<Icon d={ICONS.share} />} />
        <RailButton
          label="Contact"
          cost={contact ? undefined : CONTACT_COST}
          status={contact ? "Unlocked" : undefined}
          active={Boolean(contact)}
          activeClass="bg-[#10b981] ring-[#10b981]"
          onClick={startContact}
          icon={<Icon d={contact ? ICONS.phone : ICONS.phone} />}
        />
        <RailButton
          label="Interest"
          cost={interestSent ? undefined : INTEREST_COST}
          status={interestSent ? "Sent" : undefined}
          active={interestSent}
          activeClass="bg-[#6366f1] ring-[#6366f1]"
          onClick={startInterest}
          icon={<Icon d={interestSent ? ICONS.check : ICONS.send} />}
        />
        {onDismiss && <RailButton label="Skip" onClick={onDismiss} icon={<Icon d={ICONS.skip} />} />}
      </div>

      {/* Bottom-left: Instagram-style profile + details */}
      <div className="absolute bottom-0 left-0 right-20 px-4 pb-5">
        {error && (
          <p role="alert" className="mb-3 rounded-xl bg-black/55 px-3 py-2 text-xs leading-snug ring-1 ring-[#fca5a5]/50 backdrop-blur">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={() =>
            // The profile comes with the view you just paid for; opening it later is a rewatch (1 credit in 30 days, else 2).
            session ? hub.openWatchedProfile(candidate.id) : watchedBefore ? hub.openCandidate(candidate.id) : setError(`Watch ${firstName(candidate)}’s video first to open the full profile.`)
          }
          className="group flex cursor-pointer items-center gap-2.5 text-left"
          title={watchedBefore ? "Open full profile" : "Watch the video to unlock the full profile"}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/25 text-xs font-bold ring-2 ring-white/80">{initials(fullName)}</span>
          <span className="text-sm font-semibold group-hover:underline">{fullName}</span>
          {contact && <span className="rounded-full bg-[#10b981]/90 px-2 py-0.5 text-[10px] font-bold">Contact unlocked</span>}
        </button>
        <h2 className="mt-2.5 text-2xl leading-tight font-bold tracking-tight">{roleOf(candidate)}</h2>
        <p className="mt-1 text-[13px] text-white/80">{meta}</p>
        {skills.length > 0 && (
          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Key skills">
            {skills.slice(0, 3).map((s) => (
              <li key={s} className="rounded-full bg-white/18 px-2.5 py-1 text-[11px] font-medium ring-1 ring-white/15 backdrop-blur">
                {s}
              </li>
            ))}
          </ul>
        )}
        {summary && (
          <p className={`mt-2.5 text-[13px] leading-snug text-white/90 ${more ? "" : "line-clamp-2"}`}>
            “{summary}”{" "}
            <button type="button" onClick={() => setMore(!more)} className="cursor-pointer font-semibold text-white">
              {more ? "less" : "more"}
            </button>
          </p>
        )}
      </div>

      {/* Bottom sheets */}
      {sheet === "contact-confirm" && (
        <SheetFrame title={`Unlock ${firstName(candidate)}’s contact`} onClose={() => setSheet(null)}>
          <p className="text-sm text-[#4b5563]">Get the verified phone number and email. You keep access for this hiring context — no second charge.</p>
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#f5f3ff] px-4 py-3">
            <span className="text-sm text-[#4b5563]">Cost</span>
            <span className="text-lg font-bold text-[#1f1235]">{creditLabel(CONTACT_COST)}</span>
          </div>
          <p className="mt-2 text-right text-xs text-[#6b7280]">Balance: {creditLabel(payer.balance)}</p>
          {payer.balance < CONTACT_COST ? (
            <button type="button" onClick={() => hub.goTab("credits")} className="mt-4 w-full cursor-pointer rounded-2xl bg-[#1f1235] py-3 text-sm font-semibold text-white">
              Add credits
            </button>
          ) : (
            <button type="button" onClick={confirmContact} className="mt-4 w-full cursor-pointer rounded-2xl bg-[#1f1235] py-3 text-sm font-semibold text-white hover:bg-[#2e1065]">
              Unlock for {creditLabel(CONTACT_COST)}
            </button>
          )}
        </SheetFrame>
      )}
      {sheet === "contact" && contact && (
        <SheetFrame title="Contact unlocked" tone="success" onClose={() => setSheet(null)}>
          <ContactRows contact={contact} notify={hub.notify} />
          <p className="mt-3 text-[11px] leading-snug text-[#6b7280]">{firstName(candidate)} agreed to be contacted directly. Please keep it professional.</p>
        </SheetFrame>
      )}
      {sheet === "interest" && (
        <InterestSheet
          hub={hub}
          candidate={candidate}
          balance={payer.balance}
          onClose={() => setSheet(null)}
          onSent={() => {
            setSheet(null);
            showDeduct(INTEREST_COST);
          }}
        />
      )}
    </article>
  );
}

function RailButton({ label, icon, onClick, cost, status, active = false, activeClass = "" }: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  /** Credits this action costs; shown as a quiet coin chip under the label. */
  cost?: number;
  /** Replaces the cost once done, e.g. "Unlocked", "Sent". */
  status?: string;
  active?: boolean;
  activeClass?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={cost ? `${label} · ${creditLabel(cost)}` : status ? `${label} · ${status}` : label}
      className="group flex cursor-pointer flex-col items-center gap-1 text-white"
    >
      <span
        className={`relative flex h-12 w-12 items-center justify-center rounded-full ring-1 backdrop-blur-md transition group-hover:scale-105 group-active:scale-95 ${
          active ? activeClass : "bg-white/18 ring-white/25 group-hover:bg-white/28"
        }`}
      >
        {icon}
      </span>
      <span className="text-[11px] leading-none font-semibold drop-shadow">{label}</span>
      {cost !== undefined && (
        <span className="-mt-0.5 flex items-center gap-1 rounded-full bg-black/30 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-white/90 ring-1 ring-white/10 backdrop-blur">
          <Coin size={8} />
          {cost}
        </span>
      )}
      {status && (
        <span className="-mt-0.5 flex items-center gap-0.5 text-[10px] leading-none font-semibold text-white/85">
          <Icon d={ICONS.check} size={10} /> {status}
        </span>
      )}
    </button>
  );
}

function SheetFrame({ title, tone = "default", onClose, children }: { title: string; tone?: "default" | "success"; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end bg-black/45 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className="animate-[sheet-up_.22s_ease-out] rounded-t-[28px] bg-white px-5 pt-3 pb-5 text-[#1f2937] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
      >
        <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#e5e7eb]" />
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#111827]">
            {tone === "success" && (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#d1fae5] text-[#059669]">
                <Icon d={ICONS.check} size={14} />
              </span>
            )}
            {title}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-full px-2 py-1 text-lg leading-none text-[#9ca3af] hover:bg-[#f3f4f6]">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ContactRows({ contact, notify, compact = false }: { contact: ContactInfo; notify: (m: string) => void; compact?: boolean }) {
  const rows = [
    { icon: ICONS.phone, label: "Phone", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}`, action: "Call" },
    { icon: ICONS.mail, label: "Email", value: contact.email, href: `mailto:${contact.email}`, action: "Email" },
  ];
  return (
    <ul className={`grid ${compact ? "gap-2" : "gap-2.5"}`}>
      {rows.map((r) => (
        <li key={r.label} className={`flex min-w-0 items-center rounded-2xl border border-[#e5e7eb] bg-[#fafafa] ${compact ? "gap-2 px-2.5 py-2" : "gap-3 px-3 py-2.5"}`}>
          <span className={`flex shrink-0 items-center justify-center rounded-full bg-[#ecfdf5] text-[#059669] ${compact ? "h-7 w-7" : "h-9 w-9"}`}>
            <Icon d={r.icon} size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-semibold tracking-wide text-[#6b7280] uppercase">{r.label}</span>
            <span className={`block truncate font-semibold text-[#111827] ${compact ? "text-[13px]" : "text-sm"}`} title={r.value}>{r.value}</span>
          </span>
          <button
            type="button"
            aria-label={`Copy ${r.label.toLowerCase()}`}
            onClick={() => void navigator.clipboard?.writeText(r.value).then(() => notify(`${r.label} copied`))}
            className="shrink-0 cursor-pointer rounded-full p-1.5 text-[#6b7280] hover:bg-[#f3f4f6]"
          >
            <Icon d={ICONS.copy} size={15} />
          </button>
          {!compact && (
            <a href={r.href} className="rounded-full bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1f2937]">
              {r.action}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

function InterestSheet({ hub, candidate, balance, onClose, onSent }: {
  hub: Hub;
  candidate: TalentCandidate;
  balance: number;
  onClose: () => void;
  onSent: () => void;
}) {
  const defaultMessage = hub.data.defaultInterestMessage.trim();
  const [mode, setMode] = useState<"default" | "custom">(defaultMessage ? "default" : "custom");
  const [custom, setCustom] = useState("");
  const [saveAsDefault, setSaveAsDefault] = useState(!defaultMessage);
  const [error, setError] = useState<string | null>(null);
  const text = mode === "default" ? personalise(defaultMessage, candidate) : custom.trim();

  function send() {
    setError(null);
    if (!text) return setError("Write a short message to the candidate.");
    try {
      let done = false;
      hub.api.commit((s) => {
        const r = sendTalentInterest(hub.accountKey, s, hub.scope, { candidateId: candidate.id, message: text, priceRevision: s.demo.priceRevision });
        done = r.result.operation.state === "COMPLETED";
        let next = r.state;
        if (done && mode === "custom" && saveAsDefault && !defaultMessage) {
          next = withScoped(next, hub.scope.contextId, (d) => ({ ...d, defaultInterestMessage: custom.trim() }));
        }
        return next;
      });
      if (!done) return setError("The charge could not be completed and was reversed. Your interest was not sent.");
      hub.notify(`Interest sent to ${firstName(candidate)} · −${creditLabel(INTEREST_COST)}`);
      onSent();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <SheetFrame title={`Send interest to ${firstName(candidate)}`} onClose={onClose}>
      {defaultMessage && (
        <div role="radiogroup" aria-label="Message" className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-[#f3f4f6] p-1">
          {(["default", "custom"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${mode === m ? "bg-white text-[#111827] shadow-sm" : "text-[#6b7280] hover:text-[#111827]"}`}
            >
              {m === "default" ? "Default message" : "Custom message"}
            </button>
          ))}
        </div>
      )}
      {mode === "default" ? (
        <div className="rounded-2xl border border-[#e0e7ff] bg-[#f8faff] p-3">
          <p className="text-sm leading-relaxed whitespace-pre-line text-[#1f2937]">{text}</p>
          <p className="mt-2 text-[11px] text-[#6b7280]">Your default message, personalised with {firstName(candidate)}’s name.</p>
        </div>
      ) : (
        <>
          <textarea
            value={custom}
            onChange={(e) => setCustom(e.target.value.slice(0, MESSAGE_MAX))}
            rows={4}
            autoFocus
            placeholder={`Hi ${firstName(candidate)}, …`}
            className="w-full resize-none rounded-2xl border border-[#e5e7eb] px-3 py-2.5 text-sm outline-none focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/20"
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#6b7280]">
            {defaultMessage ? <span>Sent only to {firstName(candidate)} — your default stays unchanged.</span> : (
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={saveAsDefault} onChange={(e) => setSaveAsDefault(e.target.checked)} className="accent-[#6366f1]" />
                Save as my default message
              </label>
            )}
            <span>{custom.length}/{MESSAGE_MAX}</span>
          </div>
        </>
      )}
      {error && <p role="alert" className="mt-3 rounded-xl bg-[#fef2f2] px-3 py-2 text-xs text-[#b91c1c]">{error}</p>}
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-xs text-[#6b7280]">Balance: {creditLabel(balance)}</span>
        {balance < INTEREST_COST ? (
          <button type="button" onClick={() => hub.goTab("credits")} className="cursor-pointer rounded-2xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white">
            Add credits
          </button>
        ) : (
          <button type="button" onClick={send} disabled={!text} className="flex cursor-pointer items-center gap-2 rounded-2xl bg-[#4f46e5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338ca] disabled:cursor-not-allowed disabled:opacity-50">
            <Icon d={ICONS.send} size={15} /> Send · {creditLabel(INTEREST_COST)}
          </button>
        )}
      </div>
    </SheetFrame>
  );
}

// ───────────── default message dialog ─────────────

function DefaultMessageDialog({ initial, prompt, onSave, onClose }: {
  initial: string;
  /** Shown automatically while scrolling: explains why and offers "Skip for now". */
  prompt: boolean;
  onSave: (message: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(initial);
  const preview = text.split(NAME_TOKEN).join("Ananya");
  return (
    <Dialog
      title={prompt ? "Set your default interest message" : "Default interest message"}
      onClose={onClose}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <button type="button" onClick={onClose} className="cursor-pointer rounded-xl px-3 py-2 text-sm font-semibold text-[#6b7280] hover:bg-[#f3f4f6]">
            {prompt ? "Skip for now" : "Cancel"}
          </button>
          <button
            type="button"
            disabled={!text.trim()}
            onClick={() => onSave(text.trim())}
            className="cursor-pointer rounded-xl bg-[#4f46e5] px-5 py-2 text-sm font-semibold text-white hover:bg-[#4338ca] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save message
          </button>
        </div>
      }
    >
      <p className="text-sm text-[#4b5563]">
        {prompt
          ? "Send interest in one tap. This message goes to every candidate you show interest in — you can still write a custom one for anyone."
          : "Sent with every interest unless you write a custom message for that candidate."}
      </p>
      <label className="mt-4 block text-xs font-semibold text-[#374151]" htmlFor="default-interest-message">
        Message
      </label>
      <textarea
        id="default-interest-message"
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MESSAGE_MAX))}
        rows={5}
        autoFocus
        className="mt-1 w-full resize-none rounded-xl border border-[#e5e7eb] px-3 py-2.5 text-sm outline-none focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/20"
        placeholder="Hi {name}, …"
      />
      <div className="mt-1 flex items-center justify-between text-[11px] text-[#6b7280]">
        <span>
          Use <code className="rounded bg-[#f3f4f6] px-1">{NAME_TOKEN}</code> for the candidate’s first name.
        </span>
        <span>{text.length}/{MESSAGE_MAX}</span>
      </div>
      {!text.trim() && (
        <button type="button" onClick={() => setText(SUGGESTED_MESSAGE)} className="mt-3 cursor-pointer text-xs font-semibold text-[#4f46e5] hover:underline">
          ✨ Use a suggested message
        </button>
      )}
      {text.includes(NAME_TOKEN) && (
        <div className="mt-3 rounded-xl bg-[#f8faff] p-3 text-xs leading-relaxed text-[#374151] ring-1 ring-[#e0e7ff]">
          <span className="mb-1 block font-semibold text-[#4f46e5]">Preview</span>
          {preview}
        </div>
      )}
    </Dialog>
  );
}

// ───────────── page ─────────────

export function VideoResumesTab({ hub, candidates, paused }: {
  hub: Hub;
  candidates: TalentCandidate[];
  paused: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [dialog, setDialog] = useState<null | "prompt" | "edit">(null);
  const [command, setCommand] = useState<{ kind: "contact" | "interest"; n: number } | undefined>();
  /** "Skip for now" lasts for this visit only, so the prompt never nags on every scroll. */
  const promptSkipped = useRef(false);
  const lastWheel = useRef(0);
  const { api, scope, data } = hub;
  const activeIndex = Math.min(index, Math.max(0, candidates.length - 1));
  const active = candidates[activeIndex];
  const hasDismissed = Object.keys(data.dismissedVideoResumes).length > 0;
  const defaultMessage = data.defaultInterestMessage.trim();

  function goTo(next: number) {
    if (next < 0 || next >= candidates.length || next === activeIndex) return;
    setIndex(next);
    setCommand(undefined);
    if (next > activeIndex && !defaultMessage && !promptSkipped.current) setDialog("prompt");
  }

  function saveDefault(message: string) {
    api.commit((s) => withScoped(s, scope.contextId, (d) => ({ ...d, defaultInterestMessage: message })));
    hub.notify("Default message saved.");
    setDialog(null);
  }

  function dismiss(candidate: TalentCandidate) {
    api.commit((s) => withScoped(s, scope.contextId, (d) => ({ ...d, dismissedVideoResumes: { ...d.dismissedVideoResumes, [candidate.id]: true } })));
    if (activeIndex === candidates.length - 1) setIndex(Math.max(0, activeIndex - 1));
    else if (!defaultMessage && !promptSkipped.current) setDialog("prompt");
  }

  if (!active) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <p className="rounded-2xl bg-[#f2f7f5] px-5 py-4 text-sm text-[#3d5856]">No video resumes match your search.</p>
        {hasDismissed && (
          <button type="button" className="cursor-pointer text-xs font-semibold text-[#176b5b] underline" onClick={() => api.commit((s) => withScoped(s, scope.contextId, (d) => ({ ...d, dismissedVideoResumes: {} })))}>
            Restore skipped candidates
          </button>
        )}
      </div>
    );
  }

  const contact = contactOf(hub, active);
  const snapshot: [string, string][] = [
    ["Expected", active.preferences.expectedSalary || "Not shared"],
    ["Notice", active.preferences.availability || "—"],
    ["Experience", `${active.years} yrs`],
    ["Work mode", active.preferences.workMode || "—"],
    ["Languages", active.languages.join(", ") || "—"],
  ];
  const activePrice = viewPrice(api.state, scope.payerId, active.id);

  return (
    <div className="grid items-start justify-center gap-6 lg:grid-cols-[auto_auto_minmax(260px,300px)]">
      {/* Card */}
      <div className="flex flex-col items-center gap-3">
        <div
          role="region"
          aria-label="Candidate shorts. Use the Up and Down arrow keys or scroll to move between candidates."
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              goTo(activeIndex + (e.key === "ArrowDown" ? 1 : -1));
            }
          }}
          onWheel={(e) => {
            if ((e.target as HTMLElement).closest("[role=dialog]")) return;
            const now = Date.now();
            if (Math.abs(e.deltaY) < 25 || now - lastWheel.current < 700) return;
            lastWheel.current = now;
            goTo(activeIndex + (e.deltaY > 0 ? 1 : -1));
          }}
          className="aspect-[9/16] h-[clamp(30rem,76svh,44rem)] max-w-full overflow-hidden rounded-[32px] shadow-[0_30px_60px_-25px_rgba(46,16,101,0.55)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6366f1]"
        >
          <ResumePlayer key={active.id} hub={hub} candidate={active} paused={paused || dialog !== null} onDismiss={() => dismiss(active)} command={command} />
        </div>
        <p aria-live="polite" className="text-xs font-medium text-[#6b7280]">
          {activeIndex + 1} of {candidates.length}
          {hasDismissed && (
            <>
              {" · "}
              <button type="button" className="cursor-pointer font-semibold text-[#176b5b] hover:underline" onClick={() => api.commit((s) => withScoped(s, scope.contextId, (d) => ({ ...d, dismissedVideoResumes: {} })))}>
                Restore skipped
              </button>
            </>
          )}
        </p>
      </div>

      {/* Up / down */}
      <nav aria-label="Move between candidates" className="flex justify-center gap-3 lg:flex-col lg:self-center">
        {([[-1, ICONS.up, "Previous candidate"], [1, ICONS.down, "Next candidate"]] as const).map(([step, d, label]) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            disabled={activeIndex + step < 0 || activeIndex + step >= candidates.length}
            onClick={() => goTo(activeIndex + step)}
            className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#111827] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-default disabled:opacity-35 disabled:hover:translate-y-0"
          >
            <Icon d={d} size={20} />
          </button>
        ))}
      </nav>

      {/* Side column */}
      <aside className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <section className="rounded-[24px] border border-[#ece8e1] bg-white p-4 shadow-sm">
          <h3 className="text-base font-bold text-[#111827]">Snapshot</h3>
          <dl className="mt-3 grid gap-2.5 text-sm">
            {snapshot.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3">
                <dt className="text-[#6b7280]">{k}</dt>
                <dd className="text-right font-semibold text-[#111827]">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[#f8fafc] px-3 py-2.5 ring-1 ring-[#eef2f7]">
            <span className="text-xs text-[#6b7280]">
              {activePrice.lastViewedAt ? `Last watched ${shortDate(activePrice.lastViewedAt)}` : "Not watched yet"}
              <span className="block text-[11px] text-[#9ca3af]">Next view</span>
            </span>
            <span className={`flex items-center gap-1.5 text-right text-xs font-semibold ${activePrice.discounted ? "text-[#047857]" : "text-[#111827]"}`}>
              <Coin size={11} /> {priceLine(activePrice)}
            </span>
          </div>
          <div className="mt-3">
            {contact ? (
              <ContactRows contact={contact} notify={hub.notify} compact />
            ) : (
              <button
                type="button"
                onClick={() => setCommand({ kind: "contact", n: Date.now() })}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#fff7ed] px-4 py-3 text-sm font-semibold text-[#9a3412] ring-1 ring-[#fed7aa] transition hover:bg-[#ffedd5]"
              >
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <Icon d={ICONS.lock} size={16} /> Unlock contact
                </span>
                <span className="flex items-center gap-1 whitespace-nowrap">
                  <Coin size={11} /> {CONTACT_COST}
                </span>
              </button>
            )}
          </div>
        </section>

        <section className="rounded-[24px] border border-[#ece8e1] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#111827]">Default message</h3>
            <button type="button" onClick={() => setDialog("edit")} className="flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#4f46e5] hover:bg-[#eef2ff]">
              <Icon d={ICONS.pen} size={13} /> {defaultMessage ? "Edit" : "Set"}
            </button>
          </div>
          {defaultMessage ? (
            <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-[#4b5563]">{personalise(defaultMessage, active)}</p>
          ) : (
            <p className="mt-2 text-[13px] leading-relaxed text-[#6b7280]">Set one message to send interest in a single tap. You can still write a custom message per candidate.</p>
          )}
          <p className="mt-2 text-[11px] text-[#9ca3af]">Interest · {creditLabel(INTEREST_COST)} per candidate</p>
        </section>
      </aside>

      {dialog && (
        <DefaultMessageDialog
          initial={dialog === "edit" ? data.defaultInterestMessage : ""}
          prompt={dialog === "prompt"}
          onSave={saveDefault}
          onClose={() => {
            if (dialog === "prompt") promptSkipped.current = true;
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}
