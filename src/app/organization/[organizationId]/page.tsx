import { JobsinAuthApp } from "@/components/JobsinAuthApp";

export const metadata = { title: "Organization workspace | JOBSIN-360" };

export default async function WorkspacePage({ params, searchParams }: { params: Promise<{ organizationId: string }>; searchParams: Promise<{ tab?: string }> }) {
  const [{ organizationId }, { tab }] = await Promise.all([params, searchParams]);
  return <JobsinAuthApp key={organizationId + ":" + (tab ?? "")} initialOrganization={organizationId} initialTab={tab} returnToIndividual />;
}