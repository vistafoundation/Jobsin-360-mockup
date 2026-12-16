"use client";
import { useState } from "react";
import { OrgStep1View, OrgStep2View, OrgStep3View } from "@/components/OnboardingAndPreview";
import type { DemoAccount, OrganizationData } from "@/types/auth";

export function Registration({ onSave, onCancel }: {
  onSave: (org: OrganizationData) => void; onCancel: () => void;
}) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<OrganizationData>({ company: "", type: "", industry: "", city: "", size: "", role: "", authorized: false });
  const [error, setError] = useState("");
  function change(patch: Partial<DemoAccount>) {
    setError(""); setData(prev => ({ ...prev, ...patch }));
  }
  return <section>
    <small>Registration · Step {step} of 3</small>
    <h2>{["Company details", "Organization goals", "Confirm your association"][step - 1]}</h2>
    {step === 1 && <OrgStep1View account={data} onChange={change} onBack={onCancel} onNext={() => {
      if ([data.company, data.type, data.industry, data.city, data.size].every(value => value.trim())) setStep(2);
      else setError("Complete the company details to continue.");
    }} />}
    {step === 2 && <OrgStep2View account={data} onBack={() => setStep(1)} onNext={() => setStep(3)}
      onToggleGoal={goal => { const goals = data.orggoals ?? []; change({ orggoals: goals.includes(goal) ? goals.filter(g => g !== goal) : [...goals, goal] }); }} />}
    {step === 3 && <OrgStep3View account={data} onChange={change} onBack={() => setStep(2)} onCreate={() => {
      if (data.role === "Employee") return setError("Use Join organization to request employee access.");
      if (!data.role || !data.authorized) return setError("Select your role and confirm your authority to register.");
      if (data.workemail && !/^\S+@\S+\.\S+$/.test(data.workemail)) return setError("Enter a valid work email.");
      onSave({ ...data, company: data.company.trim() });
    }} />}
    {error && <p role="alert">{error}</p>}
  </section>;
}