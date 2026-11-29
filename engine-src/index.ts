/**
 * Cinematic presentation engine — public API.
 * Everything a presentation needs is exported from here; content never imports engine internals.
 */
import * as THREE from 'three';
export { THREE };
export type * from './types';

// runtime
export { createPresentation, type PresentationConfig } from './shell/boot';
export { Deck } from './deck/Deck';
export { Gfx, type RT, type Pass, type TargetOptions } from './gfx/Gfx';
export { PostFX, type GradeOptions } from './gfx/post';
export { QuadCompositor, squareToQuadInverse } from './gfx/homography';
export { MipCopy, SoftMask, shared } from './gfx/helpers';
export { HASH, NOISE, COLOR, HEADER_FS, FULLSCREEN_VS, AA } from './gfx/glsl';

// view & type
export { View } from './view/View';
export { Layer2D, Quad } from './view/Layer2D';
export { SharedDrawing } from './view/SharedDrawing';
export { TypeEngine, TextBlock, type TextOptions, type Glyph, type GlyphMod, type GlyphFn, type RevealStyle } from './type/TextBlock';
export * as spatial from './type/spatial';
export { loadFonts, cssFont, fontFallback, type FontTable, type FontFile } from './type/fonts';

// time
export { createBeatState, stepBeats, seekBeats } from './timeline/BeatState';
export { Cues, typed, erased, script } from './timeline/cues';
export * from './core/math';
export { ease, stagger } from './core/easing';
export { rng, hash1, noise1 } from './core/random';
export { monotone, hermite } from './core/spline';

// camera
export { Rail, handheld, applyPose, type CamKey, type CamPose } from './camera/Rail';
export * as framing from './camera/framing';
export { CameraTrack, CameraGuard, type TrackDef, type TrackKey, type GuardOptions } from './camera/CameraTrack';

// transitions
export * as transitions from './transitions/index';
export { transitionLibrary } from './transitions/index';

// toolkit
export { litMaterial, setClip, defaultLight, ENV_GLSL, type LitOptions } from './toolkit/materials';
export { surfaceMaterial, metalMaterial, plasticMaterial, paperMaterial, screenMaterial, glassMaterial, ScreenRefraction, type SurfaceOptions, type GlassOptions } from './toolkit/surfaces';
export { ContactShadows } from './toolkit/contact';
export { InstancedField } from './toolkit/instancing';
export * as geometry from './toolkit/geometry';
export { PlanarReflection, REFLECT_GLSL, reflectUniforms } from './toolkit/reflection';
export { MotionBlur, DepthComposite } from './toolkit/passes';
export { LIGHTING, FOG, SKY, SDF, CAMERA_RAY, DEPTH } from './toolkit/shading';
export { DEFORMERS, deformChunk } from './toolkit/deform';
export * as dataviz from './toolkit/dataviz';

// audio
export { AudioDirector, Bed, type AudioDesign, type AudioKit, type HitDef, type BedFactory, type TransitionSound } from './audio/AudioDirector';
export { Bank, type BankEntry } from './audio/Bank';
export { Mixer, PadVoice } from './audio/Mixer';
export * as dsp from './audio/dsp';
export { soundPack, mergeDesigns, type SoundPackOptions } from './audio/presets';
export * as music from './core/music';
export { qa, motion, audioRandom, seeded } from './core/qa';

declare const __ENGINE_VERSION__: string;
/** V2: engine version string */
export const VERSION: string = __ENGINE_VERSION__;
