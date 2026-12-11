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

export const PROCUREMENT_PORTAL_URL = 'https://tenders.procurement.gov.ge/';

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
  const today = todayISO();
  return [
    {
      id: 'demo-td-1',
      code: 'NAT26-DEMO001',
      title: 'აჭარის ტურისტული მარშრუტების პრომო ვიდეო და დრონ-გადაღება',
      buyer: 'აჭარის ტურიზმისა და კურორტების დეპარტამენტი',
      kind: 'tender',
      category: 'media_drone',
      cpv: '92111200',
      publishedAt: today,
      deadlineAt: futureDateISO(6),
      budgetGel: 18500,
      url: PROCUREMENT_PORTAL_URL,
      notes: 'საიმიჯო ვიდეო რგოლები, აერო გადაღება დრონით და მონტაჟი.',
      status: 'active',
      isDemo: true,
    },
    {
      id: 'demo-td-2',
      code: 'MRS26-DEMO002',
      title: 'ბაზრის კვლევა: ახალგაზრდული მეწარმეობისა და ციფრული უნარების ტრენინგ-პროგრამა',
      buyer: 'სსიპ ბათუმის მუნიციპალური ახალგაზრდული ცენტრი',
      kind: 'market_research',
      category: 'training_consulting',
      cpv: '80500000',
      publishedAt: today,
      deadlineAt: futureDateISO(4),
      budgetGel: 9800,
      url: PROCUREMENT_PORTAL_URL,
      notes: '3-დღიანი პრაქტიკული ვორქშოფი და მენტორინგი ბათუმში.',
      status: 'active',
      isDemo: true,
    },
    {
      id: 'demo-td-3',
      code: 'NAT26-DEMO003',
      title: 'საერთაშორისო დელეგაციების საველე ტურებისა და გიდის მომსახურება აჭარაში',
      buyer: 'ა(ა)იპ ტურიზმის განვითარების ცენტრი',
      kind: 'tender',
      category: 'tourism_events',
      cpv: '63510000',
      publishedAt: today,
      deadlineAt: futureDateISO(11),
      budgetGel: 24000,
      url: PROCUREMENT_PORTAL_URL,
      notes: 'ინგლისურენოვანი და რუსულენოვანი სერტიფიცირებული გიდები + ლოჯისტიკა.',
      status: 'active',
      isDemo: true,
    },
    {
      id: 'demo-td-4',
      code: 'NAT26-DEMO004',
      title: 'მუნიციპალური კულტურული პორტალის ვებ-ინტერფეისის დიზაინი და განახლება',
      buyer: 'ქ. ბათუმის მერია',
      kind: 'tender',
      category: 'web_digital',
      cpv: '72413000',
      publishedAt: today,
      deadlineAt: futureDateISO(9),
      budgetGel: 14200,
      url: PROCUREMENT_PORTAL_URL,
      notes: 'ორენოვანი ადაპტური ვებ-ინტერფეისი და კონტენტის სტრუქტურა.',
      status: 'active',
      isDemo: true,
    },
    {
      id: 'demo-td-5',
      code: 'MRS26-DEMO005',
      title: 'ბაზრის კვლევა: სალაშქრო და გარე ღონისძიებების ლოჯისტიკური უზრუნველყოფა',
      buyer: 'დაცული ტერიტორიების სააგენტო',
      kind: 'market_research',
      category: 'logistics_supply',
      cpv: '60100000',
      publishedAt: today,
      deadlineAt: futureDateISO(14),
      budgetGel: 11500,
      url: PROCUREMENT_PORTAL_URL,
      notes: 'საველე ბანაკის ორგანიზება, ტრანსპორტირება და უსაფრთხოების კოორდინაცია.',
      status: 'active',
      isDemo: true,
    },
  ];
}
