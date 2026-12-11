import type {
  CoverLetterTemplateConfig,
  CoverLetterTemplateKey,
  Lang,
  LocalizedCV,
  PresetKey,
  VacancyPresetConfig,
} from '../data/cv';

export interface MatchAnalysisResult {
  presetUsed: PresetKey;
  clTemplateUsed: CoverLetterTemplateKey;
  matchedKeywords: string[];
  suggestedSkills: string[];
}

interface TrackRule {
  track: PresetKey;
  stems: string[];
  displayKa: string;
  displayEn: string;
}

const TRACK_RULES: TrackRule[] = [
  {
    track: 'operations',
    stems: ['ოპერაც', 'ობიექტ', 'ფილიალ', 'ადმინისტრ', 'facility', 'operations', 'branch', 'office manager'],
    displayKa: 'ოპერაციების მართვა',
    displayEn: 'Operations Management',
  },
  {
    track: 'operations',
    stems: ['ტერმინალ', 'თვითმომსახურ', 'ტექნიკურ', 'მონიტორ', 'ინვენტარ', 'მატერიალურ', 'terminal', 'inventory', 'asset', 'maintenance'],
    displayKa: 'ტერმინალები & აქტივები',
    displayEn: 'Terminals & Asset Control',
  },
  {
    track: 'operations',
    stems: ['უსაფრთხ', 'რისკ', 'სტანდარტ', 'ხარისხ', 'კონტროლ', 'safety', 'security', 'compliance', 'quality', 'risk'],
    displayKa: 'უსაფრთხოება & სტანდარტები',
    displayEn: 'Safety & Quality Standards',
  },
  {
    track: 'operations',
    stems: ['გუნდ', 'პერსონალ', 'კოორდინ', 'ზედამხედველ', 'მოხალის', 'team', 'staff', 'supervis', 'coordinat'],
    displayKa: 'გუნდის კოორდინაცია',
    displayEn: 'Team Supervision',
  },
  {
    track: 'operations',
    stems: ['ლოჯისტიკ', 'მომარაგ', 'შესყიდვ', 'მიმწოდებ', 'მომწოდებ', 'logistics', 'supply', 'vendor', 'procurement'],
    displayKa: 'ლოჯისტიკა & მომწოდებლები',
    displayEn: 'Logistics & Vendors',
  },
  {
    track: 'tourism',
    stems: ['ტურიზმ', 'ტურისტ', 'გიდ', 'მარშრუტ', 'სალაშქრ', 'ექსკურს', 'tourism', 'tour ', 'guide', 'trekking', 'hiking', 'itinerary'],
    displayKa: 'ტურიზმი & გიდი',
    displayEn: 'Tourism & Guiding',
  },
  {
    track: 'tourism',
    stems: ['სასტუმრ', 'კურორტ', 'სტუმარ', 'მასპინძლ', 'ჯავშან', 'ჯავშნ', 'hotel', 'resort', 'hospitality', 'guest', 'booking'],
    displayKa: 'სტუმარმასპინძლობა & კურორტი',
    displayEn: 'Hospitality & Resort Ops',
  },
  {
    track: 'digital',
    stems: ['მარკეტინგ', 'ციფრულ', 'ბრენდ', 'რეკლამ', 'კამპანი', 'marketing', 'digital', 'brand', 'campaign', 'ads', 'pixel', 'seo'],
    displayKa: 'ციფრული მარკეტინგი',
    displayEn: 'Digital Marketing',
  },
  {
    track: 'digital',
    stems: ['სოციალურ', 'ქოფირაით', 'კონტენტ', 'ვიდეო', 'დრონ', 'ფოტო', 'social media', 'smm', 'copywrit', 'content', 'video', 'drone'],
    displayKa: 'კონტენტი & SMM',
    displayEn: 'Content & Social Media',
  },
  {
    track: 'digital',
    stems: ['ვებ', 'დიზაინ', 'ინტერფეის', 'ui', 'ux', 'photoshop', 'illustrator', 'html', 'css', 'web', 'design', 'ai '],
    displayKa: 'UI/UX & ვებ-ტექნოლოგიები',
    displayEn: 'UI/UX & Web Tech',
  },
];

interface DetectableSkill {
  stems: string[];
  ka: string;
  en: string;
}

