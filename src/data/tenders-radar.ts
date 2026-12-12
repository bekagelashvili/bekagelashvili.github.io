export type TenderKind = 'tender' | 'market_research';
export type TenderStatus = 'active' | 'applied' | 'won' | 'archived';

export type TenderCategoryKey =
  | 'tourism_events'
  | 'media_drone'
  | 'training_consulting'
  | 'web_digital'
  | 'logistics_supply';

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
    key: 'tourism_events',
    labelKa: '⭐ ტურები, ტუროპერატორები & ღონისძიებები (პრიორიტეტი #1)',
    labelEn: '⭐ Tours, Travel Agencies & Events (Priority #1)',
    cpvCodes: [
      '63500000',
      '63510000',
      '63511000',
      '63512000',
      '63515000',
      '55100000',
      '55200000',
      '79900000',
      '79952000',
      '92300000',
    ],
    keywords: [
      'ტურ',
      'გიდ',
      'ექსკურს',
      'ტუროპერატორ',
      'სასტუმრო',
      'დაბინავებ',
      'ბუნების წიაღ',
      'ღონისძიებ',
      'ფესტივალ',
      'კულტურ',
      'გასართობ',
      'მარშრუტ',
      'ბათუმ',
      'აჭარ',
      'tour',
      'event',
      'guide',
    ],
    enabled: true,
  },
  {
    key: 'media_drone',
    labelKa: 'ვიდეო, ფოტო, დრონი & მარკეტინგი',
    labelEn: 'Video, Photo, Drone & Marketing',
    cpvCodes: ['92111200', '79961000', '79340000', '92110000'],
    keywords: [
      'ვიდეო',
      'ფოტო',
      'დრონ',
      'აერო',
      'სარეკლამო',
      'კონტენტ',
      'მარკეტინგ',
      'პრომო',
      'video',
      'photo',
      'drone',
      'media',
    ],
    enabled: true,
  },
  {
    key: 'training_consulting',
    labelKa: 'ტრენინგები, განათლება & კონსალტინგი',
    labelEn: 'Training, Education & Consulting',
    cpvCodes: ['80500000', '80530000', '79410000', '80400000'],
    keywords: [
      'ტრენინგ',
      'სემინარ',
      'ვორქშოფ',
      'მეწარმ',
      'ახალგაზრდ',
      'კონსულტ',
      'სწავლებ',
      'training',
      'workshop',
      'youth',
    ],
    enabled: true,
  },
  {
    key: 'web_digital',
    labelKa: 'ვებ-დიზაინი, ციფრული სისტემები & AI',
    labelEn: 'Web Design, Digital & AI',
    cpvCodes: ['72413000', '72212000', '72000000', '79822500'],
    keywords: [
      'ვებ',
      'საიტ',
      'პორტალ',
      'დიზაინ',
      'ციფრულ',
      'აპლიკაც',
      'პროგრამ',
      'web',
      'website',
      'digital',
      'ai',
    ],
    enabled: true,
  },
  {
    key: 'logistics_supply',
    labelKa: 'ტურ-ტრანსპორტი, კვება & საველე ლოჯისტიკა',
    labelEn: 'Tour Transport, Catering & Field Logistics',
    cpvCodes: ['60100000', '55300000', '55500000', '39100000'],
    keywords: [
      'ტრანსპორტ',
      'გადაყვან',
      'კვება',
      'რესტორ',
      'ლოჯისტიკ',
      'აღჭურვილ',
      'სალაშქრო',
      'logistics',
      'transport',
      'catering',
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

  let score = 45;
  if (profile) {
    score += tender.category === 'tourism_events' ? 28 : 18;
    const cpvClean = tender.cpv.replace(/[^0-9]/g, '');
    if (profile.cpvCodes.some((c) => cpvClean.startsWith(c.slice(0, 3)))) {
      score += 18;
    }
    let kwHits = 0;
    for (const kw of profile.keywords) {
      if (haystack.includes(kw.toLowerCase())) {
        kwHits += 1;
      }
    }
    score += Math.min(17, kwHits * 6);
  }

  if (tender.budgetGel >= 3000 && tender.budgetGel <= 60000) {
    score += 5;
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

function futureDateISO(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createDemoTenders(): TenderOpportunity[] {
  return [
    {
      id: 'real-717610',
      code: 'NAT260025783',
      title: 'კულტურული ღონისძიებებისა და კომერციული მომსახურების შესყიდვა (CPV 79900000)',
      buyer: 'ქ. ბათუმის კულტურის ცენტრი',
      kind: 'tender',
      category: 'tourism_events',
      cpv: '79900000',
      publishedAt: '2026-12-02',
      deadlineAt: '2026-12-14',
      budgetGel: 285970,
      url: 'https://tenders.procurement.gov.ge/public/?go=717610&lang=ge',
      notes: 'წინადადებების მიღება დაწყებულია · ბათუმი.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-719662',
      code: 'NAT260026928',
      title: 'კულტურის ცენტრის ღონისძიებებისა და კომერციული მომსახურება (CPV 79900000)',
      buyer: 'ქობულეთის კულტურის ცენტრი',
      kind: 'tender',
      category: 'tourism_events',
      cpv: '79900000',
      publishedAt: '2026-12-10',
      deadlineAt: '2026-12-21',
      budgetGel: 2499,
      url: 'https://tenders.procurement.gov.ge/public/?go=719662&lang=ge',
      notes: 'გამოცხადებულია · ქობულეთი (მცირე ბიუჯეტის ტენდერი).',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-716970',
      code: 'NAT260026256',
      title: 'სასტუმროსა და განთავსების მომსახურება (CPV 55100000)',
      buyer: 'შპს ემ თი ეი (მთის ტრასების სააგენტო)',
      kind: 'tender',
      category: 'tourism_events',
      cpv: '55100000',
      publishedAt: '2026-12-04',
      deadlineAt: '2026-12-14',
      budgetGel: 127308,
      url: 'https://tenders.procurement.gov.ge/public/?go=716970&lang=ge',
      notes: 'წინადადებების მიღება დაწყებულია · სამთო-სათხილამურო კურორტების მომსახურება.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-716807',
      code: 'NAT260026251',
      title: 'სასტუმროს მომსახურება — მცირე პაკეტი (CPV 55100000)',
      buyer: 'შპს ემ თი ეი (მთის ტრასების სააგენტო)',
      kind: 'tender',
      category: 'tourism_events',
      cpv: '55100000',
      publishedAt: '2026-12-04',
      deadlineAt: '2026-12-14',
      budgetGel: 5675,
      url: 'https://tenders.procurement.gov.ge/public/?go=716807&lang=ge',
      notes: 'წინადადებების მიღება დაწყებულია · სასტუმრო/განთავსების პაკეტი.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-715664',
      code: 'NAT260025882',
      title: 'კულტურული და კომერციული ღონისძიებების მომსახურება (CPV 79900000)',
      buyer: 'ოზურგეთის მუნიციპალიტეტი',
      kind: 'tender',
      category: 'tourism_events',
      cpv: '79900000',
      publishedAt: '2026-12-02',
      deadlineAt: '2026-12-14',
      budgetGel: 100160,
      url: 'https://tenders.procurement.gov.ge/public/?go=715664&lang=ge',
      notes: 'წინადადებების მიღება დაწყებულია · გურიის რეგიონი.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-718964',
      code: 'SPA260001149',
      title: 'გასართობი და რეკრეაციული ღონისძიებების მომსახურება (CPV 92300000)',
      buyer: 'მარტვილის მუნიციპალიტეტის მერია',
      kind: 'tender',
      category: 'tourism_events',
      cpv: '92300000',
      publishedAt: '2026-12-08',
      deadlineAt: '2026-12-16',
      budgetGel: 13500,
      url: 'https://tenders.procurement.gov.ge/public/?go=718964&lang=ge',
      notes: 'გამოცხადებულია · 13,500 ₾.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-719946',
      code: 'NAT260026931',
      title: 'კულტურისა და ტურისტული ღონისძიებების მომსახურება (CPV 79900000)',
      buyer: 'ა(ა)იპ სიღნაღის მუნიციპალიტეტის კულტურისა და ხელოვნების ცენტრი',
      kind: 'tender',
      category: 'tourism_events',
      cpv: '79900000',
      publishedAt: '2026-12-10',
      deadlineAt: '2026-12-18',
      budgetGel: 22500,
      url: 'https://tenders.procurement.gov.ge/public/?go=719946&lang=ge',
      notes: 'გამოცხადებულია · სიღნაღი (22,500 ₾).',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-719406',
      code: 'NAT260027112',
      title: 'საავტომობილო ტრანსპორტისა და გადაყვანების მომსახურება (CPV 60100000)',
      buyer: 'ადიგენის მუნიციპალიტეტის მერია',
      kind: 'tender',
      category: 'logistics_supply',
      cpv: '60100000',
      publishedAt: '2026-12-11',
      deadlineAt: '2026-12-21',
      budgetGel: 52500,
      url: 'https://tenders.procurement.gov.ge/public/?go=719406&lang=ge',
      notes: 'გამოცხადებულია · ტრანსპორტირების მომსახურება.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-719097',
      code: 'NAT260026808',
      title: 'საზოგადოებრივი კვების მომსახურება (CPV 55500000)',
      buyer: 'ხულოს მუნიციპალიტეტი',
      kind: 'tender',
      category: 'logistics_supply',
      cpv: '55500000',
      publishedAt: '2026-12-09',
      deadlineAt: '2026-12-18',
      budgetGel: 129915,
      url: 'https://tenders.procurement.gov.ge/public/?go=719097&lang=ge',
      notes: 'გამოცხადებულია · მაღალმთიანი აჭარა (ხულო).',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-718508',
      code: 'NAT260026272',
      title: 'ინტერნეტ და ციფრული მომსახურებები (CPV 72400000)',
      buyer: 'შუახევის მუნიციპალიტეტი',
      kind: 'tender',
      category: 'web_digital',
      cpv: '72400000',
      publishedAt: '2026-12-04',
      deadlineAt: '2026-12-14',
      budgetGel: 18000,
      url: 'https://tenders.procurement.gov.ge/public/?go=718508&lang=ge',
      notes: 'წინადადებების მიღება დაწყებულია · შუახევი.',
      status: 'active',
      isDemo: false,
    },
  ];
}
