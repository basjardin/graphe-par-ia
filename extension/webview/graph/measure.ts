// Largeur réelle d'un texte avec la police du panneau (repli hors navigateur : estimation).
let ctx: CanvasRenderingContext2D | null | undefined;

const family = (): string => (typeof document === 'undefined' ? 'sans-serif' : getComputedStyle(document.body).fontFamily);
export const zoneFont = (): string => `600 12px ${family()}`;
export const edgeFont = (): string => `11px ${family()}`;

export function textWidth(text: string, font: string, fallback: number): number {
  if (ctx === undefined) ctx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  if (!ctx) return text.length * fallback;
  ctx.font = font;
  return ctx.measureText(text).width;
}
