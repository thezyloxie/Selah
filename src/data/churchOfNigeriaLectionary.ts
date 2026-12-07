export type LiturgicalSeason =
  | 'Advent'
  | 'Christmas'
  | 'Epiphany'
  | 'Lent'
  | 'Holy Week'
  | 'Easter'
  | 'Pentecost'
  | 'Trinity';

export type LiturgicalYearCycle = 'Year A' | 'Year B' | 'Year C';

export interface LiturgicalReadingRef {
  label: string;
  reference: string;
  bookName: string;
  chapter: number;
  verseRange?: string;
}

export interface MemoryVerseEntry {
  reference: string;
  bookName: string;
  chapter: number;
  verse: number;
  kjvText: string;
  theme: string;
}

export interface DailyOfficeLectionary {
  dateKey: string;
  calendarYear: number;
  liturgicalYear: LiturgicalYearCycle;
  season: LiturgicalSeason;
  liturgicalColour: 'Purple' | 'White & Gold' | 'Crimson' | 'Green';
  sundayOrObservance: string;
  psalterDay: number;
  morningPsalms: string;
  eveningPsalms: string;
  morningReadings: {
    firstLesson: LiturgicalReadingRef;
    secondLesson: LiturgicalReadingRef;
    gospel: LiturgicalReadingRef;
  };
  eveningReadings: {
    firstLesson: LiturgicalReadingRef;
    secondLesson: LiturgicalReadingRef;
  };
  collectTitle: string;
  collectText: string;
  openingSentenceMorning: string;
  openingSentenceEvening: string;
  memoryVerse: MemoryVerseEntry;
  devotionalSeed: {
    title: string;
    theme: string;
    reflection: string;
    callToAction: string;
    prayer: string;
  };
}

// Gregorian Easter Computus
function getEasterDate(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month, day));
}

function getAdventSunday(year: number): Date {
  const christmas = new Date(Date.UTC(year, 11, 25));
  const dayOfWeek = christmas.getUTCDay(); // 0 = Sun
  const daysBackTo4thSunday = dayOfWeek === 0 ? 7 : dayOfWeek;
  const fourthSunday = new Date(Date.UTC(year, 11, 25 - daysBackTo4thSunday));
  return new Date(fourthSunday.getTime() - 21 * 86400000);
}

function daysBetweenUTC(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
  const utcB = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  return Math.round((utcA - utcB) / 86400000);
}

// Book of Common Prayer 30-day Psalter cycle (Morning / Evening)
const BCP_PSALTER: Array<{ morning: string; evening: string }> = [
  { morning: 'Psalms 1–5', evening: 'Psalms 6–8' },
  { morning: 'Psalms 9–11', evening: 'Psalms 12–14' },
  { morning: 'Psalms 15–17', evening: 'Psalm 18' },
  { morning: 'Psalms 19–21', evening: 'Psalms 22–23' },
  { morning: 'Psalms 24–26', evening: 'Psalms 27–29' },
  { morning: 'Psalms 30–31', evening: 'Psalms 32–34' },
  { morning: 'Psalms 35–36', evening: 'Psalm 37' },
  { morning: 'Psalms 38–40', evening: 'Psalms 41–43' },
  { morning: 'Psalms 44–46', evening: 'Psalms 47–49' },
  { morning: 'Psalms 50–52', evening: 'Psalms 53–55' },
  { morning: 'Psalms 56–58', evening: 'Psalms 59–61' },
  { morning: 'Psalms 62–64', evening: 'Psalms 65–67' },
  { morning: 'Psalm 68', evening: 'Psalms 69–70' },
  { morning: 'Psalms 71–72', evening: 'Psalms 73–74' },
  { morning: 'Psalms 75–77', evening: 'Psalm 78' },
  { morning: 'Psalms 79–81', evening: 'Psalms 82–85' },
  { morning: 'Psalms 86–88', evening: 'Psalm 89' },
  { morning: 'Psalms 90–92', evening: 'Psalms 93–94' },
  { morning: 'Psalms 95–97', evening: 'Psalms 98–101' },
  { morning: 'Psalms 102–103', evening: 'Psalm 104' },
  { morning: 'Psalm 105', evening: 'Psalm 106' },
  { morning: 'Psalm 107', evening: 'Psalms 108–109' },
  { morning: 'Psalms 110–113', evening: 'Psalms 114–115' },
  { morning: 'Psalms 116–118', evening: 'Psalm 119:1–32' },
  { morning: 'Psalm 119:33–72', evening: 'Psalm 119:73–104' },
  { morning: 'Psalm 119:105–144', evening: 'Psalm 119:145–176' },
  { morning: 'Psalms 120–125', evening: 'Psalms 126–131' },
  { morning: 'Psalms 132–135', evening: 'Psalms 136–138' },
  { morning: 'Psalms 139–140', evening: 'Psalms 141–143' },
  { morning: 'Psalms 144–146', evening: 'Psalms 147–150' },
];

