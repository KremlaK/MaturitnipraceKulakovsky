// Sdílené třídy formulářů a drobné pomocné funkce pro UI
export const fieldClass =
  'w-full h-10 px-2 bg-white text-ink border border-[#aaa] focus:outline-none focus:border-accent';
export const labelClass = 'block text-sm font-bold mb-1';
export const primaryButton =
  'w-full h-10 bg-accent text-white font-bold hover:bg-[#155bb0] disabled:opacity-60';
export const buttonClass = 'px-4 py-2 bg-accent text-white font-bold hover:bg-[#155bb0] disabled:opacity-60';
export const secondaryButton = 'px-4 py-2 bg-[#e0e0e0] text-ink border border-[#aaa] hover:bg-[#d0d0d0]';

/** Jednoduchý odhad síly hesla 0–4 (délka a různorodost znaků). */
export function passwordStrength(pw: string) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  if (pw.length < 8) score = Math.min(score, 1);
  return score;
}

/** Nominatim vrací dlouhé adresy – pro pumpu stačí první části („Orlen, Hradecká, Brno“). */
export function shortPlaceName(name: string) {
  return name.split(',').map((p) => p.trim()).filter(Boolean).slice(0, 3).join(', ');
}

/** Datum ve tvaru YYYY-MM-DD v místním čase (pro <input type="date">). Bez argumentu = dnes. */
export function toDateInput(value?: string | Date) {
  const d = value ? new Date(value) : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
