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
    labelKa: 'ტურიზმი, ღონისძიებები & გიდები',
    labelEn: 'Tourism, Events & Guiding',
    cpvCodes: ['63510000', '79952000', '55300000', '92000000'],
    keywords: [
      'ტურ',
      'გიდ',
      'ექსკურს',
      'ღონისძიებ',
      'ფესტივალ',
      'ბანაკ',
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
    labelKa: 'საველე ლოჯისტიკა & მცირე მომარაგება',
    labelEn: 'Field Logistics & Small Supply',
    cpvCodes: ['60100000', '39100000', '30200000', '18900000'],
    keywords: [
      'ლოჯისტიკ',
      'ტრანსპორტ',
      'აღჭურვილ',
      'ინვენტარ',
      'სალაშქრო',
      'მომსახურება',
      'logistics',
      'equipment',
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
    score += 20;
    const cpvClean = tender.cpv.replace(/[^0-9]/g, '');
    if (profile.cpvCodes.some((c) => cpvClean.startsWith(c.slice(0, 5)))) {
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
      notes: 'წინადადებების მიღება დაწყებულია · პირდაპირი ბმული tenders.procurement.gov.ge-ზე.',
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
      notes: 'გამოცხადებულია · მცირე ბიუჯეტის ტენდერი ქობულეთში (მცირე მეწარმისთვის იდეალური).',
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
      notes: 'წინადადებების მიღება დაწყებულია · აჭარის რეგიონი.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-720190',
      code: 'NAT260027150',
      title: 'ახალგაზრდული ჰაბის ინტერნეტ და ციფრული მომსახურებები (CPV 72400000)',
      buyer: 'ქალაქ ფოთის მუნიციპალიტეტის ახალგაზრდული ჰაბი',
      kind: 'tender',
      category: 'web_digital',
      cpv: '72400000',
      publishedAt: '2026-12-11',
      deadlineAt: '2026-12-21',
      budgetGel: 4430,
      url: 'https://tenders.procurement.gov.ge/public/?go=720190&lang=ge',
      notes: 'გამოცხადებულია · ახალგაზრდული ჰაბის ტენდერი.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-715727',
      code: 'NAT260026332',
      title: 'პროგრამული უზრუნველყოფის შემუშავება და საკონსულტაციო მომსახურება (CPV 72200000)',
      buyer: 'შპს ბათუმის ავტოტრანსპორტი',
      kind: 'tender',
      category: 'web_digital',
      cpv: '72200000',
      publishedAt: '2026-12-05',
      deadlineAt: '2026-12-14',
      budgetGel: 54000,
      url: 'https://tenders.procurement.gov.ge/public/?go=715727&lang=ge',
      notes: 'წინადადებების მიღება დაწყებულია · ბათუმი.',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-718580',
      code: 'NAT260026285',
      title: 'სატრენინგო მომსახურებები (CPV 80500000)',
      buyer: 'შემოსავლების სამსახური',
      kind: 'tender',
      category: 'training_consulting',
      cpv: '80500000',
      publishedAt: '2026-12-04',
      deadlineAt: '2026-12-16',
      budgetGel: 10000,
      url: 'https://tenders.procurement.gov.ge/public/?go=718580&lang=ge',
      notes: 'გამოცხადებულია · ტრენინგ-მომსახურება (10,000 ₾).',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-718900',
      code: 'NAT260026372',
      title: 'სატრენინგო მომსახურებები (CPV 80500000)',
      buyer: 'თბილისის სატრანსპორტო კომპანია',
      kind: 'tender',
      category: 'training_consulting',
      cpv: '80500000',
      publishedAt: '2026-12-07',
      deadlineAt: '2026-12-18',
      budgetGel: 23400,
      url: 'https://tenders.procurement.gov.ge/public/?go=718900&lang=ge',
      notes: 'გამოცხადებულია · ტრენინგ-მომსახურება (23,400 ₾).',
      status: 'active',
      isDemo: false,
    },
    {
      id: 'real-718399',
      code: 'NAT260026708',
      title: 'ბაზრის კვლევა და სტატისტიკური კვლევის მომსახურება (CPV 79300000)',
      buyer: 'თბილისის სახელმწიფო სამედიცინო უნივერსიტეტი',
      kind: 'market_research',
      category: 'training_consulting',
      cpv: '79300000',
      publishedAt: '2026-12-08',
      deadlineAt: '2026-12-16',
      budgetGel: 2720,
      url: 'https://tenders.procurement.gov.ge/public/?go=718399&lang=ge',
      notes: 'გამოცხადებულია · კვლევითი ტენდერი (2,720 ₾).',
      status: 'active',
      isDemo: false,
    },
  ];
}