const DETECTABLE_EXTRA_SKILLS: DetectableSkill[] = [
  { stems: ['crm', 'სრმ'], ka: 'CRM სისტემები', en: 'CRM Systems' },
  { stems: ['kpi'], ka: 'KPI ანალიზი და შესრულება', en: 'KPI Tracking & Execution' },
  { stems: ['b2b'], ka: 'B2B მოლაპარაკებები და გაყიდვები', en: 'B2B Sales & Partnerships' },
  { stems: ['ინვენტარიზ', 'inventory'], ka: 'ინვენტარიზაცია და მარაგების კონტროლი', en: 'Inventory & Stock Control' },
  { stems: ['შესყიდვ', 'procurement'], ka: 'შესყიდვების კოორდინაცია', en: 'Procurement Coordination' },
  { stems: ['მართვის მოწმობ', 'driving license', 'b კატეგორი'], ka: 'მართვის მოწმობა (B კატეგორია)', en: 'Driver’s License (Category B)' },
  { stems: ['ბიუჯეტ', 'budget'], ka: 'ბიუჯეტირება და ხარჯების კონტროლი', en: 'Budgeting & Cost Control' },
  { stems: ['canva'], ka: 'Canva Design', en: 'Canva Design' },
  { stems: ['figma'], ka: 'Figma (UI/UX)', en: 'Figma (UI/UX)' },
  { stems: ['jira', 'trello', 'asana'], ka: 'Jira / Trello პროექტების მართვა', en: 'Jira / Trello Project Tracking' },
  { stems: ['1c', '1ს', 'საბუღალტრ', 'erp'], ka: 'ERP / საბუღალტრო სისტემები', en: 'ERP & Accounting Software' },
  { stems: ['სერვის', 'მომსახურებ', 'customer service', 'client'], ka: 'მომხმარებელთა სერვისის სტანდარტები', en: 'Customer Service Excellence' },
  { stems: ['ტრენინგ', 'მენტორ', 'ქოუჩ', 'training', 'onboarding'], ka: 'პერსონალის ტრენინგი და ონბორდინგი', en: 'Staff Training & Onboarding' },
];

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function scoreTextAgainstJob(text: string, jobTokens: string[], fullJobLower: string): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const tok of jobTokens) {
    if (lower.includes(tok)) score += 2;
  }
  for (const rule of TRACK_RULES) {
    const jobHasRule = rule.stems.some((s) => fullJobLower.includes(s));
    const itemHasRule = rule.stems.some((s) => lower.includes(s));
    if (jobHasRule && itemHasRule) score += 4;
  }
  return score;
}

export function applyCoverLetterTemplate(
  cv: LocalizedCV,
  tpl: CoverLetterTemplateConfig,
  companyInput: string,
  roleInput: string
): void {
  const company = companyInput.trim() || cv.coverLetter.company;
  const role = roleInput.trim() || cv.coverLetter.role;
  const replaceVars = (s: string): string =>
    s.replace(/\{company\}/g, company).replace(/\{role\}/g, role);

  cv.coverLetter.company = company;
  cv.coverLetter.role = role;
  cv.coverLetter.date = new Date().toLocaleDateString('ka-GE');
  cv.coverLetter.subject = replaceVars(tpl.subject);
  cv.coverLetter.greeting = replaceVars(tpl.greeting);
  cv.coverLetter.paragraphs = tpl.paragraphs.map(replaceVars);
  cv.coverLetter.closing = replaceVars(tpl.closing);
}

