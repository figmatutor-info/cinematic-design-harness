export interface FontStyle {
  family: string;
  weight: number | string;
  style?: 'normal' | 'italic';
  /** family is a raw CSS stack (system fonts) */
  raw?: boolean;
}

export type FontTable = Record<string, FontStyle>;

/** V2: families tried after the primary family, per glyph (e.g. ['Pretendard'] for Hangul). Empty = V1. */
export const fontFallback: string[] = [];
export const cssFont = (f: FontStyle, px: number) =>
  `${f.style ?? 'normal'} ${f.weight} ${px}px ${f.raw ? f.family : `"${f.family}", ${fontFallback.map((x) => `"${x}", `).join('')}Arial, sans-serif`}`;

export interface FontFile {
  family: string;
  url: string;
  descriptors?: FontFaceDescriptors;
}

/** Load font files (data URLs or paths). Failures are logged, never fatal. */
export async function loadFonts(files: FontFile[]) {
  await Promise.all(
    files.map(async (f) => {
      try {
        const face = new FontFace(f.family, `url(${f.url})`, f.descriptors ?? {});
        await face.load();
        document.fonts.add(face);
      } catch (e) {
        console.warn('font failed', f.family, (e as Error).message);
      }
    }),
  );
}
