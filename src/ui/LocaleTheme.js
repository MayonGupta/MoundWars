/**
 * File: src/ui/LocaleTheme.js
 * Marking Criterion Alignment: 4. Multimedia & UI/UX Integration (20%)
 * Student-Authored Logic: Bilingual theme schema (en-GB / hi-IN), cultural palette token design (Durham Palatinate Purple/Cyan vs. Saffron/Marigold Gold/Sindoor Crimson), universal safety-colour invariant, and locale-aware number formatting (Intl.NumberFormat).
 * AI-Assisted Sections: Tagged flat blocks for AI-drafted English UI copy and the Hindi Devanagari strings dictionary (Google Gemini / GitHub Copilot).
 */
// Cultural theme tokens decouple visual/audio presentation from core state; Beacon health keeps universal green-to-red safety cues.
export const LOCALE_THEMES = {
  'en-GB': {
    code: 'en-GB',
    shortLabel: 'EN',
    nativeName: 'English (UK)',
    numberLocale: 'en-GB',
    zombiePalettes: {
      walker: {
        skin: 0x6b8e78,
        coat: 0x262936,
        trim: 0x9333ea,
        pants: 0x181a22,
        eye: 0x38bdf8,
        crystal: null,
        scale: 1.0,
        headwear: 'cap'
      },
      runner: {
        skin: 0x769984,
        coat: 0x1f2430,
        trim: 0x38bdf8,
        pants: 0x13161f,
        eye: 0x7dd3fc,
        crystal: null,
        scale: 1.0,
        headwear: 'hood'
      },
      brute: {
        skin: 0x5c7a69,
        coat: 0x232030,
        trim: 0xa855f7,
        pants: 0x161420,
        eye: 0xe879f9,
        crystal: 0xc084fc,
        scale: 1.45,
        headwear: 'helm'
      }
    },
    colors: {
      accentHex: 0xa855f7,
      secondaryHex: 0x38bdf8,
      shockwaveArcHex: 0xe879f9,
      shockwaveRingHex: 0x38bdf8,
      orbCoreHex: 0x38bdf8,
      orbShellHex: 0xd946ef,
      cssAccent: '#a855f7',
      cssEnergy: '#38bdf8',
      cssPulse: '#d946ef',
      cssShockwave: '#a855f7',
      cssPulseReady: '#f0abfc',
      cssPoints: '#fbbf24'
    },
    strings: {
      gameTitle: 'MOUND WARS',
      gameSubtitle: 'THE MOUND AT JOSEPHINE BUTLER COLLEGE, DURHAM',
      // --- BEGIN AI GENERATED: GitHub Copilot ---
      aboutTitle: 'Defend the Beacon from Waves of Zombies.',
      backstory:
        'You are guarding the summit of The Mound at Josephine Butler College in Durham. Waves of zombies climb the steep slope to destroy the Beacon at the top. Blast them back down the hill, collect glowing Orbs to recharge your Blaster, and survive all 3 waves.',
      startBtn: 'START GAME',
      slideTitles: ['Backstory & Mission', 'Zombie Types', 'Weapons & Abilities', 'Controls Guide'],
      previousSlide: '← Previous',
      nextSlide: 'Next →',
      slideAria: (slide) => `Slide ${slide} of 4`,
      coreControls: [
        { action: 'Move', key: 'WASD' },
        { action: 'Aim Camera', key: 'Mouse' },
        { action: 'Blaster', key: 'Left Click' },
        { action: 'Shockwave', key: 'Space' },
        { action: 'Pause, Settings & Guide', key: 'P' }
      ],
      upgradeGuideTitle: 'Inter-Wave Upgrades',
      upgradeGuideDescription: 'Spend earned points between waves to improve Blaster power, Energy capacity, or Beacon integrity.',
      controlsToggleBtn: 'CONTROLS',
      weaponsGuideTitle: '⚔️ Zombies & Weapons Guide',
      hudGuideTitle: '🧭 HUD & Symbols Legend',
      weaponsTitle: 'Your Weapons',
      blasterTitle: 'Pulse Blaster (Left Click)',
      blasterDescription:
        'Fires high-energy bolts to damage and knock back zombies. Walk over glowing Summit Orbs to recharge Blaster Energy.',
      shockwaveTitle: 'Shockwave Pulse (Space)',
      shockwaveDescription:
        'Unleashes a radial blast that pushes back nearby zombies and buys breathing room when surrounded.',
      zombieGuide: {
        walker: {
          title: 'Walker',
          description: 'Steady speed and moderate health. Climbs in groups directly towards the Beacon.',
          symbol: '▲'
        },
        runner: {
          title: 'Sprinter',
          description: 'Fast and agile with lower health; rushes up the slope quickly if ignored.',
          symbol: '⚡'
        },
        brute: {
          title: 'Brute',
          description: 'Heavily armoured, slow-moving, and high-health; absorbs Blaster fire and deals high Beacon damage.',
          symbol: '🛡️'
        }
      },
      zombieTypesTitle: 'The 3 Zombie Types',
      hudLegend: [
        { symbol: '🏛️', title: 'Beacon Integrity', description: 'Beacon health. At 0%, the zombies win.' },
        { symbol: '🌊', title: 'Wave Counter', description: 'Current wave and remaining zombies.' },
        { symbol: '⚡', title: 'Blaster Energy', description: 'Energy available to fire; collect Orbs to recharge.' },
        { symbol: '💥', title: 'Shockwave Gauge', description: 'Charge progress; READY means it can be used.' },
        { symbol: '⌖', title: 'Reticle Arcs & Chevron', description: 'Left arc: Blaster Energy. Right arc: Shockwave. Edge chevron: nearby threat.' }
      ],
      menuLanguage: 'Language & Cultural Theme',
      cognitiveSupport: 'Cognitive Support',
      fovealReticleCues: 'Foveal Reticle Cues',
      contextualHints: 'Contextual Hints',
      settingOn: 'ON',
      settingOff: 'OFF',
      restartIntro: 'RESTART TO INTRO',
      hintText: {
        lowEnergy: 'Low Blaster Energy — walk over glowing Summit Orbs to recharge!',
        shockwave: 'Zombies swarming the summit! Press [SPACE] to unleash Shockwave.',
        brute: 'Heavy Brute [🛡️] approaching — focus sustained Blaster shots!'
      },
      // --- END AI GENERATED ---
      menuMusic: 'MENU MUSIC',
      musicToggleOn: 'MUSIC: ON',
      musicToggleOff: 'MUSIC: OFF',
      waveLabel: (wave, max) => `WAVE ${wave}/${max}`,
      leftLabel: (count) => `${count} LEFT`,
      pauseBtn: 'PAUSE [P]',
      devBtn: (mode) => `DEV: ${mode} [V]`,
      ready: 'READY',
      points: 'POINTS',
      vitalBeacon: 'BEACON',
      vitalBlaster: 'BLASTER',
      vitalShockwave: 'SHOCKWAVE',
      beaconIntegrity: 'Beacon Integrity',
      blasterEnergy: 'Blaster Energy',
      shockwave: 'Shockwave',
      pausedTitle: 'GAME PAUSED',
      menuLanguage: 'LANGUAGE & THEME',
      menuControls: 'GAME CONTROLS',
      menuBack: '← BACK TO MENU',
      resume: 'RESUME GAME',
      restart: 'RESTART',
      waveCleared: (wave) => `WAVE ${wave} CLEARED`,
      nextWave: 'NEXT WAVE →',
      powerUp: 'POWER-UP',
      levelTag: (level, max) => `LV. ${level} / ${max}`,
      maxTag: 'MAX',
      fullHpTag: 'FULL HP',
      ptsTag: (cost) => `${cost} PTS`,
      upgrades: {
        1: { title: 'Fire Rate', stat: '+25% Fire Speed' },
        2: { title: 'Damage', stat: '+20 Shot Damage' },
        // --- BEGIN AI GENERATED: GitHub Copilot ---
        4: { title: 'Max Energy', stat: '+15 Max Energy' },
        // --- END AI GENERATED ---
        3: { title: 'Beacon Repair', stat: '+30% Beacon HP' }
      },
      controls: [
        { action: 'Move around the summit', key: 'W A S D' },
        { action: 'Aim the camera', key: 'Mouse' },
        { action: 'Fire Pulse Blaster', key: 'Left Click' },
        { action: 'Unleash Shockwave', key: 'Space' },
        { action: 'Pause, Cognitive Settings & Guide', key: 'P' }
      ],
      // --- BEGIN AI GENERATED: GitHub Copilot ---
      victoryTitle: 'VICTORY',
      defeatTitle: 'DEFEAT',
      victoryMessage: 'Congratulations — you defended The Mound and saved Durham!',
      defeatMessage: 'Better luck next time — the zombies overwhelmed the Beacon.',
      endStats: (wavesSurvived, maxWaves, totalKills) =>
        `Waves Survived: ${wavesSurvived} / ${maxWaves}  •  Zombies Eliminated: ${totalKills}`,
      playAgain: 'PLAY AGAIN',
      endRestart: 'RESTART',
      // --- END AI GENERATED ---
      gameGuide: 'GAME GUIDE',
      guideTabs: { controls: 'Controls', zombies: 'Zombie Types', weapons: 'Weapons' },
      backToPause: '← Back to Pause Menu'
    }
  },
  'hi-IN': {
    code: 'hi-IN',
    shortLabel: 'हिं',
    nativeName: 'हिन्दी (भारत)',
    numberLocale: 'en-IN',
    zombiePalettes: {
      walker: {
        skin: 0x8c7b46,
        coat: 0x2e2a5e,
        trim: 0xf97316,
        pants: 0x3b2820,
        eye: 0xfacc15,
        crystal: null,
        scale: 1.0,
        headwear: 'pagri'
      },
      runner: {
        skin: 0x99844d,
        coat: 0x6e2135,
        trim: 0xfacc15,
        pants: 0x2d1e18,
        eye: 0xfef08a,
        crystal: null,
        scale: 1.0,
        headwear: 'pagri'
      },
      brute: {
        skin: 0x7d6b3d,
        coat: 0x26234a,
        trim: 0xf97316,
        pants: 0x291d18,
        eye: 0xfb923c,
        crystal: 0xfacc15,
        scale: 1.45,
        headwear: 'pagri'
      }
    },
    colors: {
      accentHex: 0xf97316,
      secondaryHex: 0xfacc15,
      shockwaveArcHex: 0xfb923c,
      shockwaveRingHex: 0xfde047,
      orbCoreHex: 0xfacc15,
      orbShellHex: 0xf97316,
      // High-contrast Indian cultural palette: Bright Marigold (#fbbf24) Blaster Energy vs. Sindoor Crimson (#ef4444) Shockwave.
      cssAccent: '#f97316',
      cssEnergy: '#fbbf24',
      cssPulse: '#ef4444',
      cssShockwave: '#ef4444',
      cssPulseReady: '#fde047',
      cssPoints: '#2dd4bf'
    },
    // --- BEGIN AI GENERATED: Google Gemini / GitHub Copilot ---
    strings: {
      gameTitle: 'माउंड वॉर्स',
      gameSubtitle: 'जोसेफिन बटलर कॉलेज, डरहम में द माउंड',
      aboutTitle: 'ज़ॉम्बी की लहरों से बीकन की रक्षा करें।',
      backstory:
        'आप डरहम के जोसेफिन बटलर कॉलेज स्थित "द माउंड" के शिखर की रक्षा कर रहे हैं। ज़ॉम्बी की लहरें ऊपर लगे बीकन को नष्ट करने के लिए खड़ी ढलान चढ़ती हैं। उन्हें वापस नीचे धकेलें, ब्लास्टर रिचार्ज करने के लिए चमकते गोले इकट्ठा करें, और सभी 3 लहरों में जीवित रहें।',
      startBtn: 'खेल शुरू करें',
      slideTitles: ['कहानी और लक्ष्य', 'ज़ॉम्बी के प्रकार', 'हथियार और क्षमताएँ', 'नियंत्रण गाइड'],
      previousSlide: '← पिछला',
      nextSlide: 'अगला →',
      slideAria: (slide) => `स्लाइड ${slide} / 4`,
      coreControls: [
        { action: 'चलें', key: 'WASD' },
        { action: 'कैमरा निशाना', key: 'Mouse' },
        { action: 'ब्लास्टर', key: 'Left Click' },
        { action: 'शॉकवेव', key: 'Space' },
        { action: 'रोकें, सेटिंग्स और गाइड', key: 'P' }
      ],
      upgradeGuideTitle: 'लहर के बीच अपग्रेड',
      upgradeGuideDescription: 'लहरों के बीच मिले अंक ब्लास्टर की शक्ति, ऊर्जा क्षमता या बीकन की मजबूती बढ़ाने पर खर्च करें।',
      controlsToggleBtn: 'कंट्रोल्स',
      weaponsGuideTitle: '⚔️ ज़ॉम्बी और हथियार गाइड',
      hudGuideTitle: '🧭 HUD और प्रतीक जानकारी',
      weaponsTitle: 'आपके हथियार',
      blasterTitle: 'पल्स ब्लास्टर (बायाँ क्लिक)',
      blasterDescription:
        'ऊर्जा बोल्ट से ज़ॉम्बी को नुकसान पहुँचाएँ और पीछे धकेलें। ब्लास्टर ऊर्जा भरने के लिए चमकते ऑर्ब पर चलें।',
      shockwaveTitle: 'शॉकवेव पल्स (स्पेस)',
      shockwaveDescription:
        'गोलाकार धमाका पास के ज़ॉम्बी को पीछे धकेलता है और घिरने पर समय देता है।',
      zombieGuide: {
        walker: {
          title: 'वॉकर',
          description: 'स्थिर गति और मध्यम स्वास्थ्य। समूह में सीधे बीकन की ओर चढ़ता है।',
          symbol: '▲'
        },
        runner: {
          title: 'धावक ज़ॉम्बी',
          description: 'तेज़ और फुर्तीला, पर कम स्वास्थ्य; अनदेखा करने पर तेजी से शिखर तक पहुँचता है।',
          symbol: '⚡'
        },
        brute: {
          title: 'भारी ज़ॉम्बी',
          description: 'भारी कवच और अधिक स्वास्थ्य वाला धीमा ज़ॉम्बी; ब्लास्टर वार सहता और बीकन को भारी नुकसान देता है।',
          symbol: '🛡️'
        }
      },
      zombieTypesTitle: 'ज़ॉम्बी के 3 प्रकार',
      hudLegend: [
        { symbol: '🏛️', title: 'बीकन सुरक्षा', description: 'बीकन की शक्ति। 0% पर ज़ॉम्बी जीतते हैं।' },
        { symbol: '🌊', title: 'लहर गिनती', description: 'मौजूदा लहर और बचे हुए ज़ॉम्बी।' },
        { symbol: '⚡', title: 'ब्लास्टर ऊर्जा', description: 'फायर करने की ऊर्जा; ऑर्ब से इसे भरें।' },
        { symbol: '💥', title: 'शॉकवेव चार्ज', description: 'चार्ज की स्थिति; तैयार होने पर READY दिखता है।' },
        { symbol: '⌖', title: 'रेटिकल संकेत', description: 'बायाँ चाप: ब्लास्टर ऊर्जा। दायाँ: शॉकवेव। किनारे का संकेत: पास का खतरा।' }
      ],
      menuLanguage: 'भाषा और सांस्कृतिक थीम',
      cognitiveSupport: 'संज्ञानात्मक सहायता',
      fovealReticleCues: 'फोकस रेटिकल संकेत',
      contextualHints: 'संदर्भ सुझाव',
      settingOn: 'चालू',
      settingOff: 'बंद',
      restartIntro: 'प्रारंभ स्क्रीन पर लौटें',
      hintText: {
        lowEnergy: 'ब्लास्टर ऊर्जा कम है — रीचार्ज करने के लिए चमकते ऑर्ब उठाएँ!',
        shockwave: 'ज़ॉम्बी चोटी के करीब हैं! शॉकवेव के लिए [SPACE] दबाएँ।',
        brute: 'भारी ज़ॉम्बी [🛡️] आ रहा है — लगातार ब्लास्टर से वार करें!'
      },
      menuMusic: 'मेनू संगीत',
      musicToggleOn: 'संगीत: चालू',
      musicToggleOff: 'संगीत: बंद',
      waveLabel: (wave, max) => `लहर ${wave}/${max}`,
      leftLabel: (count) => `${count} बाकी`,
      pauseBtn: 'विराम [P]',
      devBtn: (mode) => `कैमरा: ${mode === 'FPS' ? 'प्रथम' : 'ऊपर'} [V]`,
      ready: 'तैयार',
      points: 'पॉइंट्स',
      vitalBeacon: 'बीकन',
      vitalBlaster: 'ब्लास्टर',
      vitalShockwave: 'शॉकवेव',
      beaconIntegrity: 'बीकन की शक्ति',
      blasterEnergy: 'ब्लास्टर ऊर्जा',
      shockwave: 'शॉकवेव',
      pausedTitle: 'खेल रुका हुआ है',
      menuLanguage: 'भाषा और थीम',
      menuControls: 'कंट्रोल्स देखें',
      menuBack: '← वापस मेनू',
      resume: 'खेल जारी रखें',
      restart: 'फिर से शुरू करें',
      waveCleared: (wave) => `लहर ${wave} पूरी हुई`,
      nextWave: 'अगली लहर →',
      powerUp: 'पावर-अप',
      levelTag: (level, max) => `स्तर ${level} / ${max}`,
      maxTag: 'अधिकतम',
      fullHpTag: 'पूर्ण शक्ति',
      ptsTag: (cost) => `${cost} अंक`,
      upgrades: {
        1: { title: 'फायर रेट', stat: '+25% तेज़ फायर' },
        2: { title: 'डैमेज', stat: '+20 शॉट डैमेज' },
        4: { title: 'अधिकतम ऊर्जा', stat: '+15 अधिकतम ऊर्जा' },
        3: { title: 'बीकन मरम्मत', stat: '+30% बीकन शक्ति' }
      },
      controls: [
        { action: 'चोटी पर चलें', key: 'W A S D' },
        { action: 'कैमरे का निशाना लगाएँ', key: 'Mouse' },
        { action: 'पल्स ब्लास्टर चलाएँ', key: 'Left Click' },
        { action: 'शॉकवेव छोड़ें', key: 'Space' },
        { action: 'रोकें, सेटिंग्स और गाइड', key: 'P' }
      ],
      victoryTitle: 'विजय',
      defeatTitle: 'हार',
      victoryMessage: 'बधाई हो — आपने द माउंड की रक्षा की और डरहम को बचा लिया!',
      defeatMessage: 'अगली बार बेहतर शुभकामनाएँ — ज़ॉम्बी ने बीकन को नष्ट कर दिया।',
      endStats: (wavesSurvived, maxWaves, totalKills) =>
        `जीवित लहरें: ${wavesSurvived} / ${maxWaves}  •  ज़ॉम्बी समाप्त: ${totalKills}`,
      playAgain: 'फिर से खेलें',
      endRestart: 'पुनः आरंभ करें',
      gameGuide: 'खेल गाइड',
      guideTabs: { controls: 'नियंत्रण', zombies: 'ज़ॉम्बी प्रकार', weapons: 'हथियार' },
      backToPause: '← वापस जाएं'
    }
    // --- END AI GENERATED ---
  }
};

// Format HUD counters using locale-aware number rules without mutating headless engine values.
const NUMBER_FORMATTERS = new Map(
  Object.values(LOCALE_THEMES).map((theme) => [
    theme.code,
    new Intl.NumberFormat(theme.numberLocale)
  ])
);

export function formatLocaleNumber(num, localeCode = 'en-GB') {
  const theme = LOCALE_THEMES[localeCode] || LOCALE_THEMES['en-GB'];
  return NUMBER_FORMATTERS.get(theme.code).format(Math.round(num));
}
