# 08 · Accessibility and flash safety

- **Flashes (WCAG 2.3.1):** no more than three general flashes or three red flashes in any one-second period. A flash is
  a pair of opposing luminance changes of ≥ 10% of maximum relative luminance where the darker state is below 0.80,
  over a combined area larger than ~10% of the frame. Check dense sequences: `metrics.py frames --fps 30`.
- **Reduced motion:** the engine sets `E.motion.reduced` from `prefers-reduced-motion` or `?reduce`; handheld is 0. Scenes
  should also shorten or soften large camera moves and shakes when `E.motion.reduced` is true.
- **Contrast:** body text ≥ 4.5:1, large text ≥ 3:1 against what is behind it (including bloom and grain).
- **Colour is never the only carrier** of meaning: pair the accent with shape, position or words.
- **Reading time:** each readable line holds ≥ 1.2 s after it completes; captions inside the design frame (layout
  warnings in the self-test flag text outside 1920×1080).
- **Sound:** information carried only by sound needs a visual counterpart (the presentation must work muted).
- Controls (built in): keyboard navigation, pause, mute, help.
