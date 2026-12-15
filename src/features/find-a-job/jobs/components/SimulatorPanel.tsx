"use client";

import { useState } from "react";
import { btnSecondary } from "../../components/ui";
import { isLive } from "../services/discoveryService";
import {
  resetVacancySimulation,
  simulateInterest,
  simulateInvitation,
  simulateInvitationClock,
  simulateRepublish,
  simulateReportStatus,
  simulateStage,
  simulateVacancyStatus,
  simulateViewed,
} from "../services/hirerSimulator";
import type { ApplicationStage, CareerState, Vacancy } from "../types";
import { STAGE_LABELS } from "../utils/jobFormat";

interface SimulatorPanelProps {
  state: CareerState;
  vacancies: Vacancy[];
  now: number;
  commit: (updater: (s: CareerState) => CareerState) => void;
  notify: (message: string) => void;
}

/**
 * Demo-only controls standing in for hirer, scheduler and Trust & Safety
 * actions. Clearly labelled so nobody mistakes them for real backend events.
 */
export function SimulatorPanel({ state, vacancies, now, commit, notify }: SimulatorPanelProps) {
  const [open, setOpen] = useState(false);
  const apps = Object.values(state.applications);
  const [appId, setAppId] = useState("");
  const [vacancyId, setVacancyId] = useState("");
  const invs = Object.values(state.invitations).filter((i) => i.state === "PENDING");
  const reports = Object.values(state.reports).filter((r) => r.status !== "RESOLVED");

  const app = state.applications[appId] ?? apps[0];
  const vac = vacancies.find((v) => v.id === vacancyId) ?? vacancies.find((v) => v.status === "PUBLISHED");

  const run = (label: string, fn: (s: CareerState) => CareerState) => {
    try {
      commit(fn);
      notify(`Simulated: ${label}`);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Simulation failed.");
    }
  };
  const small = `${btnSecondary} px-2.5 py-1 text-xs`;
  const select = "w-full cursor-pointer rounded-[9px] border border-[#cbdad7] bg-white px-2 py-1.5 text-sm sm:w-auto sm:max-w-xs";

  return (
    <section className="rounded-2xl border-2 border-dashed border-[#d9c48a] bg-[#fffbf0]" aria-label="Simulation controls">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span>
          <span className="block text-sm font-bold text-[#7a5b12]">⚙ Demo simulation controls</span>
          <span className="block text-xs text-[#8a6d2a]">
            No backend is connected. Use these to act as the hirer or system and see how your side updates.
          </span>
        </span>
        <span aria-hidden="true" className="text-[#7a5b12]">
          {open ? "▲" : "▼"}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-[#f0dca8] px-4 py-4 text-sm">
          <div>
            <div className="mb-1.5 text-xs font-bold text-[#7a5b12]">Hirer actions on an application</div>
            {apps.length === 0 ? (
              <p className="text-xs text-[#8a6d2a]">Apply for a job first.</p>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Application" className={select} value={app?.id ?? ""} onChange={(e) => setAppId(e.target.value)}>
                  {apps.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.vacancySummary.title} ({a.state === "WITHDRAWN" ? "withdrawn" : STAGE_LABELS[a.stage]})
                    </option>
                  ))}
                </select>
                <button type="button" className={small} onClick={() => run("hirer viewed application", (s) => simulateViewed(s, app.id))}>
                  Mark viewed
                </button>
                {(["SHORTLISTED", "SELECTED", "HIRED", "REJECTED"] as ApplicationStage[]).map((st) => (
                  <button key={st} type="button" className={small} onClick={() => run(`stage → ${STAGE_LABELS[st]}`, (s) => simulateStage(s, app.id, st))}>
                    {STAGE_LABELS[st]}
                  </button>
                ))}
                <button type="button" className={small} onClick={() => run("hirer sent interest", (s) => simulateInterest(s, app.id))}>
                  Send interest
                </button>
              </div>
            )}
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-[#7a5b12]">Recruiter invitations</div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={small} onClick={() => run("new invitation received", simulateInvitation)}>
                Receive invitation
              </button>
              {invs.map((i) => (
                <span key={i.id} className="inline-flex flex-wrap items-center gap-1">
                  <span className="text-xs text-[#7a5b12]">{i.opportunityTitle}:</span>
                  <button type="button" className={small} onClick={() => run("invitation in last 24 h (reminder)", (s) => simulateInvitationClock(s, i.id, "reminder"))}>
                    T-24h
                  </button>
                  <button type="button" className={small} onClick={() => run("invitation expired", (s) => simulateInvitationClock(s, i.id, "expire"))}>
                    Expire
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-[#7a5b12]">Vacancy changes</div>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Vacancy" className={select} value={vac?.id ?? ""} onChange={(e) => setVacancyId(e.target.value)}>
                {vacancies
                  .filter((v) => v.status === "PUBLISHED" || v.status === "CLOSED")
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title} · {isLive(v, now) ? "live" : v.status.toLowerCase()} · rev {v.materialRevision}
                    </option>
                  ))}
              </select>
              {vac && (
                <>
                  <button
                    type="button"
                    className={small}
                    onClick={() => {
                      simulateRepublish(vac.id, vac.materialRevision);
                      notify("Simulated: hirer republished with a material change");
                    }}
                  >
                    Republish (material change)
                  </button>
                  <button
                    type="button"
                    className={small}
                    onClick={() => {
                      simulateVacancyStatus(vac.id, vac.status === "CLOSED" ? "PUBLISHED" : "CLOSED");
                      notify(`Simulated: vacancy ${vac.status === "CLOSED" ? "reopened" : "closed"}`);
                    }}
                  >
                    {vac.status === "CLOSED" ? "Reopen" : "Close"} vacancy
                  </button>
                </>
              )}
              <button
                type="button"
                className={small}
                onClick={() => {
                  resetVacancySimulation();
                  notify("Simulated vacancy changes reset");
                }}
              >
                Reset vacancies
              </button>
            </div>
          </div>

          {reports.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-bold text-[#7a5b12]">Trust &amp; Safety</div>
              <div className="flex flex-wrap gap-2">
                {reports.map((r) => (
                  <button key={r.id} type="button" className={small} onClick={() => run("report status advanced", (s) => simulateReportStatus(s, r.id))}>
                    Advance report #{r.id}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