const SEASON_COLLECTS: Record<LiturgicalSeason, { title: string; text: string; morningSentence: string; eveningSentence: string }> = {
  Advent: {
    title: 'Collect for Advent (Church of Nigeria BCP)',
    text: 'Blessed Lord, who hast caused all holy Scriptures to be written for our learning: Grant that we may in such wise hear them, read, mark, learn, and inwardly digest them, that by patience and comfort of thy holy Word, we may embrace and ever hold fast the blessed hope of everlasting life, which thou hast given us in our Saviour Jesus Christ. Amen.',
    morningSentence: 'Prepare ye the way of the Lord, make straight in the desert a highway for our God. (Isaiah 40:3)',
    eveningSentence: 'Watch ye therefore, for ye know not when the master of the house cometh. (Mark 13:35)',
  },
  Christmas: {
    title: 'Collect for the Nativity (Church of Nigeria BCP)',
    text: 'Almighty God, who hast given us thy only-begotten Son to take our nature upon him, and as at this time to be born of a pure virgin: Grant that we being regenerate, and made thy children by adoption and grace, may daily be renewed by thy Holy Spirit; through the same our Lord Jesus Christ. Amen.',
    morningSentence: 'Behold, I bring you good tidings of great joy, which shall be to all people. (Luke 2:10)',
    eveningSentence: 'The Word was made flesh, and dwelt among us, full of grace and truth. (John 1:14)',
  },
  Epiphany: {
    title: 'Collect for Epiphany (Church of Nigeria BCP)',
    text: 'O God, who by the leading of a star didst manifest thy only-begotten Son to the Gentiles: Mercifully grant, that we, which know thee now by faith, may after this life have the fruition of thy glorious Godhead; through Jesus Christ our Lord. Amen.',
    morningSentence: 'Arise, shine; for thy light is come, and the glory of the Lord is risen upon thee. (Isaiah 60:1)',
    eveningSentence: 'From the rising of the sun even unto the going down of the same my name shall be great among the Gentiles. (Malachi 1:11)',
  },
  Lent: {
    title: 'Collect for Lenten Discipline (Church of Nigeria BCP)',
    text: 'Almighty and everlasting God, who hatest nothing that thou hast made, and dost forgive the sins of all them that are penitent: Create and make in us new and contrite hearts, that we, worthily lamenting our sins and acknowledging our wretchedness, may obtain of thee, the God of all mercy, perfect remission and forgiveness; through Jesus Christ our Lord. Amen.',
    morningSentence: 'Rend your heart, and not your garments, and turn unto the Lord your God. (Joel 2:13)',
    eveningSentence: 'The sacrifices of God are a broken spirit: a broken and a contrite heart, O God, thou wilt not despise. (Psalm 51:17)',
  },
  'Holy Week': {
    title: 'Collect for Holy Week (Church of Nigeria BCP)',
    text: 'Almighty and everlasting God, who, of thy tender love towards mankind, hast sent thy Son, our Saviour Jesus Christ, to take upon him our flesh, and to suffer death upon the cross, that all mankind should follow the example of his great humility: Mercifully grant that we may both follow the example of his patience, and also be made partakers of his resurrection. Amen.',
    morningSentence: 'Is it nothing to you, all ye that pass by? Behold, and see if there be any sorrow like unto my sorrow. (Lamentations 1:12)',
    eveningSentence: 'God commendeth his love toward us, in that, while we were yet sinners, Christ died for us. (Romans 5:8)',
  },
  Easter: {
    title: 'Collect for Eastertide (Church of Nigeria BCP)',
    text: 'Almighty God, who through thine only-begotten Son Jesus Christ hast overcome death, and opened unto us the gate of everlasting life: We humbly beseech thee, that as by thy special grace preventing us thou dost put into our minds good desires, so by thy continual help we may bring the same to good effect; through Jesus Christ our Lord. Amen.',
    morningSentence: 'Christ is risen from the dead, and become the firstfruits of them that slept. Alleluia! (1 Corinthians 15:20)',
    eveningSentence: 'If ye then be risen with Christ, seek those things which are above, where Christ sitteth on the right hand of God. (Colossians 3:1)',
  },
  Pentecost: {
    title: 'Collect for Whitsunday / Pentecost (Church of Nigeria BCP)',
    text: 'God, who as at this time didst teach the hearts of thy faithful people, by the sending to them the light of thy Holy Spirit: Grant us by the same Spirit to have a right judgement in all things, and evermore to rejoice in his holy comfort; through the merits of Christ Jesus our Saviour. Amen.',
    morningSentence: 'Ye shall receive power, after that the Holy Ghost is come upon you: and ye shall be witnesses unto me. (Acts 1:8)',
    eveningSentence: 'The Spirit and the bride say, Come. And let him that heareth say, Come. (Revelation 22:17)',
  },
  Trinity: {
    title: 'Collect for Trinity Season (Church of Nigeria BCP)',
    text: 'Almighty and everlasting God, who hast given unto us thy servants grace by the confession of a true faith to acknowledge the glory of the eternal Trinity, and in the power of the Divine Majesty to worship the Unity: We beseech thee that thou wouldest keep us stedfast in this faith, and evermore defend us from all adversities. Amen.',
    morningSentence: 'O worship the Lord in the beauty of holiness: let the whole earth stand in awe of him. (Psalm 96:9)',
    eveningSentence: 'The Lord is in his holy temple: let all the earth keep silence before him. (Habakkuk 2:20)',
  },
};

