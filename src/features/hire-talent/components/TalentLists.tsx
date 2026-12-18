"use client";

import { useState } from "react";
import { cityLabel, professionLabel } from "@/features/find-a-job/jobs/data/taxonomy";
import { TALENT_BY_ID } from "../data/mockCandidates";
import { creditLabel, REWATCH_WINDOW_DAYS, TEST_TARIFF, viewPrice } from "../services/creditService";
import { errorMessage } from "../services/errors";
import {
  accessDecision,
  clearRecent,
  createShortlist,
  deleteShortlist,
  engagedIds,
  SAVED_SHORTLIST_ID,
  shortlistsOf,
  toggleShortlistMember,
} from "../services/talentService";
import type { Hub } from "./hubContext";
import { VideoThumb } from "./SavedVideo";
import { Avatar, btnSmall, btnSmallDanger, btnSmallPrimary, Chip, ConfirmDialog, EmptyState, ErrorBanner, formatDate, inputClass } from "./ui";

function MemberRow({ hub, candidateId, meta, onRemove, onOpen }: { hub: Hub; candidateId: string; meta: string; onRemove?: () => void; onOpen: () => void }) {
  const c = TALENT_BY_ID.get(candidateId);
  const engaged = engagedIds(hub.data).has(candidateId);
  const decision = c ? accessDecision(hub.accountKey, hub.api.state, hub.scope, c, engaged) : { ok: false as const, reason: "Profile removed." };
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#dce6e3] bg-white p-3">
      {c && decision.ok ? (
        <>
          {c.videoResume ? <VideoThumb hub={hub} candidate={c} size="sm" /> : <Avatar name={c.details.fullName} size={36} />}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#183638]">{c.details.fullName}</p>
            <p className="truncate text-xs text-[#657d7b]">
              {professionLabel(c.professionCode)} · {cityLabel(c.cityCode)} · {meta}
            </p>
          </div>
          <button type="button" className={btnSmallPrimary} onClick={onOpen}>
            View profile · {creditLabel(viewPrice(hub.api.state, hub.scope.payerId, candidateId).units)}
          </button>
        </>
      ) : (
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#657d7b]">Profile no longer available</p>
          <p className="text-xs text-[#8ca09d]">The candidate changed their privacy settings. The reference is kept until you remove it.</p>
        </div>
      )}
      {onRemove && (
        <button type="button" className={btnSmall} onClick={onRemove} aria-label="Remove from list">
          Remove
        </button>
      )}
    </li>
  );
}

