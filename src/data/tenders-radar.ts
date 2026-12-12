export type TenderKind = 'tender' | 'market_research';
export type TenderStatus = 'active' | 'applied' | 'won' | 'archived';

export type TenderCategoryKey =
  | 'tourism_agency'
  | 'nature_camps'
  | 'entertainment';

export interface CpvInterestProfile {
  key: TenderCategoryKey;
  labelKa: string;
  labelEn: string;
  cpvCodes: string[];
  keywords: string[];
  enabled: boolean;
}

export interface TenderOpportunity {
  id: string;
  code: string;
  title: string;
  buyer: string;
  kind: TenderKind;
  category: TenderCategoryKey;
  cpv: string;
  publishedAt: string; // YYYY-MM-DD
  deadlineAt: string; // YYYY-MM-DD
  budgetGel: number;
  url: string;
  notes: string;
  status: TenderStatus;
  isDemo?: boolean;
}

export const PROCUREMENT_PORTAL_URL = 'https://tenders.procurement.gov.ge/public/?lang=ge';

export const DEFAULT_CPV_PROFILES: CpvInterestProfile[] = [
  {
    key: 'tourism_agency',
    labelKa: '✈️ ტურისტული სააგენტო & ტუროპერატორები (63500000)',
    labelEn: '✈️ Travel Agencies & Tour Operators (63500000)',
    cpvCodes: [
      '63500000',
      '63510000',
      '63511000',
      '63512000',
      '63514000',
      '63515000',
      '63516000',
    ],
    keywords: [
      'ტურ',
      'ტურისტ',
      'ტუროპერატორ',
      'გიდ',
      'ექსკურს',
      'მარშრუტ',
      'დახმარებ',
      'tour',
      'travel',
      'guide',
    ],
    enabled: true,
  },
  {
    key: 'nature_camps',
    labelKa: '🏕️ ბუნების წიაღში დასვენება & ბანაკები (55200000)',
    labelEn: '🏕️ Nature Retreats, Camping & Lodges (55200000)',
    cpvCodes: [
      '55200000',
      '55210000',
      '55220000',
      '55240000',
      '55243000',
      '55250000',
      '55270000',
    ],
    keywords: [
      'ბუნების წიაღ',
      'ბანაკ',
      'კემპინგ',
      'საბავშვო ბანაკ',
      'დაბინავებ',
      'დასვენებ',
      'კოტეჯ',
      'camp',
      'nature',
      'retreat',
    ],
    enabled: true,
  },
  {
    key: 'entertainment',
    labelKa: '🎭 გასართობი მომსახურებები (92300000)',
    labelEn: '🎭 Entertainment Services (92300000)',
    cpvCodes: [
      '92300000',
      '92310000',
      '92320000',
      '92330000',
      '92340000',
      '92350000',
      '92360000',
    ],
    keywords: [
      'გასართობ',
      'ანიმატორ',
      'ღონისძიებ',
      'ფესტივალ',
      'წამყვან',
      'ცერემონი',
      'პროგრამ',
      'entertainment',
      'event',
    ],
    enabled: true,
  },
];

export function computeTenderRelevance(
  tender: TenderOpportunity,
  profiles: CpvInterestProfile[]
): { score: number; level: 'high' | 'medium' | 'low'; matchedProfile?: CpvInterestProfile } {
  const haystack = `${tender.title} ${tender.buyer} ${tender.cpv} ${tender.notes}`.toLowerCase();
  const profile = profiles.find((p) => p.key === tender.category);
  if (profile && !profile.enabled) {
    return { score: 25, level: 'low', matchedProfile: profile };
  }

  let score = 60;
  if (profile) {
    score += tender.category === 'tourism_agency' ? 22 : tender.category === 'nature_camps' ? 18 : 15;
    const cpvClean = tender.cpv.replace(/[^0-9]/g, '');
    if (profile.cpvCodes.some((c) => cpvClean.startsWith(c.slice(0, 3)))) {
      score += 14;
    }
    let kwHits = 0;
    for (const kw of profile.keywords) {
      if (haystack.includes(kw.toLowerCase())) {
        kwHits += 1;
      }
    }
    score += Math.min(10, kwHits * 4);
  }

  if (/ბათუმ|აჭარ|ქობულეთ|ხელვაჩაურ|შუახევ|ხულო|ქედა|ტურიზმ/i.test(haystack)) {
    score += 6;
  }

  const clamped = Math.max(10, Math.min(99, score));
  const level: 'high' | 'medium' | 'low' =
    clamped >= 75 ? 'high' : clamped >= 50 ? 'medium' : 'low';

  return { score: clamped, level, matchedProfile: profile };
}

export function daysUntilDeadline(deadlineAt: string): number | null {
  if (!deadlineAt) return null;
  const target = new Date(`${deadlineAt}T23:59:59`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function createDemoTenders(): TenderOpportunity[] {
  return [
    {
      id: 'live-app-718964',
      code: 'SPA260001149',
      title: 'ბავშვთა გართობის მომსახურებები (CPV 92331210)',
      buyer: 'მარტვილის მუნიციპალიტეტის მერია',
      kind: 'tender',
      category: 'entertainment',
      cpv: '92331210',
      publishedAt: '2026-12-08',
      deadlineAt: '2026-12-16',
      budgetGel: 13500,
      url: 'https://tenders.procurement.gov.ge/public/?go=718964&lang=ge',
      notes: 'გამოცხადებულია · 92300000 გასართობი მომსახურებები.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'live-mrs-103495',
      code: 'MRS260078353',
      title: 'ბაზრის კვლევა: ნაძვის ხის ანთების ცერემონიალზე ხაშურში და სურამში ანიმატორებით, დიჯეითი და წამყვანით მომსახურება',
      buyer: 'კულტურის და ბავშვთა და მოზარდთა შემოქმედებითი განვითარების ცენტრების გაერთიანება',
      kind: 'market_research',
      category: 'entertainment',
      cpv: '92300000',
      publishedAt: '2026-12-09',
      deadlineAt: '2026-12-14',
      budgetGel: 0,
      url: 'https://tenders.procurement.gov.ge/public/?qep=103495&lang=ge',
      notes: 'ბაზრის კვლევა (MRS) · CPV 92300000.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'live-mrs-104087',
      code: 'MRS260078894',
      title: 'ბაზრის კვლევა: საშობაო-საახალწლო ღონისძიების გასართობი პროგრამის მომსახურების შესყიდვა',
      buyer: 'სოხუმის სახელმწიფო უნივერსიტეტი',
      kind: 'market_research',
      category: 'entertainment',
      cpv: '92300000',
      publishedAt: '2026-12-10',
      deadlineAt: '2026-12-14',
      budgetGel: 0,
      url: 'https://tenders.procurement.gov.ge/public/?qep=104087&lang=ge',
      notes: 'ბაზრის კვლევა (MRS) · CPV 92300000.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'live-mrs-104339',
      code: 'MRS260079178',
      title: 'ბაზრის კვლევა: საახალწლო ღონისძიებების პიროტექნიკით მომსახურების შესყიდვა',
      buyer: 'სსიპ შემოქმედებითი საქართველო',
      kind: 'market_research',
      category: 'entertainment',
      cpv: '92300000',
      publishedAt: '2026-12-11',
      deadlineAt: '2026-12-15',
      budgetGel: 0,
      url: 'https://tenders.procurement.gov.ge/public/?qep=104339&lang=ge',
      notes: 'ბაზრის კვლევა (MRS) · CPV 92300000.',
      status: 'active',
      isDemo: false,
    },
  ];
}