const YEARLY_MEMORY_VERSES: Record<LiturgicalSeason, MemoryVerseEntry[]> = {
  Advent: [
    { reference: 'Isaiah 40:31', bookName: 'Isaiah', chapter: 40, verse: 31, kjvText: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.', theme: 'Patient Expectation' },
    { reference: 'Romans 15:4', bookName: 'Romans', chapter: 15, verse: 4, kjvText: 'For whatsoever things were written aforetime were written for our learning, that we through patience and comfort of the scriptures might have hope.', theme: 'Hope in Scripture' },
    { reference: 'John 1:5', bookName: 'John', chapter: 1, verse: 5, kjvText: 'And the light shineth in darkness; and the darkness comprehended it not.', theme: 'The Coming Light' },
    { reference: 'Matthew 3:3', bookName: 'Matthew', chapter: 3, verse: 3, kjvText: 'Prepare ye the way of the Lord, make his paths straight.', theme: 'Repentance & Readiness' },
  ],
  Christmas: [
    { reference: 'John 1:14', bookName: 'John', chapter: 1, verse: 14, kjvText: 'And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth.', theme: 'The Incarnation' },
    { reference: 'Isaiah 9:6', bookName: 'Isaiah', chapter: 9, verse: 6, kjvText: 'For unto us a child is born, unto us a son is given: and the government shall be upon his shoulder: and his name shall be called Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace.', theme: 'Prince of Peace' },
    { reference: 'Luke 2:14', bookName: 'Luke', chapter: 2, verse: 14, kjvText: 'Glory to God in the highest, and on earth peace, good will toward men.', theme: 'Angelic Praise' },
  ],
  Epiphany: [
    { reference: 'Isaiah 60:1', bookName: 'Isaiah', chapter: 60, verse: 1, kjvText: 'Arise, shine; for thy light is come, and the glory of the LORD is risen upon thee.', theme: 'Manifestation to the Nations' },
    { reference: 'John 8:12', bookName: 'John', chapter: 8, verse: 12, kjvText: 'Then spake Jesus again unto them, saying, I am the light of the world: he that followeth me shall not walk in darkness, but shall have the light of life.', theme: 'Light of Life' },
    { reference: 'Micah 6:8', bookName: 'Micah', chapter: 6, verse: 8, kjvText: 'He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?', theme: 'Faithful Witness' },
  ],
  Lent: [
    { reference: 'Psalm 51:10', bookName: 'Psalms', chapter: 51, verse: 10, kjvText: 'Create in me a clean heart, O God; and renew a right spirit within me.', theme: 'Contrite Renewal' },
    { reference: 'Joel 2:13', bookName: 'Joel', chapter: 2, verse: 13, kjvText: 'And rend your heart, and not your garments, and turn unto the LORD your God: for he is gracious and merciful, slow to anger, and of great kindness.', theme: 'Mercy & Return' },
    { reference: '2 Corinthians 5:17', bookName: '2 Corinthians', chapter: 5, verse: 17, kjvText: 'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.', theme: 'New Creation' },
  ],
  'Holy Week': [
    { reference: 'Isaiah 53:5', bookName: 'Isaiah', chapter: 53, verse: 5, kjvText: 'But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed.', theme: 'Redeeming Sacrifice' },
    { reference: 'Philippians 2:8', bookName: 'Philippians', chapter: 2, verse: 8, kjvText: 'And being found in fashion as a man, he humbled himself, and became obedient unto death, even the death of the cross.', theme: 'The Cross of Humility' },
  ],
  Easter: [
    { reference: 'John 11:25', bookName: 'John', chapter: 11, verse: 25, kjvText: 'Jesus said unto her, I am the resurrection, and the life: he that believeth in me, though he were dead, yet shall he live.', theme: 'Resurrection Victory' },
    { reference: 'Romans 8:11', bookName: 'Romans', chapter: 8, verse: 11, kjvText: 'But if the Spirit of him that raised up Jesus from the dead dwell in you, he that raised up Christ from the dead shall also quicken your mortal bodies by his Spirit that dwelleth in you.', theme: 'Risen Power' },
    { reference: '1 Peter 1:3', bookName: '1 Peter', chapter: 1, verse: 3, kjvText: 'Blessed be the God and Father of our Lord Jesus Christ, which according to his abundant mercy hath begotten us again unto a lively hope by the resurrection of Jesus Christ from the dead.', theme: 'Living Hope' },
  ],
  Pentecost: [
    { reference: 'Acts 1:8', bookName: 'Acts', chapter: 1, verse: 8, kjvText: 'But ye shall receive power, after that the Holy Ghost is come upon you: and ye shall be witnesses unto me both in Jerusalem, and in all Judaea, and in Samaria, and unto the uttermost part of the earth.', theme: 'Spirit Empowerment' },
    { reference: 'Galatians 5:22', bookName: 'Galatians', chapter: 5, verse: 22, kjvText: 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith.', theme: 'Fruit of the Spirit' },
  ],
  Trinity: [
    { reference: 'Psalm 119:105', bookName: 'Psalms', chapter: 119, verse: 105, kjvText: 'Thy word is a lamp unto my feet, and a light unto my path.', theme: 'Walking in the Word' },
    { reference: 'Proverbs 3:5', bookName: 'Proverbs', chapter: 3, verse: 5, kjvText: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.', theme: 'Steadfast Trust' },
    { reference: 'Lamentations 3:22', bookName: 'Lamentations', chapter: 3, verse: 22, kjvText: 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not.', theme: 'Daily Mercies' },
    { reference: 'Hebrews 13:8', bookName: 'Hebrews', chapter: 13, verse: 8, kjvText: 'Jesus Christ the same yesterday, and to day, and for ever.', theme: 'Unchanging Lord' },
  ],
};

// Curated Church of Nigeria Lectionary tracks rotated across Year A / B / C and Day of Year
const OT_TRACKS: Record<LiturgicalSeason, Array<{ book: string; chapter: number; range: string }>> = {
  Advent: [
    { book: 'Isaiah', chapter: 11, range: '1–10' },
    { book: 'Isaiah', chapter: 35, range: '1–10' },
    { book: 'Isaiah', chapter: 40, range: '1–11' },
    { book: 'Isaiah', chapter: 52, range: '7–12' },
    { book: 'Malachi', chapter: 3, range: '1–7' },
    { book: 'Zechariah', chapter: 9, range: '9–17' },
    { book: 'Isaiah', chapter: 64, range: '1–9' },
  ],
  Christmas: [
    { book: 'Isaiah', chapter: 9, range: '2–7' },
    { book: 'Isaiah', chapter: 52, range: '7–10' },
    { book: 'Isaiah', chapter: 61, range: '1–11' },
    { book: 'Isaiah', chapter: 62, range: '1–12' },
  ],
  Epiphany: [
    { book: 'Isaiah', chapter: 60, range: '1–9' },
    { book: 'Isaiah', chapter: 42, range: '1–9' },
    { book: 'Isaiah', chapter: 49, range: '1–7' },
    { book: '1 Samuel', chapter: 3, range: '1–20' },
    { book: 'Micah', chapter: 6, range: '1–8' },
  ],
  Lent: [
    { book: 'Joel', chapter: 2, range: '1–17' },
    { book: 'Genesis', chapter: 12, range: '1–9' },
    { book: 'Exodus', chapter: 17, range: '1–7' },
    { book: 'Ezekiel', chapter: 37, range: '1–14' },
    { book: 'Isaiah', chapter: 55, range: '1–13' },
  ],
  'Holy Week': [
    { book: 'Isaiah', chapter: 50, range: '4–9' },
    { book: 'Isaiah', chapter: 53, range: '1–12' },
    { book: 'Lamentations', chapter: 3, range: '1–24' },
  ],
  Easter: [
    { book: 'Acts', chapter: 10, range: '34–43' },
    { book: 'Acts', chapter: 2, range: '14–36' },
    { book: 'Acts', chapter: 9, range: '1–20' },
    { book: 'Isaiah', chapter: 25, range: '6–9' },
  ],
  Pentecost: [
    { book: 'Acts', chapter: 2, range: '1–21' },
    { book: 'Ezekiel', chapter: 36, range: '22–28' },
    { book: 'Joel', chapter: 2, range: '28–32' },
  ],
  Trinity: [
    { book: 'Deuteronomy', chapter: 6, range: '1–15' },
    { book: 'Joshua', chapter: 1, range: '1–9' },
    { book: '1 Kings', chapter: 19, range: '1–18' },
    { book: 'Proverbs', chapter: 3, range: '1–18' },
    { book: 'Isaiah', chapter: 6, range: '1–8' },
    { book: 'Jeremiah', chapter: 29, range: '1–14' },
    { book: 'Nehemiah', chapter: 8, range: '1–12' },
  ],
};

const NT_TRACKS: Record<LiturgicalSeason, Array<{ book: string; chapter: number; range: string }>> = {
  Advent: [
    { book: 'Romans', chapter: 15, range: '4–13' },
    { book: 'Romans', chapter: 13, range: '11–14' },
    { book: '1 Corinthians', chapter: 1, range: '3–9' },
    { book: 'James', chapter: 5, range: '7–11' },
    { book: '1 Thessalonians', chapter: 5, range: '12–24' },
    { book: 'Philippians', chapter: 4, range: '4–9' },
  ],
  Christmas: [
    { book: 'Titus', chapter: 2, range: '11–15' },
    { book: 'Hebrews', chapter: 1, range: '1–12' },
    { book: 'Galatians', chapter: 4, range: '4–7' },
  ],
  Epiphany: [
    { book: 'Ephesians', chapter: 3, range: '1–12' },
    { book: '1 Corinthians', chapter: 12, range: '1–11' },
    { book: '1 John', chapter: 4, range: '7–21' },
  ],
  Lent: [
    { book: 'Romans', chapter: 5, range: '1–11' },
    { book: '2 Corinthians', chapter: 5, range: '14–21' },
    { book: 'Ephesians', chapter: 5, range: '8–14' },
    { book: 'Hebrews', chapter: 4, range: '14–16' },
  ],
  'Holy Week': [
    { book: 'Philippians', chapter: 2, range: '5–11' },
    { book: 'Hebrews', chapter: 10, range: '16–25' },
  ],
  Easter: [
    { book: '1 Peter', chapter: 1, range: '3–9' },
    { book: 'Colossians', chapter: 3, range: '1–11' },
    { book: 'Revelation', chapter: 5, range: '6–14' },
    { book: '1 Corinthians', chapter: 15, range: '12–28' },
  ],
  Pentecost: [
    { book: 'Romans', chapter: 8, range: '14–27' },
    { book: 'Galatians', chapter: 5, range: '16–26' },
  ],
  Trinity: [
    { book: 'Romans', chapter: 8, range: '1–17' },
    { book: 'Ephesians', chapter: 2, range: '1–10' },
    { book: 'Colossians', chapter: 1, range: '9–23' },
    { book: '2 Timothy', chapter: 3, range: '10–17' },
    { book: 'Hebrews', chapter: 11, range: '1–16' },
    { book: 'James', chapter: 1, range: '1–18' },
  ],
};

const GOSPEL_TRACKS: Record<LiturgicalYearCycle, Record<LiturgicalSeason, Array<{ book: string; chapter: number; range: string }>>> = {
  'Year A': {
    Advent: [
      { book: 'Matthew', chapter: 3, range: '1–12' },
      { book: 'Matthew', chapter: 24, range: '36–44' },
      { book: 'Matthew', chapter: 11, range: '2–11' },
      { book: 'Matthew', chapter: 1, range: '18–25' },
    ],
    Christmas: [
      { book: 'Luke', chapter: 2, range: '1–20' },
      { book: 'John', chapter: 1, range: '1–18' },
    ],
    Epiphany: [
      { book: 'Matthew', chapter: 2, range: '1–12' },
      { book: 'Matthew', chapter: 5, range: '1–16' },
    ],
    Lent: [
      { book: 'Matthew', chapter: 4, range: '1–11' },
      { book: 'John', chapter: 3, range: '1–17' },
      { book: 'John', chapter: 9, range: '1–41' },
    ],
    'Holy Week': [
      { book: 'Matthew', chapter: 26, range: '36–56' },
      { book: 'John', chapter: 19, range: '16–37' },
    ],
    Easter: [
      { book: 'Matthew', chapter: 28, range: '1–10' },
      { book: 'Luke', chapter: 24, range: '13–35' },
      { book: 'John', chapter: 20, range: '19–31' },
    ],
    Pentecost: [
      { book: 'John', chapter: 14, range: '15–27' },
      { book: 'John', chapter: 20, range: '19–23' },
    ],
    Trinity: [
      { book: 'Matthew', chapter: 28, range: '16–20' },
      { book: 'Matthew', chapter: 13, range: '1–23' },
      { book: 'Matthew', chapter: 6, range: '25–34' },
      { book: 'Matthew', chapter: 16, range: '13–20' },
    ],
  },
  'Year B': {
    Advent: [
      { book: 'Mark', chapter: 1, range: '1–8' },
      { book: 'Mark', chapter: 13, range: '24–37' },
      { book: 'John', chapter: 1, range: '6–28' },
    ],
    Christmas: [
      { book: 'Luke', chapter: 2, range: '1–20' },
      { book: 'John', chapter: 1, range: '1–18' },
    ],
    Epiphany: [
      { book: 'Mark', chapter: 1, range: '14–28' },
      { book: 'Mark', chapter: 2, range: '1–12' },
    ],
    Lent: [
      { book: 'Mark', chapter: 8, range: '31–38' },
      { book: 'John', chapter: 2, range: '13–22' },
    ],
    'Holy Week': [
      { book: 'Mark', chapter: 14, range: '32–52' },
      { book: 'Mark', chapter: 15, range: '22–39' },
    ],
    Easter: [
      { book: 'Mark', chapter: 16, range: '1–8' },
      { book: 'John', chapter: 10, range: '11–18' },
    ],
    Pentecost: [
      { book: 'John', chapter: 15, range: '26–27' },
      { book: 'John', chapter: 16, range: '4–15' },
    ],
    Trinity: [
      { book: 'Mark', chapter: 4, range: '26–34' },
      { book: 'Mark', chapter: 5, range: '21–43' },
      { book: 'John', chapter: 6, range: '1–21' },
    ],
  },
  'Year C': {
    Advent: [
      { book: 'Luke', chapter: 3, range: '1–18' },
      { book: 'Luke', chapter: 21, range: '25–36' },
      { book: 'Luke', chapter: 1, range: '39–55' },
    ],
    Christmas: [
      { book: 'Luke', chapter: 2, range: '1–20' },
      { book: 'John', chapter: 1, range: '1–18' },
    ],
    Epiphany: [
      { book: 'Luke', chapter: 4, range: '14–30' },
      { book: 'Luke', chapter: 5, range: '1–11' },
    ],
    Lent: [
      { book: 'Luke', chapter: 4, range: '1–13' },
      { book: 'Luke', chapter: 15, range: '11–32' },
    ],
    'Holy Week': [
      { book: 'Luke', chapter: 22, range: '39–54' },
      { book: 'Luke', chapter: 23, range: '33–49' },
    ],
    Easter: [
      { book: 'Luke', chapter: 24, range: '1–12' },
      { book: 'John', chapter: 21, range: '1–19' },
    ],
    Pentecost: [
      { book: 'John', chapter: 14, range: '8–17' },
      { book: 'Acts', chapter: 2, range: '1–13' },
    ],
    Trinity: [
      { book: 'Luke', chapter: 10, range: '25–37' },
      { book: 'Luke', chapter: 11, range: '1–13' },
      { book: 'Luke', chapter: 19, range: '1–10' },
    ],
  },
};

export function getChurchOfNigeriaLectionary(dateInput?: string): DailyOfficeLectionary {
  const now = dateInput ? new Date(`${dateInput}T12:00:00Z`) : new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();
  const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const adventStart = getAdventSunday(year);
  const nextAdventStart = getAdventSunday(year + 1);
  const christmas = new Date(Date.UTC(year, 11, 25));
  const epiphany = new Date(Date.UTC(year, 0, 6));
  const easter = getEasterDate(year);
  const ashWednesday = new Date(easter.getTime() - 46 * 86400000);
  const palmSunday = new Date(easter.getTime() - 7 * 86400000);
  const pentecost = new Date(easter.getTime() + 49 * 86400000);
  const trinitySunday = new Date(easter.getTime() + 56 * 86400000);

  // Liturgical Year Cycle shifts on Advent Sunday
  const effectiveLiturgicalYearAnchor = now >= adventStart ? year + 1 : year;
  const cycleIndex = ((effectiveLiturgicalYearAnchor % 3) + 3) % 3;
  const liturgicalYear: LiturgicalYearCycle =
    cycleIndex === 1 ? 'Year A' : cycleIndex === 2 ? 'Year B' : 'Year C';

  let season: LiturgicalSeason = 'Trinity';
  let liturgicalColour: DailyOfficeLectionary['liturgicalColour'] = 'Green';
  let sundayOrObservance = 'Feria in Trinitytide';

  const dayOfWeek = now.getUTCDay();
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  if (now >= adventStart && now < christmas) {
    season = 'Advent';
    liturgicalColour = 'Purple';
    const weekNum = Math.floor(daysBetweenUTC(now, adventStart) / 7) + 1;
    const ord = ['First', 'Second', 'Third', 'Fourth'][Math.min(weekNum - 1, 3)];
    sundayOrObservance =
      dayOfWeek === 0 ? `${ord} Sunday of Advent` : `${dayNames[dayOfWeek]} after Advent ${weekNum}`;
  } else if (now >= christmas || (month === 0 && day < 6)) {
    season = 'Christmas';
    liturgicalColour = 'White & Gold';
    sundayOrObservance = month === 11 && day === 25 ? 'The Nativity of Our Lord (Christmas Day)' : 'Christmastide';
  } else if (now >= epiphany && now < ashWednesday) {
    season = 'Epiphany';
    liturgicalColour = 'White & Gold';
    const weekNum = Math.floor(daysBetweenUTC(now, epiphany) / 7) + 1;
    sundayOrObservance = dayOfWeek === 0 ? `${weekNum} Sunday after Epiphany` : `${dayNames[dayOfWeek]} in Epiphany`;
  } else if (now >= ashWednesday && now < palmSunday) {
    season = 'Lent';
    liturgicalColour = 'Purple';
    const weekNum = Math.floor((daysBetweenUTC(now, ashWednesday) + 3) / 7) + 1;
    sundayOrObservance =
      daysBetweenUTC(now, ashWednesday) === 0
        ? 'Ash Wednesday'
        : dayOfWeek === 0
        ? `Sunday ${weekNum} in Lent`
        : `${dayNames[dayOfWeek]} in Lent ${weekNum}`;
  } else if (now >= palmSunday && now < easter) {
    season = 'Holy Week';
    liturgicalColour = 'Crimson';
    sundayOrObservance =
      daysBetweenUTC(now, easter) === -2
        ? 'Good Friday'
        : dayOfWeek === 0
        ? 'Palm Sunday'
        : `${dayNames[dayOfWeek]} in Holy Week`;
  } else if (now >= easter && now < pentecost) {
    season = 'Easter';
    liturgicalColour = 'White & Gold';
    const weekNum = Math.floor(daysBetweenUTC(now, easter) / 7) + 1;
    sundayOrObservance =
      daysBetweenUTC(now, easter) === 0
        ? 'Easter Day — The Resurrection of Our Lord'
        : dayOfWeek === 0
        ? `Sunday ${weekNum} of Easter`
        : `${dayNames[dayOfWeek]} in Eastertide`;
  } else if (now >= pentecost && now < trinitySunday) {
    season = 'Pentecost';
    liturgicalColour = 'Crimson';
    sundayOrObservance = dayOfWeek === 0 ? 'Whitsunday (Pentecost)' : `${dayNames[dayOfWeek]} in Whitsun Week`;
  } else if (now >= trinitySunday && now < nextAdventStart) {
    season = 'Trinity';
    liturgicalColour = 'Green';
    const weekNum = Math.floor(daysBetweenUTC(now, trinitySunday) / 7);
    sundayOrObservance =
      weekNum === 0 && dayOfWeek === 0
        ? 'Trinity Sunday'
        : dayOfWeek === 0
        ? `${weekNum} Sunday after Trinity`
        : `${dayNames[dayOfWeek]} after Trinity ${weekNum}`;
  }

  const psalterDay = ((day - 1) % 30) + 1;
  const psalms = BCP_PSALTER[psalterDay - 1];

  // Deterministic yearly-refreshing index combining day-of-year and calendar year
  const startOfYear = new Date(Date.UTC(year, 0, 1));
  const dayOfYear = daysBetweenUTC(now, startOfYear) + 1;
  const yearOffset = year % 7;

  const otList = OT_TRACKS[season];
  const ntList = NT_TRACKS[season];
  const gList = GOSPEL_TRACKS[liturgicalYear][season];

  const otMorning = otList[(dayOfYear + yearOffset) % otList.length];
  const ntMorning = ntList[(dayOfYear + yearOffset) % ntList.length];
  const gospelMorning = gList[(dayOfYear + yearOffset) % gList.length];

  const otEvening = otList[(dayOfYear + yearOffset + 1) % otList.length];
  const ntEvening = ntList[(dayOfYear + yearOffset + 2) % ntList.length];

  const seasonInfo = SEASON_COLLECTS[season];
  const mvList = YEARLY_MEMORY_VERSES[season];
  const memoryVerse = mvList[(dayOfYear + year) % mvList.length];

  return {
    dateKey,
    calendarYear: year,
    liturgicalYear,
    season,
    liturgicalColour,
    sundayOrObservance,
    psalterDay,
    morningPsalms: psalms.morning,
    eveningPsalms: psalms.evening,
    morningReadings: {
      firstLesson: {
        label: 'First Lesson (Old Testament)',
        reference: `${otMorning.book} ${otMorning.chapter}:${otMorning.range}`,
        bookName: otMorning.book,
        chapter: otMorning.chapter,
        verseRange: otMorning.range,
      },
      secondLesson: {
        label: 'Second Lesson (Epistle / NT)',
        reference: `${ntMorning.book} ${ntMorning.chapter}:${ntMorning.range}`,
        bookName: ntMorning.book,
        chapter: ntMorning.chapter,
        verseRange: ntMorning.range,
      },
      gospel: {
        label: 'The Holy Gospel',
        reference: `${gospelMorning.book} ${gospelMorning.chapter}:${gospelMorning.range}`,
        bookName: gospelMorning.book,
        chapter: gospelMorning.chapter,
        verseRange: gospelMorning.range,
      },
    },
    eveningReadings: {
      firstLesson: {
        label: 'First Lesson (Evensong)',
        reference: `${otEvening.book} ${otEvening.chapter}:${otEvening.range}`,
        bookName: otEvening.book,
        chapter: otEvening.chapter,
        verseRange: otEvening.range,
      },
      secondLesson: {
        label: 'Second Lesson (Evensong)',
        reference: `${ntEvening.book} ${ntEvening.chapter}:${ntEvening.range}`,
        bookName: ntEvening.book,
        chapter: ntEvening.chapter,
        verseRange: ntEvening.range,
      },
    },
    collectTitle: seasonInfo.title,
    collectText: seasonInfo.text,
    openingSentenceMorning: seasonInfo.morningSentence,
    openingSentenceEvening: seasonInfo.eveningSentence,
    memoryVerse,
    devotionalSeed: {
      title: `${sundayOrObservance} — Walking in Steadfast Hope (${year})`,
      theme: `${season} · ${liturgicalYear} · ${memoryVerse.theme}`,
      reflection: `In the Church of Nigeria (Anglican Communion) Daily Office for ${sundayOrObservance}, the Church places ${otMorning.book} ${otMorning.chapter} alongside ${gospelMorning.book} ${gospelMorning.chapter} and ${ntMorning.book} ${ntMorning.chapter}. As we pause ("Selah") amidst the busyness of daily life, the Book of Common Prayer teaches us to read, mark, learn, and inwardly digest God's living Word—anchored not in shifting circumstances, but in Christ's faithfulness across every year and generation.`,
      callToAction: `Pray the Collect for ${season} slowly before beginning your work, and recite ${memoryVerse.reference} aloud three times today.`,
      prayer: `Lord of all seasons, plant your Word deep within our hearts during this ${season} season of ${year}. Strengthen our faith, guard our families, and revive your Church in Nigeria and throughout the world. Through Jesus Christ our Lord. Amen.`,
    },
  };
}

export const BCP_MORNING_CANTICLES = {
  confession:
    'Almighty and most merciful Father; We have erred, and strayed from thy ways like lost sheep. We have followed too much the devices and desires of our own hearts. We have offended against thy holy laws. We have left undone those things which we ought to have done; And we have done those things which we ought not to have done; And there is no health in us. But thou, O Lord, have mercy upon us, miserable offenders. Spare thou them, O God, which confess their faults. Restore thou them that are penitent; According to thy promises declared unto mankind in Christ Jesu our Lord. And grant, O most merciful Father, for his sake; That we may hereafter live a godly, righteous, and sober life, To the glory of thy holy Name. Amen.',
  venite:
    'O come, let us sing unto the Lord : let us heartily rejoice in the strength of our salvation. Let us come before his presence with thanksgiving : and show ourselves glad in him with psalms. For the Lord is a great God : and a great King above all gods. O come, let us worship and fall down : and kneel before the Lord our Maker. For he is the Lord our God : and we are the people of his pasture, and the sheep of his hand.',
  creed:
    'I believe in God the Father Almighty, Maker of heaven and earth: And in Jesus Christ his only Son our Lord, Who was conceived by the Holy Ghost, Born of the Virgin Mary, Suffered under Pontius Pilate, Was crucified, dead, and buried, He descended into hell; The third day he rose again from the dead, He ascended into heaven, And sitteth on the right hand of God the Father Almighty; From thence he shall come to judge the quick and the dead. I believe in the Holy Ghost; The holy Catholick Church; The Communion of Saints; The Forgiveness of sins; The Resurrection of the body, And the life everlasting. Amen.',
  nigeriaPrayer:
    'Almighty God, ruler of all the nations of the earth: We humbly beseech thee to bless and guide the Church of Nigeria (Anglican Communion), our Primate, Bishops, clergy, and all faithful people, together with our nation and leaders. Grant righteousness, peace, wisdom, and godly unity across every province, diocese, and household; through Jesus Christ our Lord. Amen.',
};

export const BCP_EVENING_CANTICLES = {
  magnificat:
    'My soul doth magnify the Lord : and my spirit hath rejoiced in God my Saviour. For he hath regarded : the lowliness of his hand-maiden. For behold, from henceforth : all generations shall call me blessed. For he that is mighty hath magnified me : and holy is his Name. And his mercy is on them that fear him : throughout all generations.',
  nuncDimittis:
    'Lord, now lettest thou thy servant depart in peace : according to thy word. For mine eyes have seen : thy salvation, Which thou hast prepared : before the face of all people; To be a light to lighten the Gentiles : and to be the glory of thy people Israel.',
  aidAgainstPerils:
    'Lighten our darkness, we beseech thee, O Lord; and by thy great mercy defend us from all perils and dangers of this night; for the love of thy only Son, our Saviour, Jesus Christ. Amen.',
};