export function SavedTab({ hub }: { hub: Hub }) {
  const { api, scope, data } = hub;
  const lists = shortlistsOf(data, "");
  const [activeId, setActiveId] = useState(SAVED_SHORTLIST_ID);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const active = lists.find((l) => l.id === activeId) ?? lists[0];

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="space-y-3">
        <ul className="space-y-1">
          {lists.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => setActiveId(l.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left text-sm ${
                  l.id === active.id ? "border-[#0f4c42] bg-[#eaf5f1] font-bold text-[#0f4c42]" : "border-[#dce6e3] bg-white text-[#3d5856]"
                }`}
              >
                <span className="truncate">
                  {l.system ? "♥ " : "📁 "}
                  {l.name}
                </span>
                <span className="text-xs">{l.members.length}</span>
              </button>
            </li>
          ))}
        </ul>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            try {
              let created = "";
              api.commit((s) => {
                const [id, next] = createShortlist(s, scope, name);
                created = id;
                return next;
              });
              setActiveId(created);
              setName("");
              hub.notify("Bucket created.");
            } catch (err) {
              setError(errorMessage(err));
            }
          }}
        >
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="New bucket, e.g. Maths shortlist" aria-label="New bucket name" className={inputClass(Boolean(error))} />
          {error && <ErrorBanner message={error} />}
          <button type="submit" className={`${btnSmall} w-full`} disabled={!name.trim()}>
            + Create bucket
          </button>
        </form>
      </aside>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#1e3a5f]">{active.name}</h3>
          {!active.system && (
            <button type="button" className={btnSmallDanger} onClick={() => setConfirmDelete(true)}>
              Delete bucket
            </button>
          )}
        </div>
        {active.members.length === 0 ? (
          <EmptyState icon="♡" title="Nothing here yet" text="Save candidates from Discover talent or a profile preview. Shortlisting is always free." action={<button type="button" className={btnSmall} onClick={() => hub.goTab("discover")}>Discover talent</button>} />
        ) : (
          <ul className="space-y-2">
            {active.members.map((m) => (
              <MemberRow
                key={m.candidateId}
                hub={hub}
                candidateId={m.candidateId}
                meta={`added ${formatDate(m.addedAt)}`}
                onOpen={() => hub.openCandidate(m.candidateId, active.members.map((x) => x.candidateId))}
                onRemove={() => api.commit((s) => toggleShortlistMember(s, scope, active.id, m.candidateId, false))}
              />
            ))}
          </ul>
        )}
      </section>
      {confirmDelete && (
        <ConfirmDialog
          title="Delete bucket?"
          confirmLabel="Delete"
          danger
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => {
            api.commit((s) => deleteShortlist(s, scope, active.id));
            setActiveId(SAVED_SHORTLIST_ID);
            setConfirmDelete(false);
            hub.notify("Bucket deleted. Candidates were not affected.");
          }}
        >
          <p>“{active.name}” and its {active.members.length} reference(s) will be removed from this hiring context.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

export function RecentTab({ hub }: { hub: Hub }) {
  const { api, scope, data } = hub;
  const entries = Object.entries(data.recentTalent).sort((a, b) => b[1].lastViewedAt.localeCompare(a[1].lastViewedAt));
  if (!entries.length) {
    return <EmptyState icon="🕘" title="No recently viewed talent" text={`Every candidate whose video résumé you play in this hiring context appears here. Seeing someone again costs ${creditLabel(TEST_TARIFF.videoResumeRewatch)} for ${REWATCH_WINDOW_DAYS} days after a full-price view, then ${creditLabel(TEST_TARIFF.videoResumeView)}.`} action={<button type="button" className={btnSmall} onClick={() => hub.goTab("discover")}>Discover talent</button>} />;
  }
  const engaged = engagedIds(data);
  const candidates = entries.map(([id, view]) => {
    const candidate = TALENT_BY_ID.get(id);
    return { id, view, candidate: candidate && accessDecision(hub.accountKey, api.state, scope, candidate, engaged.has(id)).ok ? candidate : null };
  });
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          className={btnSmall}
          onClick={() => {
            api.commit((s) => clearRecent(s, scope));
            hub.notify("Recently viewed cleared.");
          }}
        >
          Clear history
        </button>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {candidates.map(({ id, view, candidate }) => {
          const saved = data.shortlists[SAVED_SHORTLIST_ID]?.members.some((member) => member.candidateId === id) ?? false;
          return (
            <li key={id} className="flex flex-col rounded-2xl border border-[#dce6e3] bg-white p-4">
              {candidate ? (
                <>
                  <div className="flex items-start gap-3">
                    {candidate.videoResume ? <VideoThumb hub={hub} candidate={candidate} /> : <Avatar name={candidate.details.fullName} size={44} />}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-[#183638]">{candidate.details.fullName}</h3>
                      <p className="text-sm text-[#3d5856]">{professionLabel(candidate.professionCode)}</p>
                      <p className="text-xs text-[#657d7b]">{cityLabel(candidate.cityCode)} · {candidate.years === 0 ? "Fresher" : `${candidate.years} yrs exp.`}</p>
                    </div>
                    <button
                      type="button"
                      className={btnSmall}
                      aria-label={saved ? "Remove from Saved talent" : "Save candidate"}
                      aria-pressed={saved}
                      onClick={() => api.commit((state) => toggleShortlistMember(state, scope, SAVED_SHORTLIST_ID, id, !saved))}
                    >
                      {saved ? "♥" : "♡"}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {candidate.details.skills.slice(0, 3).map((skill) => <Chip key={skill}>{skill}</Chip>)}
                    {candidate.hasVideo && <Chip tone="blue">Video resume</Chip>}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                    <span className="text-xs text-[#657d7b]">Viewed {formatDate(view.lastViewedAt, true)} · {view.count}×</span>
                    <button
                      type="button"
                      className={btnSmallPrimary}
                      onClick={() => hub.openCandidate(id, candidates.filter((item) => item.candidate).map((item) => item.id))}
                    >
                      View profile · {creditLabel(viewPrice(api.state, scope.payerId, id).units)}
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm font-semibold text-[#657d7b]">Profile no longer available</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