export function analyzeAndTailorVacancy(params: {
  jobText: string;
  company: string;
  roleTitle: string;
  masterData: Record<Lang, LocalizedCV>;
  targetStateData: Record<Lang, LocalizedCV>;
  presets: Record<PresetKey, Record<Lang, VacancyPresetConfig>>;
  clTemplates: Record<CoverLetterTemplateKey, Record<Lang, CoverLetterTemplateConfig>>;
  activeLang: Lang;
}): MatchAnalysisResult {
  const combinedInput = `${params.roleTitle} ${params.company} ${params.jobText}`.toLowerCase();
  const rawWords = combinedInput
    .split(/[^\p{L}\p{N}+/-]+/u)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4);
  const uniqueTokens = Array.from(new Set(rawWords.map((w) => w.slice(0, 7)))).slice(0, 80);

  const trackScores: Record<PresetKey, number> = {
    full: 1,
    operations: 0,
    digital: 0,
    tourism: 0,
  };

  const matchedKeywords: string[] = [];

  for (const rule of TRACK_RULES) {
    if (rule.stems.some((stem) => combinedInput.includes(stem))) {
      trackScores[rule.track] += 3;
      const label = params.activeLang === 'ka' ? rule.displayKa : rule.displayEn;
      if (!matchedKeywords.includes(label)) {
        matchedKeywords.push(label);
      }
    }
  }

  let bestPreset: PresetKey = 'operations';
  let bestScore = trackScores.operations;
  for (const candidate of ['digital', 'tourism'] as PresetKey[]) {
    if (trackScores[candidate] > bestScore) {
      bestPreset = candidate;
      bestScore = trackScores[candidate];
    }
  }
  if (bestScore === 0) {
    bestPreset = 'full';
  }

  const isInternationalOrNgo = [
    'undp',
    'usaid',
    'ngo',
    'erasmus',
    'დონორ',
    'გრანტ',
    'არასამთავრობო',
    'საერთაშორისო ორგანიზაცი',
    'მუნიციპალ',
    'ახალგაზრდ',
  ].some((s) => combinedInput.includes(s));

  const clTemplateUsed: CoverLetterTemplateKey = isInternationalOrNgo
    ? 'international'
    : bestPreset === 'digital'
      ? 'digital'
      : bestPreset === 'tourism'
        ? 'tourism'
        : 'operations';

  // Tailor both KA and EN cleanly from master
  for (const lang of ['ka', 'en'] as Lang[]) {
    const masterCv = deepClone(params.masterData[lang]);
    const presetCfg = params.presets[bestPreset][lang];
    const dest = params.targetStateData[lang];

    dest.hidePhone = false; // Show phone when preparing a tailored vacancy application
    dest.hiddenSections = deepClone(presetCfg.hiddenSections || { endorsements: true });

    // If public sector / bank / formal corporate mentioned, enable endorsements automatically
    if (
      ['hr.gov.ge', 'საჯარო', 'სამინისტრო', 'სსიპ', 'ბანკ', 'bank', 'apostille', 'რეკომენდაც'].some(
        (s) => combinedInput.includes(s)
      )
    ) {
      dest.hiddenSections.endorsements = false;
    }

    if (params.roleTitle.trim()) {
      const coreSuffix =
        lang === 'ka'
          ? bestPreset === 'digital'
            ? 'ციფრული სტრატეგია · UI/UX · პროექტების მართვა'
            : bestPreset === 'tourism'
              ? 'სერტიფიცირებული გიდი · პარტნიორები & ლოჯისტიკა'
              : 'ოპერაციების მართვა · გუნდის კოორდინაცია · სერვისის სტანდარტები'
          : bestPreset === 'digital'
            ? 'Digital Strategy · UI/UX · Project Delivery'
            : bestPreset === 'tourism'
              ? 'Certified Guide · Partnerships & Field Logistics'
              : 'Operations Leadership · Team Supervision · Service Standards';
      dest.headline = `${params.roleTitle.trim()} · ${coreSuffix}`;
    } else {
      dest.headline = presetCfg.headline;
    }
    dest.summary = presetCfg.summary;

    // Score & order Experience + auto-inject matching Bullet Bank highlights
    const scoredExp = masterCv.experience.map((exp, idx) => {
      const blob = `${exp.role} ${exp.organization} ${exp.highlights.join(' ')}`;
      let s = scoreTextAgainstJob(blob, uniqueTokens, combinedInput);
      // Inject matching bulletBank items
      if (exp.bulletBank) {
        for (const bb of exp.bulletBank) {
          const bbScore = scoreTextAgainstJob(`${bb.tag} ${bb.text}`, uniqueTokens, combinedInput);
          if (bbScore >= 4 && !exp.highlights.includes(bb.text)) {
            exp.highlights.push(bb.text);
            s += 3;
          }
        }
      }
      return { exp, score: s, origIdx: idx };
    });

    scoredExp.sort((a, b) => b.score - a.score || a.origIdx - b.origIdx);
    dest.experience = scoredExp.map(({ exp }, i) => ({
      ...exp,
      hidden: i >= 5 && exp.id === 'exp-early',
    }));

    // Score & filter Certificates (keep top relevant 6–10 visible)
    const presetHiddenSet = new Set(presetCfg.hiddenIds || []);
    const scoredCerts = masterCv.certificates.map((cert, idx) => {
      const blob = `${cert.title} ${cert.issuer} ${cert.detail || ''} ${cert.category}`;
      const s = scoreTextAgainstJob(blob, uniqueTokens, combinedInput);
      return { cert, score: s, origIdx: idx };
    });
    scoredCerts.sort((a, b) => b.score - a.score || a.origIdx - b.origIdx);
    dest.certificates = scoredCerts.map(({ cert, score }, i) => ({
      ...cert,
      hidden: score === 0 ? presetHiddenSet.has(cert.id) || i >= 8 : false,
    }));

    // Score & order Skill Groups
    const scoredSkills = masterCv.skills.map((grp, idx) => {
      const blob = `${grp.category} ${grp.items.join(' ')}`;
      const s = scoreTextAgainstJob(blob, uniqueTokens, combinedInput);
      return { grp, score: s, origIdx: idx };
    });
    scoredSkills.sort((a, b) => b.score - a.score || a.origIdx - b.origIdx);
    dest.skills = scoredSkills.map(({ grp }) => ({ ...grp, hidden: false }));

    dest.education = deepClone(masterCv.education);
    dest.leadership = deepClone(masterCv.leadership);
    dest.projects = deepClone(masterCv.projects);
    dest.endorsements = deepClone(masterCv.endorsements);
    dest.languages = deepClone(masterCv.languages);

    applyCoverLetterTemplate(
      dest,
      params.clTemplates[clTemplateUsed][lang],
      params.company,
      params.roleTitle
    );
  }

  // Detect extra skills mentioned in vacancy that aren't already in activeLang's skill chips
  const existingSkillsLower = params.targetStateData[params.activeLang].skills
    .flatMap((g) => g.items)
    .join(' ')
    .toLowerCase();

  const suggestedSkills: string[] = [];
  for (const extra of DETECTABLE_EXTRA_SKILLS) {
    if (extra.stems.some((st) => combinedInput.includes(st))) {
      const label = params.activeLang === 'ka' ? extra.ka : extra.en;
      const checkStem = extra.stems[0] || label.toLowerCase();
      if (!existingSkillsLower.includes(checkStem.toLowerCase())) {
        suggestedSkills.push(label);
      }
    }
  }

  return {
    presetUsed: bestPreset,
    clTemplateUsed,
    matchedKeywords,
    suggestedSkills,
  };
}
