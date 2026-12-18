/** Friendly relative dates for invitations and requests ("2 days ago", "Expires tomorrow"). */

const DAY = 24 * 60 * 60 * 1000;

export function timeAgo(iso: string, now = Date.now()) {
  const days = Math.floor((now - Date.parse(iso)) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function startOfDay(time: number) {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** Counts calendar days, so an invitation sent today reads "Expires in 7 days". */
export function expiryLabel(iso: string, now = Date.now()) {
  const expires = Date.parse(iso);
  if (expires <= now) return "Expired";
  const days = Math.round((startOfDay(expires) - startOfDay(now)) / DAY);
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  return `Expires in ${days} days`;
}

/** True when an invitation has 2 days or less left, to highlight it. */
export function expiresSoon(iso: string, now = Date.now()) {
  const left = Date.parse(iso) - now;
  return left > 0 && left <= 2 * DAY;
}

export function monthYear(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}
