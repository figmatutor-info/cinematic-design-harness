
  /* ═══ 99 · CONFIG (opening prototype): one scene, ~9 s of autoplay; the cursor waits for the first press ═══ */
  return {
    title: 'From Ink to Intelligence — look development',
    loadingText: 'From Ink to Intelligence',
    scenes: [punchScene, castScene, lineScene, formeScene, fieldScene],
    fonts: { gar: { family: 'EB Garamond', weight: 400 }, garI: { family: 'EB Garamond', weight: 400, style: 'italic' }, gar5: { family: 'EB Garamond', weight: 500 }, jmono: { family: 'JetBrains Mono', weight: 400 } },
    fontFiles: [
      { family: 'EB Garamond', url: 'data:font/woff2;base64,' + FONTDATA.gar, descriptors: { weight: '400', style: 'normal' } },
      { family: 'EB Garamond', url: 'data:font/woff2;base64,' + FONTDATA.garI, descriptors: { weight: '400', style: 'italic' } },
      { family: 'EB Garamond', url: 'data:font/woff2;base64,' + FONTDATA.gar5, descriptors: { weight: '500', style: 'normal' } },
      { family: 'JetBrains Mono', url: 'data:font/woff2;base64,' + FONTDATA.mono, descriptors: { weight: '400', style: 'normal' } },
    ],
    audio: AUDIO,
  };
};
