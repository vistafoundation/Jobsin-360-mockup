import { redirect } from "next/navigation";

export default function OrganizationPage() {
  redirect("/?space=individual");
}
