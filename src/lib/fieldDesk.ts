export const ULTRAFLEX = "small_business_fast_working_capital";
export const EZ_TERM = "small_business_ez_term";
export type FieldVisit = {
  contact_id?: string; city?: string | null; submitted_at?: string | null; milestone?: string; room_text?: string | null;
  id: string; prospect_id: string; business_name: string; contact_name: string;
  program_key: string; amount: number; goal: string; locale: "en" | "es";
  created_at: string; linked: boolean; status: "awaiting_applicant" | "linked" | "archived";
  application_url: string; prospect_url: string; follow_up_at: string | null;
  progress: { stage?: string; saved_steps?: string[]; next_step?: string };
};
export const programName = (key: string) => key === EZ_TERM ? "EZ Term Loan" : "UltraFlex";
export const visitAction = (visit: FieldVisit) => visit.milestone || (visit.status === "archived" ? "Staff review needed"
  : !visit.linked ? "Applicant handoff"
  : visit.progress.stage === "submitted" ? "With the review team" : "Application in progress");

/** Only same-brand, credential-free applicant entry links returned by our API. */
export function safeApplicationUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !["qualifiedcommercial.com", "www.qualifiedcommercial.com"].includes(url.hostname)
      || url.username || url.password || url.port
      || !/^\/(es\/)?(ultraflex|small-business-loans\/ez-term-loan)$/.test(url.pathname)
      || [...url.searchParams.keys()].some(key => key !== "field")
      || !/^[0-9a-f-]{36}$/i.test(url.searchParams.get("field") || "") || url.hash !== "#apply") return null;
    return url.href;
  } catch { return null; }
}
