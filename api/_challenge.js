/* A challenge link carries its own data, since the app has no server storage:
   /vs/<base64url JSON>.<base64url JPEG of the challenger's tinted photo> */
const unb64u = s => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)));
};
export function parse(d){
  const [json, photo] = String(d || "").split(".");
  const c = JSON.parse(unb64u(json));
  return { ...c, photo: photo ? "data:image/jpeg;base64," + photo.replace(/-/g, "+").replace(/_/g, "/") : null };
}
const DAYS = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
const MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
/* "fredag 26. december kl. 19:00", in Copenhagen time */
export function when(t){
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
    .formatToParts(new Date(t)).map(x => [x.type, x.value]));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return `${DAYS[wd]} ${p.day}. ${MONTHS[+p.month - 1]} kl. ${p.hour}:${p.minute}`;
}
export const blurb = c => `Skal vi slås ${when(c.t)} og ${c.p.n}`;
