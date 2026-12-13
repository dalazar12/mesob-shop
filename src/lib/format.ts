export const etb = (n: number) =>
  new Intl.NumberFormat("en-ET", { style: "currency", currency: "ETB", maximumFractionDigits: 0 }).format(n);

export const SUB_CITIES = [
  "Addis Ketema", "Akaky Kaliti", "Arada", "Bole", "Gullele", "Kirkos",
  "Kolfe Keranio", "Lideta", "Nifas Silk-Lafto", "Yeka", "Lemi Kura",
];

/** Accepts 0911..., 911..., +251911... Returns +2519XXXXXXXX or null. */
export function normalizePhone(input: string): string | null {
  const s = input.replace(/[\s-]/g, "");
  const m = s.match(/^(?:\+251|251|0)?([79]\d{8})$/);
  return m ? `+251${m[1]}` : null;
}

export const when = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Addis_Ababa" }).format(new Date(date));
