/**
 * Resume download helpers (no dependencies).
 * - PDF: renders a print-ready HTML document in a hidden iframe and opens the
 *   browser print dialog, where the user picks "Save as PDF".
 * - TXT: plain-text, ATS-friendly download.
 */

import type { ResumeData } from "../types";

function fileBaseName(resume: ResumeData): string {
  const base = (resume.fullName || "JOBSIN360").trim().replace(/[^\p{L}\p{N}]+/gu, "_");
  return `${base || "JOBSIN360"}_Resume`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function resumeToText(resume: ResumeData): string {
  const lines: string[] = [];
  lines.push(resume.fullName.toUpperCase() || "YOUR NAME");
  if (resume.headline) lines.push(resume.headline);
  const contact = [resume.location, resume.phone, resume.email].filter(Boolean).join(" | ");
  if (contact) lines.push(contact);
  lines.push("", "PROFESSIONAL SUMMARY", resume.summary || "-");
  if (resume.skills.length) lines.push("", "KEY SKILLS", resume.skills.join(", "));
  if (resume.experience.length) {
    lines.push("", "EXPERIENCE");
    resume.experience.forEach((exp) => {
      lines.push(`${exp.title} — ${exp.organization} (${exp.period})`);
      exp.bullets.forEach((b) => lines.push(`  • ${b}`));
    });
  }
  if (resume.education) lines.push("", "EDUCATION", resume.education);
  if (resume.careerObjective) lines.push("", "JOB PREFERENCES", resume.careerObjective);
  return lines.join("\n");
}

export function downloadResumeText(resume: ResumeData): void {
  const blob = new Blob([resumeToText(resume)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileBaseName(resume)}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function resumeToHtml(resume: ResumeData): string {
  const e = escapeHtml;
  const contact = [resume.location, resume.phone, resume.email].filter(Boolean).map(e).join(" &nbsp;|&nbsp; ");
  const experience = resume.experience
    .map(
      (exp) => `
      <div class="exp">
        <div class="exp-head"><b>${e(exp.title)}</b> — ${e(exp.organization)}<span>${e(exp.period)}</span></div>
        <ul>${exp.bullets.map((b) => `<li>${e(b)}</li>`).join("")}</ul>
      </div>`
    )
    .join("");
  const photo = resume.photoDataUrl.startsWith("data:image/")
    ? `<img src="${resume.photoDataUrl}" alt="" />`
    : "";

  return `<!DOCTYPE html><html><head><meta charset="utf-8" />
<title>${e(fileBaseName(resume))}</title>
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #183638; font-size: 11pt; line-height: 1.45; margin: 0; }
  header { display: flex; gap: 16px; align-items: center; border-bottom: 2px solid #176b5b; padding-bottom: 10px; }
  header img { width: 72px; height: 72px; border-radius: 10px; object-fit: cover; }
  h1 { margin: 0; font-size: 20pt; }
  .headline { color: #176b5b; font-weight: 600; }
  .contact { color: #4b6360; font-size: 9.5pt; margin-top: 2px; }
  h2 { font-size: 10pt; letter-spacing: .08em; text-transform: uppercase; color: #176b5b; margin: 16px 0 6px; }
  .skills span { display: inline-block; border: 1px solid #cbdad7; border-radius: 4px; padding: 1px 6px; margin: 0 4px 4px 0; font-size: 9.5pt; }
  .exp-head { display: flex; justify-content: space-between; gap: 8px; }
  .exp-head span { color: #4b6360; font-size: 9.5pt; }
  ul { margin: 4px 0 0 18px; padding: 0; }
  p { margin: 0; }
</style></head><body>
  <header>${photo}<div>
    <h1>${e(resume.fullName || "Your Name")}</h1>
    <div class="headline">${e(resume.headline)}</div>
    <div class="contact">${contact}</div>
  </div></header>
  <h2>Professional Summary</h2><p>${e(resume.summary)}</p>
  ${resume.skills.length ? `<h2>Key Skills</h2><div class="skills">${resume.skills.map((s) => `<span>${e(s)}</span>`).join("")}</div>` : ""}
  ${experience ? `<h2>Experience</h2>${experience}` : ""}
  ${resume.education ? `<h2>Education</h2><p>${e(resume.education)}</p>` : ""}
  ${resume.careerObjective ? `<h2>Job Preferences</h2><p>${e(resume.careerObjective)}</p>` : ""}
</body></html>`;
}

/** Opens the print dialog for the resume (choose "Save as PDF"). */
export function printResumeAsPdf(resume: ResumeData): void {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const cleanup = () => window.setTimeout(() => iframe.remove(), 500);
  iframe.onload = () => {
    const win = iframe.contentWindow;
    if (!win) return cleanup();
    win.addEventListener("afterprint", cleanup, { once: true });
    win.focus();
    win.print();
    // Fallback cleanup for browsers that never fire afterprint.
    window.setTimeout(() => iframe.isConnected && iframe.remove(), 60_000);
  };
  iframe.srcdoc = resumeToHtml(resume);
}
