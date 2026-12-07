export interface WorldLanguage {
  code: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

export interface UILexicon {
  navOffice: string;
  navBible: string;
  navPrayers: string;
  navScholar: string;
  navJournal: string;
  signIn: string;
  morningPrayer: string;
  eveningPrayer: string;
  readGospel: string;
  completeOffice: string;
  officeCompleted: string;
  dailyMemoryVerse: string;
  dayStreak: string;
  bestStreak: string;
  practiceRecall: string;
  showFullVerse: string;
  sharePrayerRequest: string;
  prayAmen: string;
  prayedAmen: string;
  askScholarPlaceholder: string;
  askButton: string;
  languageLabel: string;
}

export const DEFAULT_ENGLISH_LEXICON: UILexicon = {
  navOffice: 'Daily Office',
  navBible: 'Holy Bible',
  navPrayers: 'Prayer Wall',
  navScholar: 'Scholar',
  navJournal: 'Journal',
  signIn: 'Sign In',
  morningPrayer: 'Morning Prayer',
  eveningPrayer: 'Evening Prayer',
  readGospel: 'Read Today’s Gospel',
  completeOffice: 'Complete Today & Keep Streak',
  officeCompleted: "Today's Office Completed",
  dailyMemoryVerse: 'Daily Memory Verse',
  dayStreak: 'Day streak',
  bestStreak: 'Best streak',
  practiceRecall: 'Practice Recall',
  showFullVerse: 'Show Full Verse',
  sharePrayerRequest: 'Share Prayer Request',
  prayAmen: 'Pray · Amen',
  prayedAmen: 'Prayed · Amen',
  askScholarPlaceholder: 'Ask about Scripture, doctrine, church history, BCP liturgy, or world religions...',
  askButton: 'Ask',
  languageLabel: 'Language',
};

// Built-in instant lexicons for flagship global & Nigerian Anglican languages
export const BUILTIN_LEXICONS: Record<string, UILexicon> = {
  en: DEFAULT_ENGLISH_LEXICON,
  yo: {
    navOffice: 'Ìsìn Ojúmọ́',
    navBible: 'Bíbélì Mímọ́',
    navPrayers: 'Odi Àdúrà',
    navScholar: 'Olùkọ́ Ìmọ̀',
    navJournal: 'Ìwé Àkọsílẹ̀',
    signIn: 'Wọlé',
    morningPrayer: 'Àdúrà Òwúrọ̀',
    eveningPrayer: 'Àdúrà Àṣálẹ́',
    readGospel: 'Ka Ìhìnrere Òní',
    completeOffice: 'Parí Ìsìn Òní',
    officeCompleted: 'Ìsìn Òní Ti Parí',
    dailyMemoryVerse: 'Ẹsẹ Ìrántí Ojoojúmọ́',
    dayStreak: 'Ọjọ́ títẹ̀léra',
    bestStreak: 'Ìgbasílẹ̀ tó ga jù',
    practiceRecall: 'Dán Ìrántí Wò',
    showFullVerse: 'Fi Gbogbo Ẹsẹ Hàn',
    sharePrayerRequest: 'Fìbèèrè Àdúrà Sílẹ̀',
    prayAmen: 'Gbàdúrà · Àmín',
    prayedAmen: 'Ti Gbàdúrà · Àmín',
    askScholarPlaceholder: 'Béèrè nípa Ìwé Mímọ́, ẹ̀kọ́ Ìjọ, ìtàn Ìjọ Àngílíkànì, tàbí ẹ̀sìn...',
    askButton: 'Béèrè',
    languageLabel: 'Èdè',
  },
  ig: {
    navOffice: 'Ofufe Kwa Ụbọchị',
    navBible: 'Baịbụl Nsọ',
    navPrayers: 'Mgbidi Ekpere',
    navScholar: 'Ọkà Mmụta',
    navJournal: 'Akwụkwọ Ncheta',
    signIn: 'Banye',
    morningPrayer: 'Ekpere Ụtụtụ',
    eveningPrayer: 'Ekpere Mgbede',
    readGospel: 'Gụọ Oziọma Taa',
    completeOffice: 'Mechaa Ofufe Taa',
    officeCompleted: 'Emechala Ofufe Taa',
    dailyMemoryVerse: 'Amaokwu Ncheta Taa',
    dayStreak: 'Ụbọchị n’usoro',
    bestStreak: 'Ndekọ kachasị',
    practiceRecall: 'Mụọ Ncheta',
    showFullVerse: 'Gosi Amaokwu Niile',
    sharePrayerRequest: 'Kekọrịta Arịrịọ Ekpere',
    prayAmen: 'Kpee Ekpere · Amen',
    prayedAmen: 'Ekpeela · Amen',
    askScholarPlaceholder: 'Jụọ maka Akwụkwọ Nsọ, ozizi Ndị Kraịst, ma ọ bụ okpukpe ụwa...',
    askButton: 'Jụọ',
    languageLabel: 'Asụsụ',
  },
  ha: {
    navOffice: 'Ibada ta Yau',
    navBible: 'Littafi Mai Tsarki',
    navPrayers: 'Bango na Addu’a',
    navScholar: 'Masani',
    navJournal: 'Littafin Tunani',
    signIn: 'Shiga',
    morningPrayer: 'Addu’ar Safe',
    eveningPrayer: 'Addu’ar Yamma',
    readGospel: 'Karanta Linjilar Yau',
    completeOffice: 'Kammala Ibada ta Yau',
    officeCompleted: 'An Kammala Ibada ta Yau',
    dailyMemoryVerse: 'Ayar Hadda ta Yau',
    dayStreak: 'Kwanaki a jere',
    bestStreak: 'Mafi tsayi',
    practiceRecall: 'Gwada Hadda',
    showFullVerse: 'Nuna Cikakkiyar Aya',
    sharePrayerRequest: 'Raba Buƙatar Addu’a',
    prayAmen: 'Yi Addu’a · Amin',
    prayedAmen: 'An Yi Addu’a · Amin',
    askScholarPlaceholder: 'Tambaya game da Littafi Mai Tsarki, tauhidi, ko addinan duniya...',
    askButton: 'Tambaya',
    languageLabel: 'Harshe',
  },
  fr: {
    navOffice: 'Office Quotidien',
    navBible: 'Sainte Bible',
    navPrayers: 'Mur de Prière',
    navScholar: 'Théologien',
    navJournal: 'Journal',
    signIn: 'Connexion',
    morningPrayer: 'Prière du Matin',
    eveningPrayer: 'Prière du Soir',
    readGospel: "Lire l'Évangile",
    completeOffice: "Terminer l'Office du Jour",
    officeCompleted: 'Office Accompli',
    dailyMemoryVerse: 'Verset à Mémoriser',
    dayStreak: 'Jours consécutifs',
    bestStreak: 'Meilleure série',
    practiceRecall: 'Pratiquer la Mémoire',
    showFullVerse: 'Afficher le Verset',
    sharePrayerRequest: 'Partager une Prière',
    prayAmen: 'Prier · Amen',
    prayedAmen: 'Prié · Amen',
    askScholarPlaceholder: 'Interrogez sur les Écritures, la théologie, la liturgie anglicane...',
    askButton: 'Demander',
    languageLabel: 'Langue',
  },
  es: {
    navOffice: 'Oficio Diario',
    navBible: 'Santa Biblia',
    navPrayers: 'Muro de Oración',
    navScholar: 'Teólogo',
    navJournal: 'Diario',
    signIn: 'Iniciar Sesión',
    morningPrayer: 'Oración de la Mañana',
    eveningPrayer: 'Oración de la Tarde',
    readGospel: 'Leer el Evangelio',
    completeOffice: 'Completar Oficio de Hoy',
    officeCompleted: 'Oficio Completado',
    dailyMemoryVerse: 'Versículo para Memorizar',
    dayStreak: 'Racha de días',
    bestStreak: 'Mejor racha',
    practiceRecall: 'Practicar Memoria',
    showFullVerse: 'Mostrar Versículo',
    sharePrayerRequest: 'Compartir Petición',
    prayAmen: 'Orar · Amén',
    prayedAmen: 'Orado · Amén',
    askScholarPlaceholder: 'Pregunta sobre las Escrituras, teología cristiana o religiones...',
    askButton: 'Preguntar',
    languageLabel: 'Idioma',
  },
  pt: {
    navOffice: 'Ofício Diário',
    navBible: 'Bíblia Sagrada',
    navPrayers: 'Mural de Oração',
    navScholar: 'Teólogo',
    navJournal: 'Diário',
    signIn: 'Entrar',
    morningPrayer: 'Oração da Manhã',
    eveningPrayer: 'Oração da Tarde',
    readGospel: 'Ler o Evangelho',
    completeOffice: 'Concluir Ofício de Hoje',
    officeCompleted: 'Ofício Concluído',
    dailyMemoryVerse: 'Versículo para Memorizar',
    dayStreak: 'Dias seguidos',
    bestStreak: 'Melhor sequência',
    practiceRecall: 'Praticar Memória',
    showFullVerse: 'Mostrar Versículo',
    sharePrayerRequest: 'Partilhar Pedido',
    prayAmen: 'Orar · Amém',
    prayedAmen: 'Orado · Amém',
    askScholarPlaceholder: 'Pergunte sobre as Escrituras, teologia, história da Igreja...',
    askButton: 'Perguntar',
    languageLabel: 'Idioma',
  },
  sw: {
    navOffice: 'Ibada ya Kila Siku',
    navBible: 'Biblia Takatifu',
    navPrayers: 'Ukuta wa Maombi',
    navScholar: 'Mwanazuoni',
    navJournal: 'Shajara',
    signIn: 'Ingia',
    morningPrayer: 'Sala ya Asubuhi',
    eveningPrayer: 'Sala ya Jioni',
    readGospel: 'Soma Injili ya Leo',
    completeOffice: 'Kamilisha Ibada ya Leo',
    officeCompleted: 'Ibada Imekamilika',
    dailyMemoryVerse: 'Mstari wa Kukariri Leo',
    dayStreak: 'Siku mfululizo',
    bestStreak: 'Rekodi bora',
    practiceRecall: 'Fanya Mazoezi',
    showFullVerse: 'Onyesha Mstari Wote',
    sharePrayerRequest: 'Shiriki Ombi la Maombi',
    prayAmen: 'Omba · Amina',
    prayedAmen: 'Umeomba · Amina',
    askScholarPlaceholder: 'Uliza kuhusu Maandiko Matakatifu, teolojia, au historia ya Kanisa...',
    askButton: 'Uliza',
    languageLabel: 'Lugha',
  },
  ar: {
    navOffice: 'الصلاة اليومية',
    navBible: 'الكتاب المقدس',
    navPrayers: 'حائط الصلاة',
    navScholar: 'الباحث اللاهوتي',
    navJournal: 'المذكرات',
    signIn: 'تسجيل الدخول',
    morningPrayer: 'صلاة باكر',
    eveningPrayer: 'صلاة الغروب',
    readGospel: 'اقرأ إنجيل اليوم',
    completeOffice: 'إتمام صلاة اليوم',
    officeCompleted: 'تمت صلاة اليوم',
    dailyMemoryVerse: 'آية الحفظ اليومية',
    dayStreak: 'أيام متتالية',
    bestStreak: 'أطول سلسلة',
    practiceRecall: 'تدريب الحفظ',
    showFullVerse: 'إظهار الآية كاملة',
    sharePrayerRequest: 'شارك طلب صلاة',
    prayAmen: 'صلِّ · آمين',
    prayedAmen: 'تمت الصلاة · آمين',
    askScholarPlaceholder: 'اسأل عن الكتاب المقدس أو اللاهوت المسيحي أو تاريخ الكنيسة...',
    askButton: 'اسأل',
    languageLabel: 'اللغة',
  },
};

const RTL_LANG_CODES = new Set([
  'ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb', 'ku',
]);

// Complete ISO-639-1 global world language codes (all major & regional world languages)
const ALL_ISO_639_CODES = [
  'en', 'yo', 'ig', 'ha', 'pcm', 'fr', 'es', 'pt', 'sw', 'am', 'ar', 'zh-CN', 'zh-TW',
  'hi', 'bn', 'de', 'it', 'ru', 'ko', 'ja', 'tl', 'id', 'ms', 'vi', 'th', 'ta', 'te',
  'ml', 'kn', 'mr', 'gu', 'pa', 'ur', 'fa', 'tr', 'pl', 'nl', 'uk', 'ro', 'el', 'he',
  'sv', 'no', 'da', 'fi', 'cs', 'sk', 'hu', 'bg', 'sr', 'hr', 'sl', 'lt', 'lv', 'et',
  'zu', 'xh', 'af', 'st', 'sn', 'ny', 'rw', 'rn', 'lg', 'om', 'so', 'ti', 'tw', 'ak',
  'ee', 'wo', 'ff', 'ln', 'mg', 'la', 'cy', 'ga', 'gd', 'eu', 'ca', 'gl', 'sq', 'mk',
  'bs', 'be', 'ka', 'hy', 'az', 'kk', 'uz', 'ky', 'tg', 'tk', 'mn', 'my', 'km', 'lo',
  'ne', 'si', 'jv', 'su', 'ceb', 'ht', 'mi', 'sm', 'to', 'fj', 'is', 'mt', 'lb', 'fy',
  'ps', 'sd', 'ku', 'ug', 'yi', 'bo', 'dz', 'as', 'or', 'sa', 'gn', 'qu', 'ay', 'eo',
];

const CUSTOM_LANGUAGE_NAMES: Record<string, { name: string; nativeName: string }> = {
  pcm: { name: 'Nigerian Pidgin', nativeName: 'Naija Pidgin' },
  'zh-CN': { name: 'Chinese (Simplified)', nativeName: '简体中文' },
  'zh-TW': { name: 'Chinese (Traditional)', nativeName: '繁體中文' },
  yo: { name: 'Yoruba', nativeName: 'Èdè Yorùbá' },
  ig: { name: 'Igbo', nativeName: 'Asụsụ Igbo' },
  ha: { name: 'Hausa', nativeName: 'Harshen Hausa' },
};

export function getAllWorldLanguages(): WorldLanguage[] {
  let enDisplay: Intl.DisplayNames | null = null;
  try {
    enDisplay = new Intl.DisplayNames(['en'], { type: 'language' });
  } catch {
    enDisplay = null;
  }

  return ALL_ISO_639_CODES.map((code) => {
    const baseCode = code.split('-')[0];
    const custom = CUSTOM_LANGUAGE_NAMES[code];
    let name = custom?.name || code;
    let nativeName = custom?.nativeName || code;

    if (!custom && enDisplay) {
      try {
        name = enDisplay.of(code) || code;
      } catch {
        name = code;
      }
      try {
        const nativeDisplay = new Intl.DisplayNames([code], { type: 'language' });
        nativeName = nativeDisplay.of(code) || name;
      } catch {
        nativeName = name;
      }
    }

    return {
      code,
      name,
      nativeName,
      dir: RTL_LANG_CODES.has(baseCode) ? 'rtl' : 'ltr',
    };
  });
}

export function getLanguageMeta(code: string): WorldLanguage {
  const all = getAllWorldLanguages();
  return all.find((l) => l.code === code) || { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr' };
}
