export type BibleVersionId = 'KJV' | 'NKJV' | 'NIV' | 'NLT' | 'CEV' | 'MSG' | 'RSV';

export interface BibleVersionInfo {
  id: BibleVersionId;
  shortLabel: string;
  fullName: string;
  description: string;
  year: string;
}

export const BIBLE_VERSIONS: BibleVersionInfo[] = [
  {
    id: 'KJV',
    shortLabel: 'KJV',
    fullName: 'King James Version',
    description: 'Classic 1769 Authorised Version treasured in Anglican worship',
    year: '1611 / 1769',
  },
  {
    id: 'NKJV',
    shortLabel: 'NKJV',
    fullName: 'New King James Version',
    description: 'Faithful formal equivalence updating archaic English',
    year: '1982',
  },
  {
    id: 'NIV',
    shortLabel: 'NIV',
    fullName: 'New International Version',
    description: 'Balanced thought-for-thought clarity and literary dignity',
    year: '2011',
  },
  {
    id: 'NLT',
    shortLabel: 'NLT',
    fullName: 'New Living Translation',
    description: 'Warm, accessible contemporary English for daily devotion',
    year: '2015',
  },
  {
    id: 'CEV',
    shortLabel: 'CEV',
    fullName: "CEV (Today's English Version)",
    description: 'Clear, natural English designed for effortless reading aloud',
    year: '1995 / 2006',
  },
  {
    id: 'MSG',
    shortLabel: 'MSG',
    fullName: 'The Message',
    description: 'Eugene Peterson’s vivid idiomatic paraphrase of Scripture',
    year: '2002',
  },
  {
    id: 'RSV',
    shortLabel: 'RSV',
    fullName: 'Revised Standard Version',
    description: 'Scholarly liturgical heritage directly behind the BCP tradition',
    year: '1952',
  },
];

export type Testament = 'Old Testament' | 'New Testament';

export type BookCategory =
  | 'Pentateuch'
  | 'Historical'
  | 'Wisdom & Poetry'
  | 'Major Prophets'
  | 'Minor Prophets'
  | 'Gospels & Acts'
  | 'Pauline Epistles'
  | 'General Epistles & Revelation';

export interface BibleBook {
  id: number;
  name: string;
  abbr: string;
  chapters: number;
  testament: Testament;
  category: BookCategory;
}

