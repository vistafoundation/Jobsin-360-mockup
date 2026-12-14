"use client";

import { useState } from "react";
import { TALENT_POOL } from "../data/mockCandidates";
import { VACANCY_REJECTION_REASONS } from "../data/options";
import { simulateApplication, simulateWithdrawal } from "../services/applicantService";
import { liveAuthorization } from "../services/contextService";
import { quoteFixed, reserveOnly } from "../services/creditService";
import { errorMessage } from "../services/errors";
import { clearHireTalentData, scopedData } from "../services/htStore";
import { candidatePolicy } from "../services/talentService";
import { simulateExpire, simulateRelease, simulateRestrict, simulateStaffDecision, simulateViews } from "../services/vacancyService";
import type { HireTalentState } from "../types";
import type { Hub } from "./hubContext";
import { btnSmall, btnSmallDanger, ConfirmDialog, ErrorBanner, inputClass, SimulatedTag } from "./ui";

const DAY = 86_400_000;

/**
 * Stand-ins for the owners Hire Talent cannot reach in this mockup:
 * Module 11 staff, Trust & Safety, the scheduler, candidates (Find a Job),
 * M12 privacy, Module 1 identity and the credits backend. Hirers never get
 * these powers in the real product.
 */
export function SimulationPanel({ hub }: { hub: Hub }) {
  const { api, accountKey, scope, data } = hub;
  const { state, commit } = api;
  const [error, setError] = useState("");
  const [vacancyId, setVacancyId] = useState("");
  const [candidateId, setCandidateId] = useState("");
  const [reason, setReason] = useState(VACANCY_REJECTION_REASONS[0]);
  const [appId, setAppId] = useState("");
  const [policyCandidate, setPolicyCandidate] = useState(TALENT_POOL[0].id);
  const [confirmReset, setConfirmReset] = useState(false);

  const vacancies = Object.values(data.vacancies);
  const pending = vacancies.filter((v) => v.status === "PENDING_APPROVAL");
  const published = vacancies.filter((v) => v.status === "PUBLISHED");
  const apps = Object.values(data.applications);
  const target = vacancies.find((v) => v.id === vacancyId) ?? null;
  const policy = candidatePolicy(state, TALENT_POOL.find((c) => c.id === policyCandidate)!);

  function act(fn: (s: HireTalentState) => HireTalentState, ok: string) {
    setError("");
    try {
      commit(fn);
      hub.notify(`Simulated: ${ok}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const setPolicy = (patch: Record<string, unknown>) =>
    act(
      (s) => ({ ...s, demo: { ...s.demo, candidatePolicy: { ...s.demo.candidatePolicy, [policyCandidate]: { ...s.demo.candidatePolicy[policyCandidate], ...patch } } } }),
      "candidate privacy updated"
    );

  return (
    <details className="rounded-2xl border border-dashed border-[#c9b37a] bg-[#fffdf7]">
      <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-4 py-3 text-sm font-bold text-[#7a5b12]">
        ⚙ Simulation controls <SimulatedTag label="Demo only — not hirer features" />
      </summary>
      <div className="space-y-4 border-t border-dashed border-[#e7d9b0] p-4 text-xs text-[#3d5856]">
        <p>These buttons stand in for other modules and people (staff reviewers, candidates, schedulers) so you can try every flow. They do not exist for hirers in the product.</p>
        {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

        <section className="space-y-2">
          <h4 className="font-bold text-[#183638]">Module 11 staff review (simulated)</h4>
          {pending.length === 0 ? (
            <p>No vacancies are pending approval.</p>
          ) : (
            pending.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-[#e7d9b0] bg-white p-2">
                <span className="min-w-0 flex-1 font-semibold">
                  {v.fields.title} · revision {v.materialRevision}
                </span>
                <button
                  type="button"
                  className={btnSmall}
                  onClick={() =>
                    act((s) => simulateStaffDecision(s, scope, v.id, { approve: true, materialRevision: v.materialRevision }, liveAuthorization(s, api.facts)?.id ?? null), `revision ${v.materialRevision} approved and published`)
                  }
                >
                  Approve
                </button>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputClass()} w-auto py-1 text-xs`} aria-label="Rejection reason">
                  {VACANCY_REJECTION_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r.split(" — ")[0]}
                    </option>
                  ))}
                </select>
                <button type="button" className={btnSmallDanger} onClick={() => act((s) => simulateStaffDecision(s, scope, v.id, { approve: false, materialRevision: v.materialRevision, reason }, null), "vacancy rejected")}>
                  Reject
                </button>
              </div>
            ))
          )}
        </section>

        <section className="space-y-2">
          <h4 className="font-bold text-[#183638]">Vacancy events (Trust &amp; Safety, scheduler, views)</h4>
          <select value={vacancyId} onChange={(e) => setVacancyId(e.target.value)} className={`${inputClass()} cursor-pointer text-xs`} aria-label="Vacancy to simulate">
            <option value="">Choose a vacancy</option>
            {vacancies.map((v) => (
              <option key={v.id} value={v.id}>
                {v.fields.title} ({v.status.toLowerCase().replace("_", " ")})
              </option>
            ))}
          </select>
          {target && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnSmall} onClick={() => act((s) => simulateRestrict(s, scope, target.id), "vacancy restricted")}>
                Restrict
              </button>
              <button type="button" className={btnSmall} onClick={() => act((s) => simulateRelease(s, scope, target.id), "restriction released")}>
                Release
              </button>
              <button type="button" className={btnSmall} onClick={() => act((s) => simulateExpire(s, scope, target.id), "vacancy expired")}>
                Expire now
              </button>
              <button type="button" className={btnSmall} onClick={() => act((s) => simulateViews(s, scope, target.id, 25), "25 views")}>
                +25 views
              </button>
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h4 className="font-bold text-[#183638]">Candidates (Find a Job side, simulated)</h4>
          {published.length === 0 ? (
            <p>Publish a vacancy (approve it above) to simulate applications.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <select value={vacancyId} onChange={(e) => setVacancyId(e.target.value)} className={`${inputClass()} w-auto cursor-pointer text-xs`} aria-label="Published vacancy">
                <option value="">Published vacancy…</option>
                {published.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.fields.title}
                  </option>
                ))}
              </select>
              <select value={candidateId} onChange={(e) => setCandidateId(e.target.value)} className={`${inputClass()} w-auto cursor-pointer text-xs`} aria-label="Candidate">
                <option value="">Candidate…</option>
                {TALENT_POOL.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.details.fullName}
                    {c.policy.discoverable ? "" : " (not discoverable)"}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={btnSmall}
                disabled={!vacancyId || !candidateId}
                onClick={() => act((s) => simulateApplication(accountKey, s, scope, vacancyId, candidateId), "application received (or reapplication as a new revision)")}
              >
                Simulate application / reapply
              </button>
            </div>
          )}
          {apps.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <select value={appId} onChange={(e) => setAppId(e.target.value)} className={`${inputClass()} w-auto cursor-pointer text-xs`} aria-label="Application">
                <option value="">Application…</option>
                {apps.map((a) => (
                  <option key={a.id} value={a.id}>
                    #{a.id} · {TALENT_POOL.find((c) => c.id === a.candidateId)?.details.fullName} · {a.state.toLowerCase()}
                  </option>
                ))}
              </select>
              <button type="button" className={btnSmall} disabled={!appId} onClick={() => act((s) => simulateWithdrawal(s, scope, appId), "candidate withdrew")}>
                Withdraw
              </button>
              <button
                type="button"
                className={btnSmall}
                disabled={!appId}
                onClick={() => {
                  const a = data.applications[appId];
                  act((s) => simulateApplication(accountKey, s, scope, a.vacancyId, a.candidateId), "candidate reapplied — new immutable revision");
                }}
              >
                Reapply (new revision)
              </button>
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h4 className="font-bold text-[#183638]">Candidate privacy (M12, simulated)</h4>
          <div className="flex flex-wrap items-center gap-2">
            <select value={policyCandidate} onChange={(e) => setPolicyCandidate(e.target.value)} className={`${inputClass()} w-auto cursor-pointer text-xs`} aria-label="Candidate privacy">
              {TALENT_POOL.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.details.fullName}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={policy.discoverable} onChange={(e) => setPolicy({ discoverable: e.target.checked })} /> Discoverable
            </label>
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={policy.contactConsent} onChange={(e) => setPolicy({ contactConsent: e.target.checked })} /> Contact consent
            </label>
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={policy.verifiedChannel} onChange={(e) => setPolicy({ verifiedChannel: e.target.checked })} /> Verified channel
            </label>
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={policy.blockedContextKinds.includes(scope.mode === "OFFICIAL" ? "ORGANIZATION" : "PERSONAL_ACCOUNT")} onChange={(e) => setPolicy({ blockedContextKinds: e.target.checked ? [scope.mode === "OFFICIAL" ? "ORGANIZATION" : "PERSONAL_ACCOUNT"] : [] })} /> Blocks this hirer type
            </label>
          </div>
        </section>

        <section className="space-y-2">
          <h4 className="font-bold text-[#183638]">Identity, company &amp; credits</h4>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnSmall} onClick={() => act((s) => ({ ...s, demo: { ...s.demo, secondaryContactVerified: !s.demo.secondaryContactVerified } }), state.demo.secondaryContactVerified ? "second contact un-verified" : "Module 1 verified your second contact")}>
              {state.demo.secondaryContactVerified ? "Remove simulated 2nd contact" : "Verify 2nd contact (M1)"}
            </button>
            <button type="button" className={btnSmall} onClick={() => act((s) => ({ ...s, demo: { ...s.demo, domainEvidenceVersion: s.demo.domainEvidenceVersion + 1 } }), "company domain evidence changed — work-email authorization must be re-verified")}>
              Change company domain evidence
            </button>
            <button type="button" className={btnSmall} onClick={() => act((s) => ({ ...s, demo: { ...s.demo, priceRevision: s.demo.priceRevision + 1 } }), `price policy revision #${state.demo.priceRevision + 1}`)}>
              Publish new test price revision
            </button>
            <button type="button" className={btnSmall} onClick={() => act((s) => ({ ...s, demo: { ...s.demo, failNextFinalize: true } }), "next paid action will fail and be reversed")}>
              Fail next charge
            </button>
            <button
              type="button"
              className={btnSmall}
              onClick={() => act((s) => reserveOnly(s, scope.payerId, quoteFixed(s, "INVITATION_SEND", `stuck:${s.nextId}`), "Stuck operation (simulated outage)"), "a reservation is stuck as pending — reconcile it in Credits")}
            >
              Create stuck pending charge
            </button>
          </div>
        </section>

        <section className="space-y-2">
          <h4 className="font-bold text-[#183638]">Clock</h4>
          <p>Hire Talent clock offset: {Math.round(state.demo.clockOffsetMs / DAY)} day(s). Used for interest and vacancy expiry.</p>
          <div className="flex flex-wrap gap-2">
            {[1, 7, 31].map((d) => (
              <button key={d} type="button" className={btnSmall} onClick={() => act((s) => ({ ...s, demo: { ...s.demo, clockOffsetMs: s.demo.clockOffsetMs + d * DAY } }), `clock advanced ${d} day(s)`)}>
                +{d} day{d > 1 ? "s" : ""}
              </button>
            ))}
            <button type="button" className={btnSmall} onClick={() => act((s) => ({ ...s, demo: { ...s.demo, clockOffsetMs: 0 } }), "clock reset")}>
              Reset clock
            </button>
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#e7d9b0] pt-3">
          <span>Records in this context: {Object.keys(scopedData(state, scope.contextId).vacancies).length} vacancies, {apps.length} applications.</span>
          <button type="button" className={btnSmallDanger} onClick={() => setConfirmReset(true)}>
            Reset all Hire Talent demo data
          </button>
        </section>
      </div>
      {confirmReset && (
        <ConfirmDialog
          title="Reset Hire Talent demo data?"
          confirmLabel="Reset"
          danger
          onClose={() => setConfirmReset(false)}
          onConfirm={() => {
            clearHireTalentData(accountKey);
            setConfirmReset(false);
          }}
        >
          <p>This deletes your hiring profile, contexts, vacancies, applicants, shortlists and mock credits stored for this account in this browser. Find a Job data is not touched. This can’t be undone.</p>
        </ConfirmDialog>
      )}
    </details>
  );
}
