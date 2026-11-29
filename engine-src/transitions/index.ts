import type { TransitionDef } from '../types';
import { fade, portalIn, portalOut } from './builtin';
import { fold } from './fold';
import { wash } from './wash';
import { flaps } from './flaps';
import { slam } from './slam';
import { daybreak } from './daybreak';
import { line } from './line';
import { tear } from './tear';

export { fade, portalIn, portalOut, fold, wash, flaps, slam, daybreak, line, tear };

/** The full library with default timings, keyed by the names scenes use in `enterWith`. */
export const transitionLibrary = (): Record<string, TransitionDef> => ({
  fade,
  portal: portalIn(4.6),
  'portal-in': portalIn(4),
  'portal-out': portalOut(3),
  fold: fold(),
  wash: wash(),
  flaps: flaps(),
  slam: slam(),
  daybreak: daybreak(),
  line: line(),
  tear: tear(),
});