export const BIBLE_BOOKS: BibleBook[] = [
  { id: 1, name: 'Genesis', abbr: 'Gen', chapters: 50, testament: 'Old Testament', category: 'Pentateuch' },
  { id: 2, name: 'Exodus', abbr: 'Exod', chapters: 40, testament: 'Old Testament', category: 'Pentateuch' },
  { id: 3, name: 'Leviticus', abbr: 'Lev', chapters: 27, testament: 'Old Testament', category: 'Pentateuch' },
  { id: 4, name: 'Numbers', abbr: 'Num', chapters: 36, testament: 'Old Testament', category: 'Pentateuch' },
  { id: 5, name: 'Deuteronomy', abbr: 'Deut', chapters: 34, testament: 'Old Testament', category: 'Pentateuch' },
  { id: 6, name: 'Joshua', abbr: 'Josh', chapters: 24, testament: 'Old Testament', category: 'Historical' },
  { id: 7, name: 'Judges', abbr: 'Judg', chapters: 21, testament: 'Old Testament', category: 'Historical' },
  { id: 8, name: 'Ruth', abbr: 'Ruth', chapters: 4, testament: 'Old Testament', category: 'Historical' },
  { id: 9, name: '1 Samuel', abbr: '1Sam', chapters: 31, testament: 'Old Testament', category: 'Historical' },
  { id: 10, name: '2 Samuel', abbr: '2Sam', chapters: 24, testament: 'Old Testament', category: 'Historical' },
  { id: 11, name: '1 Kings', abbr: '1Kgs', chapters: 22, testament: 'Old Testament', category: 'Historical' },
  { id: 12, name: '2 Kings', abbr: '2Kgs', chapters: 25, testament: 'Old Testament', category: 'Historical' },
  { id: 13, name: '1 Chronicles', abbr: '1Chr', chapters: 29, testament: 'Old Testament', category: 'Historical' },
  { id: 14, name: '2 Chronicles', abbr: '2Chr', chapters: 36, testament: 'Old Testament', category: 'Historical' },
  { id: 15, name: 'Ezra', abbr: 'Ezra', chapters: 10, testament: 'Old Testament', category: 'Historical' },
  { id: 16, name: 'Nehemiah', abbr: 'Neh', chapters: 13, testament: 'Old Testament', category: 'Historical' },
  { id: 17, name: 'Esther', abbr: 'Esth', chapters: 10, testament: 'Old Testament', category: 'Historical' },
  { id: 18, name: 'Job', abbr: 'Job', chapters: 42, testament: 'Old Testament', category: 'Wisdom & Poetry' },
  { id: 19, name: 'Psalms', abbr: 'Ps', chapters: 150, testament: 'Old Testament', category: 'Wisdom & Poetry' },
  { id: 20, name: 'Proverbs', abbr: 'Prov', chapters: 31, testament: 'Old Testament', category: 'Wisdom & Poetry' },
  { id: 21, name: 'Ecclesiastes', abbr: 'Eccl', chapters: 12, testament: 'Old Testament', category: 'Wisdom & Poetry' },
  { id: 22, name: 'Song of Solomon', abbr: 'Song', chapters: 8, testament: 'Old Testament', category: 'Wisdom & Poetry' },
  { id: 23, name: 'Isaiah', abbr: 'Isa', chapters: 66, testament: 'Old Testament', category: 'Major Prophets' },
  { id: 24, name: 'Jeremiah', abbr: 'Jer', chapters: 52, testament: 'Old Testament', category: 'Major Prophets' },
  { id: 25, name: 'Lamentations', abbr: 'Lam', chapters: 5, testament: 'Old Testament', category: 'Major Prophets' },
  { id: 26, name: 'Ezekiel', abbr: 'Ezek', chapters: 48, testament: 'Old Testament', category: 'Major Prophets' },
  { id: 27, name: 'Daniel', abbr: 'Dan', chapters: 12, testament: 'Old Testament', category: 'Major Prophets' },
  { id: 28, name: 'Hosea', abbr: 'Hos', chapters: 14, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 29, name: 'Joel', abbr: 'Joel', chapters: 3, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 30, name: 'Amos', abbr: 'Amos', chapters: 9, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 31, name: 'Obadiah', abbr: 'Obad', chapters: 1, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 32, name: 'Jonah', abbr: 'Jonah', chapters: 4, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 33, name: 'Micah', abbr: 'Mic', chapters: 7, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 34, name: 'Nahum', abbr: 'Nah', chapters: 3, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 35, name: 'Habakkuk', abbr: 'Hab', chapters: 3, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 36, name: 'Zephaniah', abbr: 'Zeph', chapters: 3, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 37, name: 'Haggai', abbr: 'Hag', chapters: 2, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 38, name: 'Zechariah', abbr: 'Zech', chapters: 14, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 39, name: 'Malachi', abbr: 'Mal', chapters: 4, testament: 'Old Testament', category: 'Minor Prophets' },
  { id: 40, name: 'Matthew', abbr: 'Matt', chapters: 28, testament: 'New Testament', category: 'Gospels & Acts' },
  { id: 41, name: 'Mark', abbr: 'Mark', chapters: 16, testament: 'New Testament', category: 'Gospels & Acts' },
  { id: 42, name: 'Luke', abbr: 'Luke', chapters: 24, testament: 'New Testament', category: 'Gospels & Acts' },
  { id: 43, name: 'John', abbr: 'John', chapters: 21, testament: 'New Testament', category: 'Gospels & Acts' },
  { id: 44, name: 'Acts', abbr: 'Acts', chapters: 28, testament: 'New Testament', category: 'Gospels & Acts' },
  { id: 45, name: 'Romans', abbr: 'Rom', chapters: 16, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 46, name: '1 Corinthians', abbr: '1Cor', chapters: 16, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 47, name: '2 Corinthians', abbr: '2Cor', chapters: 13, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 48, name: 'Galatians', abbr: 'Gal', chapters: 6, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 49, name: 'Ephesians', abbr: 'Eph', chapters: 6, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 50, name: 'Philippians', abbr: 'Phil', chapters: 4, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 51, name: 'Colossians', abbr: 'Col', chapters: 4, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 52, name: '1 Thessalonians', abbr: '1Thess', chapters: 5, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 53, name: '2 Thessalonians', abbr: '2Thess', chapters: 3, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 54, name: '1 Timothy', abbr: '1Tim', chapters: 6, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 55, name: '2 Timothy', abbr: '2Tim', chapters: 4, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 56, name: 'Titus', abbr: 'Titus', chapters: 3, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 57, name: 'Philemon', abbr: 'Phlm', chapters: 1, testament: 'New Testament', category: 'Pauline Epistles' },
  { id: 58, name: 'Hebrews', abbr: 'Heb', chapters: 13, testament: 'New Testament', category: 'General Epistles & Revelation' },
  { id: 59, name: 'James', abbr: 'Jas', chapters: 5, testament: 'New Testament', category: 'General Epistles & Revelation' },
  { id: 60, name: '1 Peter', abbr: '1Pet', chapters: 5, testament: 'New Testament', category: 'General Epistles & Revelation' },
  { id: 61, name: '2 Peter', abbr: '2Pet', chapters: 3, testament: 'New Testament', category: 'General Epistles & Revelation' },
  { id: 62, name: '1 John', abbr: '1John', chapters: 5, testament: 'New Testament', category: 'General Epistles & Revelation' },
  { id: 63, name: '2 John', abbr: '2John', chapters: 1, testament: 'New Testament', category: 'General Epistles & Revelation' },
  { id: 64, name: '3 John', abbr: '3John', chapters: 1, testament: 'New Testament', category: 'General Epistles & Revelation' },
  { id: 65, name: 'Jude', abbr: 'Jude', chapters: 1, testament: 'New Testament', category: 'General Epistles & Revelation' },
  { id: 66, name: 'Revelation', abbr: 'Rev', chapters: 22, testament: 'New Testament', category: 'General Epistles & Revelation' },
];

export function findBibleBook(query: string): BibleBook | undefined {
  const normalized = query.trim().toLowerCase();
  const num = Number(normalized);
  if (!Number.isNaN(num) && num >= 1 && num <= 66) {
    return BIBLE_BOOKS[num - 1];
  }
  return BIBLE_BOOKS.find(
    (b) => b.name.toLowerCase() === normalized || b.abbr.toLowerCase() === normalized
  );
}
