// ============================================================================
// Personal CV & Private Vacancy Studio Data — Beka Gelashvili
// Populated from verified OneDrive CV records, diplomas & certificates.
// ============================================================================

export type Lang = 'ka' | 'en';
export type CertificateCategory = 'tourism' | 'digital' | 'business';
export type PresetKey = 'full' | 'operations' | 'digital' | 'tourism';
export type CoverLetterTemplateKey = 'operations' | 'digital' | 'tourism' | 'international';
export type LayoutMode = 'visual' | 'ats';
export type DensityMode = 'normal' | 'compact';
export type PhotoMode = 'portrait' | 'github' | 'custom' | 'none';
export type DocMode = 'cv' | 'cover-letter' | 'youth' | 'grants' | 'tenders' | 'ai' | 'integrations';
export type ApplicationStatus = 'sent' | 'interview' | 'offer' | 'rejected';
export type ColorThemeKey = 'forest' | 'navy' | 'graphite' | 'terracotta' | 'plum';
export type FontKey =
  | 'default'
  | 'bpg-sans'
  | 'bpg-glaho'
  | 'bpg-dejavusans'
  | 'bpg-dejavuserif'
  | 'bpg-excelsior';

export type SectionKey =
  | 'experience'
  | 'certificates'
  | 'endorsements'
  | 'education'
  | 'leadership'
  | 'projects'
  | 'skills'
  | 'languages';

export interface BulletBankItem {
  tag: string;
  text: string;
}

export interface ExperienceItem {
  id: string;
  hidden?: boolean;
  role: string;
  organization: string;
  period: string;
  location: string;
  highlights: string[];
  bulletBank?: BulletBankItem[];
}

export interface CertificateItem {
  id: string;
  hidden?: boolean;
  title: string;
  issuer: string;
  date: string;
  category: CertificateCategory;
  detail?: string;
  proofUrl?: string;
}

export interface EndorsementItem {
  id: string;
  hidden?: boolean;
  title: string;
  issuer: string;
  date: string;
  detail: string;
  proofUrl?: string;
}

export interface ProjectItem {
  id: string;
  hidden?: boolean;
  name: string;
  url: string;
  tag: string;
  description: string;
}

export interface SkillGroup {
  id: string;
  hidden?: boolean;
  category: string;
  items: string[];
}

export interface EducationItem {
  id: string;
  hidden?: boolean;
  degree: string;
  institution: string;
  period: string;
  note?: string;
}

export interface LanguageSkill {
  id: string;
  hidden?: boolean;
  name: string;
  level: string;
}

export interface LeadershipItem {
  id: string;
  hidden?: boolean;
  role: string;
  organization: string;
  period: string;
}

export interface CoverLetterData {
  company: string;
  role: string;
  recipient: string;
  date: string;
  subject: string;
  greeting: string;
  paragraphs: string[];
  closing: string;
  signature: string;
}

export interface EditorUILabels {
  editButton: string;
  doneButton: string;
  lockStudioButton: string;
  docModeCV: string;
  docModeCL: string;
  presetsLabel: string;
  presets: Record<PresetKey, string>;
  layoutLabel: string;
  layoutVisual: string;
  layoutAts: string;
  densityNormal: string;
  densityCompact: string;
  photoLabel: string;
  photoPortrait: string;
  photoGithub: string;
  photoUpload: string;
  photoNone: string;
  themeLabel: string;
  themes: Record<ColorThemeKey, string>;
  fontLabel: string;
  fonts: Record<FontKey, string>;
  accentColorLabel: string;
  brightnessLabel: string;
  formatLabel: string;
  addLinkButton: string;
  unlinkButton: string;
  linkPrompt: string;
  matcherToggle: string;
  matcherTitle: string;
  matcherCompanyPlaceholder: string;
  matcherRolePlaceholder: string;
  matcherTextPlaceholder: string;
  matcherRunButton: string;
  matcherMatchedLabel: string;
  matcherMissingLabel: string;
  appLogToggle: string;
  appLogTitle: string;
  appLogAddButton: string;
  appLogUrlPlaceholder: string;
  appLogOpenButton: string;
  appLogEmpty: string;
  appStatusLabels: Record<ApplicationStatus, string>;
  clTemplatesLabel: string;
  clAddParagraph: string;
  bulletBankToggle: string;
  proofLinkPrompt: string;
  proofLinkLabel: string;
  verifyLabel: string;
  savedVersionsLabel: string;
  savedPlaceholder: string;
  saveVersionButton: string;
  deleteVersionButton: string;
  exportJsonButton: string;
  importJsonButton: string;
  resetButton: string;
  resetConfirm: string;
  savePrompt: string;
  addItem: string;
  addBullet: string;
  addSkill: string;
  addSkillPrompt: string;
  showSection: string;
  hideSection: string;
  showItem: string;
  hideItem: string;
  moveUp: string;
  moveDown: string;
  deleteItem: string;
  editHint: string;
  togglePhoneShow: string;
  togglePhoneHide: string;
  newExperience: Omit<ExperienceItem, 'id'>;
  newCertificate: Omit<CertificateItem, 'id'>;
  newEndorsement: Omit<EndorsementItem, 'id'>;
  newEducation: Omit<EducationItem, 'id'>;
  newLeadership: Omit<LeadershipItem, 'id'>;
  newProject: Omit<ProjectItem, 'id'>;
  newSkillGroup: Omit<SkillGroup, 'id'>;
  newLanguage: Omit<LanguageSkill, 'id'>;
}

export interface LocalizedCV {
  pageTitle: string;
  metaDescription: string;
  name: string;
  headline: string;
  availability: string;
  location: string;
  hidePhone?: boolean;
  hideEmail?: boolean;
  hideLinkedin?: boolean;
  hideGithub?: boolean;
  hideWebsite?: boolean;
  hiddenSections?: Partial<Record<SectionKey, boolean>>;
  summaryTitle: string;
  summary: string;
  contactTitle: string;
  phoneLabel: string;
  emailLabel: string;
  copyEmailLabel: string;
  copiedEmailLabel: string;
  linkedinLabel: string;
  githubLabel: string;
  websiteLabel: string;
  printButtonLabel: string;
  experienceTitle: string;
  experience: ExperienceItem[];
  certificatesTitle: string;
  certificateFilters: {
    all: string;
    tourism: string;
    digital: string;
    business: string;
  };
  certificates: CertificateItem[];
  endorsementsTitle: string;
  endorsements: EndorsementItem[];
  projectsTitle: string;
  projects: ProjectItem[];
  educationTitle: string;
  education: EducationItem[];
  leadershipTitle: string;
  leadership: LeadershipItem[];
  skillsTitle: string;
  skills: SkillGroup[];
  languagesTitle: string;
  languages: LanguageSkill[];
  coverLetter: CoverLetterData;
  footerNote: string;
  ui: EditorUILabels;
}

export interface VacancyPresetConfig {
  headline: string;
  summary: string;
  hiddenSections?: Partial<Record<SectionKey, boolean>>;
  hiddenIds?: string[];
  experienceOrder?: string[];
  skillsOrder?: string[];
}

export interface CoverLetterTemplateConfig {
  label: string;
  subject: string;
  greeting: string;
  paragraphs: string[];
  closing: string;
}

export const profileMeta = {
  phone: '+995 557 204 307',
  phoneHref: 'tel:+995557204307',
  email: 'beqa.gelashvili.2@gmail.com',
  linkedinUrl: 'https://www.linkedin.com/in/beka-gelashvili',
  linkedinHandle: 'linkedin.com/in/beka-gelashvili',
  githubUrl: 'https://github.com/bekagelashvili',
  githubHandle: '@bekagelashvili',
  siteUrl: 'https://bekagelashvili.github.io',
  avatarUrl: 'https://avatars.githubusercontent.com/u/61291277?v=4',
  portraitUrl: '/beka-portrait.jpg',
};

export const cvData: Record<Lang, LocalizedCV> = {
  ka: {
    pageTitle: 'ბექა გელაშვილი — პერსონალური CV / რეზიუმე',
    metaDescription:
      'ბექა გელაშვილის პერსონალური CV — ოპერაციებისა და პროექტების მენეჯერი, ციფრული სტრატეგი, ვებ-დიზაინერი და სერტიფიცირებული გიდი.',
    name: 'ბექა გელაშვილი',
    headline: 'ოპერაციებისა და პროექტების მენეჯერი · ციფრული სტრატეგი · სერტიფიცირებული გიდი',
    availability: 'ღიაა სტრატეგიული პარტნიორობებისა და პროექტებისთვის',
    location: 'ბათუმი / თბილისი, საქართველო',
    hidePhone: true,
    hiddenSections: { endorsements: true },
    summaryTitle: 'პროფესიული პროფილი',
    summary:
      '10+ წლიანი მრავალპროფილური გამოცდილება ოპერაციების მართვაში (საქართველოს ბანკი, მსოფლიო საჭადრაკო ოლიმპიადა — 100–200 მოხალისის კოორდინაცია, UNDP), სათავგადასავლო ტურიზმსა და პარტნიორებთან ურთიერთობაში (LTD Pin Georgia, GMGA საფეხმავლო გამყოლი, აჭარის დაცული ტერიტორიების გიდი), ასევე ციფრულ სტრატეგიასა და ვებ-ინტერფეისების დიზაინში (ბსუ დიპლომი, GITA/GeoLab UI/UX, Google Digital Garage, EBRD Going Digital, Minimalism.ge).',
    contactTitle: 'კონტაქტი',
    phoneLabel: 'ტელეფონი',
    emailLabel: 'ელფოსტა',
    copyEmailLabel: 'კოპირება',
    copiedEmailLabel: 'დაკოპირდა',
    linkedinLabel: 'LinkedIn',
    githubLabel: 'GitHub',
    websiteLabel: 'ვებ-მისამართი',
    printButtonLabel: 'PDF / ბეჭდვა',
    experienceTitle: 'სამუშაო გამოცდილება',
    experience: [
      {
        id: 'exp-pin-georgia',
        role: 'ტურის ორგანიზატორი, გიდი და პარტნიორებთან ურთიერთობის მენეჯერი',
        organization: 'LTD Pin Georgia / დამოუკიდებელი ტურ-ოპერაციები',
        period: '2018 – დღემდე',
        location: 'ბათუმი, საქართველო',
        highlights: [
          'საქართველოს მასშტაბით სალაშქრო და კულტურული ტურების წაძღოლა, სტუმრების მიღება, ინფორმირება და პრობლემების ადგილზე გადაჭრა.',
          'საერთაშორისო პარტნიორებთან, სასტუმროებთან, რესტორნებთან და მიმწოდებლებთან კომუნიკაცია; კომპანიის წარდგენა საერთაშორისო გამოფენებზე.',
          'ჯავშნების, ლოჯისტიკის, ანგარიშსწორებისა და ოპერაციული დოკუმენტაციის სრული მართვა.',
        ],
        bulletBank: [
          {
            tag: '#B2B / გაყიდვები',
            text: 'საერთაშორისო ტურისტულ გამოფენებში მონაწილეობა, ახალი B2B პარტნიორების მოზიდვა და გრძელვადიანი კონტრაქტების მოლაპარაკება.',
          },
          {
            tag: '#უსაფრთხოება / საველე',
            text: 'მაღალმთიან და დაცულ ტერიტორიებზე ჯგუფის უსაფრთხოების, სატრანსპორტო ლოჯისტიკისა და საგანგებო სიტუაციების მართვა.',
          },
          {
            tag: '#სერვისი / სტუმარმასპინძლობა',
            text: 'VIP და საერთაშორისო ჯგუფების მაღალი სტანდარტით მომსახურება და სასტუმრო/რესტორნების ქსელთან ოპერატიული კოორდინაცია.',
          },
          {
            tag: '#OTA / პლატფორმები',
            text: 'Booking.com Extranet, Pulse, Airbnb Hosting, Agoda, Expedia და Vrbo პლატფორმების ყოველდღიური ადმინისტრირება და ჯავშნების სინქრონიზაცია.',
          },
        ],
      },
      {
        id: 'exp-minimalism',
        role: 'დამფუძნებელი და პროექტების მენეჯერი',
        organization: 'Minimalism.ge',
        period: '2024 – დღემდე',
        location: 'ბათუმი, საქართველო',
        highlights: [
          'ბრენდის სტრატეგიის, კონვერსიაზე ორიენტირებული ვებ-გვერდების და ციფრული კამპანიების დაგეგმვა და შესრულება.',
          'AI ავტომატიზაციის და მულტიპლატფორმული კონტენტის სისტემების დანერგვა ბიზნეს-ოპერაციებისთვის.',
        ],
        bulletBank: [
          {
            tag: '#Ads / ანალიტიკა',
            text: 'Google Ads და Meta Pixel კამპანიების გამართვა, აუდიტორიის სეგმენტაცია და კონვერსიის ოპტიმიზაცია.',
          },
          {
            tag: '#ვიდეო / დრონი',
            text: 'სარეკლამო ვიდეო-კონტენტის, დრონით გადაღებისა და ქოფირაითინგის სრული წარმოება ბრენდებისთვის.',
          },
        ],
      },
      {
        id: 'exp-ai-sapiens',
        role: 'პროექტის ავტორი და დირექტორი — „AI vs Sapiens“',
        organization: 'ბათუმის მერია · Youth Center',
        period: '2023',
        location: 'ბათუმი, საქართველო',
        highlights: [
          'ბათუმის მერიის დაფინანსებით განხორციელებული საგანმანათლებლო პროექტის ადმინისტრაციული პროცესების სრული მართვა.',
          '14 მონაწილისა და 4 მოწვეული სპიკერის კოორდინაცია.',
        ],
      },
      {
        id: 'exp-undp',
        role: 'პროგრამის კოორდინატორი და მეწარმეობის ტრენერი',
        organization: 'Sunny House / UNDP — სსიპ კოლეჯი „ახალი ტალღა“',
        period: '2022 – 2023',
        location: 'ქობულეთი, საქართველო',
        highlights: [
          '10+ ადამიანისგან შემდგარი ახალგაზრდული გუნდის ყოველდღიური მუშაობის ორგანიზება, მეწარმეობის ტრენინგები და პროექტების წერა.',
          'მიღწევა: ქობულეთში ახალგაზრდული სივრცის შექმნა და სტუდენტური პროექტის „აერა“ გაშვება მუნიციპალიტეტის ყოველწლიური მხარდაჭერით.',
        ],
        bulletBank: [
          {
            tag: '#ადმინისტრირება',
            text: 'დონორ და მუნიციპალურ ორგანიზაციებთან ოფიციალური კომუნიკაცია, განრიგებისა და საანგარიშო დოკუმენტაციის წარმოება.',
          },
          {
            tag: '#ტრენერობა',
            text: 'ბიზნეს-მოდელის ტილოს (BMC), პრეზენტაციისა და კომერციული იდეების რეალიზების პრაქტიკული ვორქშოფების ჩატარება.',
          },
        ],
      },
      {
        id: 'exp-chess',
        role: 'მოხალისეთა მართვის მენეჯერი — მსოფლიო ოლიმპიადა',
        organization: 'საქართველოს ჭადრაკის ფედერაცია',
        period: '2017 – 2018',
        location: 'ბათუმი, საქართველო',
        highlights: [
          '100–200 მოხალისისგან შემდგარი გუნდის შერჩევა, გადამზადება, გრაფიკების მართვა და ყოველდღიური ზედამხედველობა.',
          'საერთაშორისო ღონისძიების სივრცეში (Venue) ოპერაციული სტანდარტების დაცვა.',
        ],
        bulletBank: [
          {
            tag: '#კრიზის-მენეჯმენტი',
            text: 'მაღალი დატვირთვის საერთაშორისო სივრცეში ნაკადების მართვა და არასტანდარტული ოპერაციული საკითხების მყისიერი მოგვარება.',
          },
        ],
      },
      {
        id: 'exp-bog',
        role: 'სერვისის ადმინისტრატორი',
        organization: 'საქართველოს ბანკი (Bank of Georgia)',
        period: '2016 – 2019',
        location: 'ბათუმი, საქართველო',
        highlights: [
          'ფილიალის ობიექტისა და მატერიალური აქტივების ყოველდღიური მართვა; თანამშრომელთა სამუშაო პროცესის ზედამხედველობა და კოორდინაცია.',
          'უსაფრთხოების სტანდარტების კონტროლი, საგანგებო სიტუაციების რისკ-შეფასება, დისტანციური სერვისების კონსულტაცია და ანგარიშგება.',
        ],
        bulletBank: [
          {
            tag: '#ტერმინალები / ტექნიკური',
            text: 'თვითმომსახურების ტერმინალების, დისტანციური საბანკო არხებისა და ფილიალის ტექნიკური ინფრასტრუქტურის გამართული მუშაობის მონიტორინგი.',
          },
          {
            tag: '#კლიენტთა სერვისი',
            text: 'სერვისცენტრში მომხმარებელთა ნაკადების მართვა, საჭიროებების პირველადი იდენტიფიცირება და მაღალი მომსახურების სტანდარტის უზრუნველყოფა.',
          },
          {
            tag: '#უსაფრთხოება / რისკები',
            text: 'ობიექტის უსაფრთხოების პროტოკოლების დაცვა, მატერიალური ფასეულობების აღრიცხვა და ხელმძღვანელობისთვის რეგულარული რეპორტინგი.',
          },
        ],
      },
      {
        id: 'exp-early',
        role: 'ადრეული პროექტები, PR და გაყიდვები',
        organization: 'Alliance Group Holding · Imedi L · Wings For Life · FESC',
        period: '2013 – 2016',
        location: 'თბილისი / ბათუმი, საქართველო',
        highlights: [
          '„Straight Line Masterclass by Jordan Belfort“ პროექტის კოორდინატორი (Alliance Group Holding, 2015); კორპორატიული გაყიდვების აგენტი (Imedi L, 2014).',
          'Wings For Life World Run — გუნდის ლიდერი და მოხალისეთა კოორდინატორი (2014–2015); FESC ილიაუნი — პროექტებისა და PR მენეჯერი (2013–2015).',
        ],
      },
    ],
    certificatesTitle: 'სერტიფიკატები და ლიცენზიები',
    certificateFilters: {
      all: 'ყველა',
      tourism: 'ტურიზმი და დრონი',
      digital: 'ციფრული და დიზაინი',
      business: 'ბიზნესი და ლიდერობა',
    },
    certificates: [
      {
        id: 'cert-ajara-guide',
        title: 'აჭარის დაცული ტერიტორიების გიდი (105 საათი)',
        issuer: 'აჭარის ტურიზმისა და კურორტების დეპარტამენტი',
        date: '2026',
        category: 'tourism',
        detail: 'თეორიულ-პრაქტიკული ტრენინგ-კურსი · UNESCO / დაცული ტერიტორიები',
      },
      {
        id: 'cert-gnta-social',
        title: 'სოციალური მედიის როლი ტურიზმის სექტორში',
        issuer: 'საქართველოს ტურიზმის ეროვნული ადმინისტრაცია (GNTA)',
        date: '2026',
        category: 'tourism',
      },
      {
        id: 'cert-trekking',
        title: 'საფეხმავლო გამყოლი (Trekking Guide)',
        issuer: 'სათავგადასავლო ტურიზმის სკოლა (ATS) & GMGA',
        date: '2025',
        category: 'tourism',
        detail: 'პროფესიული გადამზადების კურსი — წარჩინებით',
      },
      {
        id: 'cert-drone',
        title: 'დრონის (UAV) მართვის სერტიფიკატი',
        issuer: 'MakroAir Akademi & Turkish Aviation Academy (Erasmus+, თურქეთი)',
        date: '2025',
        category: 'tourism',
        detail: 'Unmanned Aerial Vehicle Training · სერტიფიკატი #251119-İHA-3404',
      },
      {
        id: 'cert-frame-video',
        title: 'Frame by Frame — Youth Video Advocates (Youthpass)',
        issuer: 'Erasmus+ / Dione Youth Organization (პაფოსი, კვიპროსი)',
        date: '2025',
        category: 'digital',
        detail: 'სთორითელინგი, ვიდეოგადაღება და მონტაჟი · ID: QU3C-75ER-5PW4-5Q18',
      },
      {
        id: 'cert-meta-pixel',
        title: 'Boost Your Marketing With Facebook Pixel',
        issuer: 'Meta Blueprint',
        date: '2023',
        category: 'digital',
      },
      {
        id: 'cert-ebrd',
        title: 'Going Digital Training for Georgian SMEs',
        issuer: 'EBRD & ევროკავშირი საქართველოსთვის',
        date: '2023',
        category: 'digital',
      },
      {
        id: 'cert-gita-smm',
        title: 'სოციალური მედიის მართვა და ქოფირაითინგი',
        issuer: 'GITA & ციფრული ინდუსტრიის აკადემია',
        date: '2021',
        category: 'digital',
      },
      {
        id: 'cert-google-garage',
        title: 'The Fundamentals of Digital Marketing',
        issuer: 'Google Digital Garage & IAB Europe',
        date: '2021',
        category: 'digital',
        detail: 'Cert ID: 5JS FAL GR4',
      },
      {
        id: 'cert-geolab-uiux',
        title: 'UI/UX დიზაინის კურსი',
        issuer: 'GITA & ჯეოლაბი (Leavingstone / GAU)',
        date: '2020',
        category: 'digital',
      },
      {
        id: 'cert-linkedin-video',
        title: 'Content Marketing: Videos',
        issuer: 'LinkedIn Learning',
        date: '2017',
        category: 'digital',
      },
      {
        id: 'cert-ukraine-se',
        title: 'Economic Inclusion Through Social Entrepreneurship — საუკეთესო ბიზნეს-გეგმა',
        issuer: 'Erasmus+ / INGRIV (ვინიცა, უკრაინა)',
        date: '2025',
        category: 'business',
        detail: 'ჯილდო საუკეთესო სოციალური საწარმოს ბიზნეს-გეგმისთვის (Youthpass)',
      },
      {
        id: 'cert-euroweek',
        title: 'EuroWeek School of Leaders — Youth Leader',
        issuer: 'Fundacja EuroWeek (პოლონეთი)',
        date: '2023',
        category: 'business',
        detail: 'ლიდერობა, კულტურული გაცვლა და ინგლისურენოვანი ვორქშოფები',
      },
      {
        id: 'cert-linkedin-econ',
        title: 'Managerial Economics (PMI Registered Education)',
        issuer: 'LinkedIn Learning',
        date: '2023',
        category: 'business',
        detail: 'Cert #AbJoS7_d15-nFe-RS5Bnl8pSnx-9',
      },
      {
        id: 'cert-usaid-mentorship',
        title: 'ინოვაციური მეწარმეობის მენტორობის პროგრამა',
        issuer: 'ბათუმის ამერიკული კუთხე / USAID',
        date: '2022',
        category: 'business',
      },
      {
        id: 'cert-additional',
        title: 'დამატებითი ტრენინგები, კონფერენციები და სერტიფიკატები',
        issuer: 'British Council · Sunny House · საქართველოს ბანკი · IBR · Jumpstart Georgia · Poland in EU',
        date: '2010–2023',
        category: 'business',
        detail:
          'ფინანსების მართვა, ბაზრის კვლევა (IBR), შრომის სამართალი (CSI/Nexia TA), Straight Line Masterclass, კონფერენცია „პოლონეთის 10 წელი ევროკავშირში“, GIS / Open Maps Caucasus',
      },
    ],
    endorsementsTitle: 'რეკომენდაციები და დამოწმებული დოკუმენტები',
    endorsements: [
      {
        id: 'end-bog',
        title: 'სს „საქართველოს ბანკი“ — ოფიციალური სარეკომენდაციო წერილი',
        issuer: 'ნ. ხორგუანი · საცალო საბანკო მომსახურების დეპარტამენტის დირექტორი',
        date: '11.02.2019',
        detail: '№ 28/1347 · ადმინისტრატორისა და სერვის-ადმინისტრატორის პოზიციები (12.2016 – 02.2019)',
      },
      {
        id: 'end-iliauni',
        title: 'აპოსტილით დამოწმებული ბაკალავრის დიპლომი — ბიზნესის ადმინისტრირება',
        issuer: 'ილიას სახელმწიფო უნივერსიტეტი (Ilia State University)',
        date: '2016',
        detail: 'ოფიციალური ქართულ-ინგლისური დანართით და აპოსტილით',
      },
      {
        id: 'end-bsu',
        title: 'აპოსტილით დამოწმებული დიპლომი — ვებ-ინტერფეისის დიზაინერი',
        issuer: 'ბათუმის შოთა რუსთაველის სახელმწიფო უნივერსიტეტი (BSU)',
        date: '2020',
        detail: 'III საფეხურის პროფესიული კვალიფიკაცია · აპოსტილით დამოწმებული',
      },
      {
        id: 'end-guide-status',
        title: 'ოფიციალური გიდის სერტიფიკატები და მცირე მეწარმის სტატუსი',
        issuer: 'GMGA / ATS · აჭარის ტურიზმის დეპარტამენტი · შემოსავლების სამსახური',
        date: '2025–2026',
        detail: 'საფეხმავლო გამყოლი, დაცული ტერიტორიების გიდი (105 სთ) და UAV დრონის სერტიფიკატი #251119-İHA-3404',
      },
    ],
    projectsTitle: 'რჩეული პროექტები (GitHub)',
    projects: [
      {
        id: 'proj-minimalism',
        name: 'minimalism.ge',
        url: 'https://github.com/bekagelashvili/minimalism.ge',
        tag: 'მარკეტინგი & ვები',
        description: 'მარკეტინგული სააგენტოს ვებსაიტი და ციფრული ბრენდინგის კონცეფცია.',
      },
      {
        id: 'proj-findy',
        name: 'Findy (Batumi Events)',
        url: 'https://github.com/bekagelashvili/Findy',
        tag: 'პროდუქტი & ივენთები',
        description: 'ბათუმში ღონისძიებებისა და აქტივობების აღმოჩენის ვებ-აპლიკაცია.',
      },
      {
        id: 'proj-github',
        name: 'GitHub პორტფოლიო',
        url: 'https://github.com/bekagelashvili',
        tag: 'ყველა რეპოზიტორი',
        description: 'საჯარო და ექსპერიმენტული ვებ-პროექტების სრული არქივი.',
      },
    ],
    educationTitle: 'განათლება',
    education: [
      {
        id: 'edu-bsu',
        degree: 'პროფესიული დიპლომი (III საფეხური) — ვებ-ინტერფეისის დიზაინი',
        institution: 'ბათუმის შოთა რუსთაველის სახელმწიფო უნივერსიტეტი (BSU)',
        period: '2019 – 2020',
      },
      {
        id: 'edu-iliauni',
        degree: 'ბაკალავრი — ბიზნესის ადმინისტრირება (მენეჯმენტი)',
        institution: 'ილიას სახელმწიფო უნივერსიტეტი',
        period: '2012 – 2016',
      },
      {
        id: 'edu-csb',
        degree: 'ბიზნესის სკოლის კურსი',
        institution: 'კავკასიის ბიზნესის სკოლა (CSB), ბათუმი',
        period: '2011 – 2012',
      },
    ],
    leadershipTitle: 'მოხალისეობა და სამოქალაქო ლიდერობა',
    leadership: [
      {
        id: 'lead-scout',
        role: 'სკაუტის ლიდერი',
        organization: 'აჭარის სკაუტური ორგანიზაცია',
        period: '2024 – დღემდე',
      },
      {
        id: 'lead-eu',
        role: 'საარჩევნო დამკვირვებელი',
        organization: 'EU სადამკვირვებლო მისია',
        period: '2024',
      },
      {
        id: 'lead-euroweek',
        role: 'Youth Leader',
        organization: 'EuroWeek School of Leaders (პოლონეთი)',
        period: '2023',
      },
      {
        id: 'lead-redcross',
        role: 'მოხალისე',
        organization: 'საქართველოს წითელი ჯვარი',
        period: '2021 – 2022',
      },
      {
        id: 'lead-jumpstart',
        role: 'GIS/GPS მოხალისე-კოორდინატორი',
        organization: 'Jumpstart Georgia — Open Maps Caucasus',
        period: '2010',
      },
    ],
    skillsTitle: 'უნარები და კომპეტენციები',
    skills: [
      {
        id: 'skill-ops',
        category: 'ოპერაციები და მართვა',
        items: [
          'ობიექტის და ოპერაციების მართვა',
          'გუნდის ზედამხედველობა (100–200+)',
          'პარტნიორებთან და მომწოდებლებთან ურთიერთობა',
          'ლოჯისტიკა და ივენთ-მენეჯმენტი',
          'პრობლემების ანალიზი და გადაჭრა',
          'ადმინისტრაციული ანგარიშგება',
          'რისკებისა და სტანდარტების კონტროლი',
        ],
      },
      {
        id: 'skill-digital',
        category: 'ციფრული მარკეტინგი, დიზაინი და მედია',
        items: [
          'Google Ads & Meta Pixel / Business Manager',
          'სოციალური მედია და ქოფირაითინგი',
          'UI/UX და ვებ-ინტერფეისის დიზაინი',
          'Adobe Photoshop & Illustrator (Advanced)',
          'ფოტო-ვიდეო გადაღება და დრონის პილოტირება',
        ],
      },
      {
        id: 'skill-tech',
        category: 'ტექნოლოგიები და საოფისე სისტემები',
        items: [
          'Microsoft Office (Word, Excel, PowerPoint, Outlook, Project)',
          'Google Workspace (Docs, Sheets, Slides)',
          'HTML / CSS / TypeScript / Astro',
          'Booking.com Extranet, Airbnb, Expedia, Agoda, Vrbo',
          'AI Workflows & ავტომატიზაცია',
          'საბუღალტრო და ციფრული დოკუმენტაცია',
        ],
      },
      {
        id: 'skill-soft',
        category: 'პიროვნული და საკომუნიკაციო უნარები',
        items: [
          'ინიციატიური და გადამწყვეტი',
          'ფაქტჩეკი და ანალიტიკური აზროვნება',
          'ზეწოლის ქვეშ სიმშვიდე',
          'საჯარო გამოსვლა და პრეზენტაცია',
          'ტრენერობა და პედაგოგიური გამოცდილება',
          'მოლაპარაკებების წარმოება',
        ],
      },
      {
        id: 'skill-interests',
        category: 'ინტერესები და ჰობი',
        hidden: true,
        items: [
          'სამთო ველოსპორტი და ლაშქრობა',
          'ფოტოგრაფია და დრონით გადაღება',
          'ფერწერა (სამოყვარულო)',
          'მაგიდის ჩოგბურთი და ფეხბურთი',
        ],
      },
    ],
    languagesTitle: 'ენები',
    languages: [
      { id: 'lang-ka', name: 'ქართული', level: 'მშობლიური' },
      { id: 'lang-en', name: 'ინგლისური', level: 'თავისუფლად (C1–C2)' },
      { id: 'lang-ru', name: 'რუსული', level: 'თავისუფლად (B2–C1)' },
      { id: 'lang-pl', name: 'პოლონური', level: 'საბაზისო (A1)' },
    ],
    coverLetter: {
      company: 'კომპანიის დასახელება',
      role: 'სასურველი პოზიცია',
      recipient: 'HR დეპარტამენტს / შერჩევის გუნდს',
      date: '2026',
      subject: 'განაცხადი პოზიციაზე: სასურველი პოზიცია',
      greeting: 'მოგესალმებით,',
      paragraphs: [
        'გიგზავნით ჩემს რეზიუმეს თქვენს კომპანიაში გამოცხადებულ პოზიციაზე. ჩემი 10+ წლიანი პრაქტიკული გამოცდილება აერთიანებს ობიექტებისა და ოპერაციების მართვას (საქართველოს ბანკი), დიდი გუნდების კოორდინაციას (100–200 მოხალისის მართვა მსოფლიო საჭადრაკო ოლიმპიადაზე, UNDP პროგრამები) და საერთაშორისო პარტნიორებთან ურთიერთობას.',
        'ყოველდღიურ საქმიანობაში გამოვირჩევი მაღალი პასუხისმგებლობით, რთულ სიტუაციებში სწრაფი და მშვიდი გადაწყვეტილებების მიღებით, სტანდარტების დაცვითა და თანამედროვე ციფრული/AI ინსტრუმენტების ეფექტური გამოყენებით.',
        'მოხარული ვიქნები, გასაუბრებაზე დეტალურად განვიხილოთ, თუ როგორ შემიძლია წვლილის შეტანა თქვენი გუნდის მიზნების მიღწევაში.',
      ],
      closing: 'პატივისცემით,',
      signature: 'ბექა გელაშვილი',
    },
    footerNote: 'ბექა გელაშვილი · პერსონალური CV',
    ui: {
      editButton: '✎ CV სტუდია',
      doneButton: '✓ დასრულება',
      lockStudioButton: '🔒 დამალვა',
      docModeCV: '📄 CV',
      docModeCL: '✉️ სამოტივაციო',
      presetsLabel: 'შაბლონი:',
      presets: {
        full: 'სრული CV',
        operations: 'ოპერაციები & მენეჯმენტი',
        digital: 'ციფრული & ვები',
        tourism: 'ტურიზმი & გიდი',
      },
      layoutLabel: 'ფორმატი:',
      layoutVisual: '2 სვეტი (ვიზუალური)',
      layoutAts: '1 სვეტი (ATS სკანერი)',
      densityNormal: 'სტანდარტული',
      densityCompact: '1 გვერდში ჩატევა',
      photoLabel: 'ფოტო:',
      photoPortrait: 'პორტრეტი',
      photoGithub: 'GitHub',
      photoUpload: '📷 ატვირთვა…',
      photoNone: 'უფოტო',
      themeLabel: 'თემა:',
      themes: {
        forest: 'მწვანე ედიტორიალი',
        navy: 'კორპორატიული ლურჯი',
        graphite: 'გრაფიტი',
        terracotta: 'თბილი ტერაკოტა',
        plum: 'იისფერი',
      },
      fontLabel: 'ფონტი:',
      fonts: {
        default: 'Noto Sans Georgian',
        'bpg-sans': 'BPG Sans (Drive)',
        'bpg-glaho': 'BPG Glaho Web (Drive)',
        'bpg-dejavusans': 'BPG DejaVu Sans (Drive)',
        'bpg-dejavuserif': 'BPG DejaVu Serif (Drive)',
        'bpg-excelsior': 'BPG Excelsior (Drive)',
      },
      accentColorLabel: 'ფერი:',
      brightnessLabel: 'სინათლე:',
      formatLabel: 'ტექსტი:',
      addLinkButton: '🔗 ლინკი',
      unlinkButton: 'ლინკის მოხსნა',
      linkPrompt: 'ჩასვით ბმული (https://...):',
      matcherToggle: '🎯 ვაკანსიაზე მორგება',
      matcherTitle: 'ვაკანსიის ტექსტზე ავტომატური მორგება (jobs.ge / LinkedIn)',
      matcherCompanyPlaceholder: 'კომპანია (მაგ: Best Western)',
      matcherRolePlaceholder: 'პოზიცია (მაგ: ოპერაციების მენეჯერი)',
      matcherTextPlaceholder: 'ჩასვით აქ ვაკანსიის მოთხოვნები და აღწერა…',
      matcherRunButton: '⚡ CV-ს ავტო-მორგება',
      matcherMatchedLabel: 'ნაპოვნი თანხვედრები:',
      matcherMissingLabel: 'ვაკანსიაში ნახსენები უნარები (დააკლიკეთ დასამატებლად):',
      appLogToggle: '📋 გაგზავნილების ისტორია',
      appLogTitle: 'სად რა გავაგზავნე — გაგზავნილი CV-ების არქივი',
      appLogAddButton: '+ ისტორიაში ჩანიშვნა',
      appLogUrlPlaceholder: 'ვაკანსიის ბმული (არასავალდებულო)',
      appLogOpenButton: '📂 ამ ვერსიის გახსნა',
      appLogEmpty: 'ჯერ ჩანიშნული განაცხადი არ არის. PDF-ის გაგზავნისას შეინახეთ აქ ზუსტი ასლი.',
      appStatusLabels: {
        sent: 'გაგზავნილი',
        interview: 'გასაუბრება',
        offer: 'შეთავაზება',
        rejected: 'დასრულებული',
      },
      clTemplatesLabel: 'წერილის შაბლონი:',
      clAddParagraph: '+ აბზაცის დამატება',
      bulletBankToggle: '🎯 აქცენტების ბანკი',
      proofLinkPrompt: 'ჩასვით დოკუმენტის/სერტიფიკატის ბმული (Drive / OneDrive / URL):',
      proofLinkLabel: '🔗 ბმული',
      verifyLabel: 'დოკუმენტი ↗',
      savedVersionsLabel: 'ვერსიები:',
      savedPlaceholder: 'შენახული ვერსია…',
      saveVersionButton: '💾 შენახვა',
      deleteVersionButton: 'წაშლა',
      exportJsonButton: '⬇ Backup',
      importJsonButton: '⬆ Restore',
      resetButton: '↺ საწყისი',
      resetConfirm: 'დავაბრუნოთ CV საწყის სრულ ვერსიაზე? მიმდინარე ცვლილებები გაიწმინდება.',
      savePrompt: 'შეიყვანეთ ამ ვერსიის სახელი (მაგ: Best Western Manager):',
      addItem: '+ დამატება',
      addBullet: '+ პუნქტი',
      addSkill: '+ უნარი',
      addSkillPrompt: 'შეიყვანეთ ახალი უნარი:',
      showSection: '👁 სექცია ჩანს',
      hideSection: '🚫 სექცია დამალულია',
      showItem: 'ჩვენება',
      hideItem: 'დამალვა',
      moveUp: 'ზემოთ',
      moveDown: 'ქვემოთ',
      deleteItem: 'წაშლა',
      editHint:
        'პირადი CV სტუდია: დააკლიკეთ ნებისმიერ ტექსტს ჩასასწორებლად, აირჩიეთ ფორმატი/შაბლონი და დააჭირეთ „PDF / ბეჭდვა“.',
      togglePhoneShow: 'ჩანს',
      togglePhoneHide: 'დამალულია',
      newExperience: {
        role: 'ახალი პოზიცია (დააკლიკეთ შესაცვლელად)',
        organization: 'კომპანია / ორგანიზაცია',
        period: '2025 – დღემდე',
        location: 'ბათუმი, საქართველო',
        highlights: ['მთავარი პასუხისმგებლობა ან მიღწევა'],
      },
      newCertificate: {
        title: 'ახალი სერტიფიკატი',
        issuer: 'გამცემი ორგანიზაცია',
        date: '2026',
        category: 'business',
        detail: 'დამატებითი აღწერა ან ID',
      },
      newEndorsement: {
        title: 'ახალი რეკომენდაცია / დოკუმენტი',
        issuer: 'ორგანიზაცია / რეკომენდატორი',
        date: '2026',
        detail: 'დოკუმენტის დეტალები',
      },
      newEducation: {
        degree: 'სასწავლო პროგრამა / ხარისხი',
        institution: 'სასწავლებელი',
        period: 'წლები',
      },
      newLeadership: {
        role: 'როლი / პოზიცია',
        organization: 'ორგანიზაცია',
        period: 'წლები',
      },
      newProject: {
        name: 'ახალი პროექტი',
        url: 'https://github.com/bekagelashvili',
        tag: 'კატეგორია',
        description: 'პროექტის მოკლე აღწერა.',
      },
      newSkillGroup: {
        category: 'ახალი კატეგორია',
        items: ['ახალი უნარი'],
      },
      newLanguage: {
        name: 'ენა',
        level: 'დონე',
      },
    },
  },

  en: {
    pageTitle: 'Beka Gelashvili — Personal CV & Resume',
    metaDescription:
      'Personal CV of Beka Gelashvili — Operations & Project Manager, Digital Strategist, Web Interface Designer, and Certified Guide.',
    name: 'Beka Gelashvili',
    headline: 'Operations & Project Manager · Digital Strategist · Certified Guide',
    availability: 'Open to strategic partnerships & select projects',
    location: 'Batumi / Tbilisi, Georgia',
    hidePhone: true,
    hiddenSections: { endorsements: true },
    summaryTitle: 'Executive Summary',
    summary:
      '10+ years of cross-functional experience spanning facility and team operations (Bank of Georgia, World Chess Olympiad 100–200 volunteers, UNDP), adventure tourism & partner relations (LTD Pin Georgia, GMGA Trekking Guide, Ajara Protected Areas Guide), and digital strategy / web interface design (BSU Diploma, GITA/GeoLab UI/UX, Google Digital Garage, EBRD Going Digital, Minimalism.ge).',
    contactTitle: 'Contact',
    phoneLabel: 'Phone',
    emailLabel: 'Email',
    copyEmailLabel: 'Copy',
    copiedEmailLabel: 'Copied',
    linkedinLabel: 'LinkedIn',
    githubLabel: 'GitHub',
    websiteLabel: 'Website',
    printButtonLabel: 'PDF / Print CV',
    experienceTitle: 'Work Experience',
    experience: [
      {
        id: 'exp-pin-georgia',
        role: 'Tour Organizer, Guide & Partner Relations Manager',
        organization: 'LTD Pin Georgia / Independent Tour Operations',
        period: '2018 – Present',
        location: 'Batumi, Georgia',
        highlights: [
          'Lead trekking and cultural tours across Georgia; handle guest welcoming, briefings, and on-site issue resolution.',
          'Manage ongoing partnerships with international agencies, hotels, restaurants, and local suppliers; represent the company at international tourism expos.',
          'Oversee bookings, field logistics, settlements, and operational documentation.',
        ],
        bulletBank: [
          {
            tag: '#B2B / Partnerships',
            text: 'Represented the company at international travel exhibitions, negotiating B2B agency contracts and supplier agreements.',
          },
          {
            tag: '#Safety / Field Ops',
            text: 'Managed mountain and protected-area safety protocols, transport fleet coordination, and real-time contingency response.',
          },
          {
            tag: '#Guest Experience',
            text: 'Delivered high-touch hospitality for international groups across hotels, restaurants, and multi-day regional routes.',
          },
          {
            tag: '#OTA / Platforms',
            text: 'Managed Booking.com Extranet, Pulse, Airbnb Hosting, Agoda, Expedia, and Vrbo listings and reservations.',
          },
        ],
      },
      {
        id: 'exp-minimalism',
        role: 'Founder & Project Manager',
        organization: 'Minimalism.ge',
        period: '2024 – Present',
        location: 'Batumi, Georgia',
        highlights: [
          'Deliver brand strategy, conversion-focused websites, and digital marketing campaigns.',
          'Build AI-assisted automation and multi-platform content systems to accelerate business execution.',
        ],
        bulletBank: [
          {
            tag: '#Ads / Analytics',
            text: 'Configured Google Ads and Meta Pixel conversion tracking, audience segmentation, and performance reporting.',
          },
          {
            tag: '#Video / Drone',
            text: 'Produced short-form commercial video, licensed UAV/drone footage, and bilingual copywriting.',
          },
        ],
      },
      {
        id: 'exp-ai-sapiens',
        role: 'Project Author & Director — "AI vs Sapiens"',
        organization: 'Batumi City Hall · Youth Center',
        period: '2023',
        location: 'Batumi, Georgia',
        highlights: [
          'Managed all administrative and operational delivery for a municipality-funded initiative.',
          'Coordinated 14 participants and 4 guest speakers.',
        ],
      },
      {
        id: 'exp-undp',
        role: 'Program Coordinator & Entrepreneurship Trainer',
        organization: 'Sunny House / UNDP — LEPL College "New Wave"',
        period: '2022 – 2023',
        location: 'Kobuleti, Georgia',
        highlights: [
          'Organized daily workflows for a 10+ person youth team, taught entrepreneurship, and led project writing and partner relations.',
          'Outcome: Co-established a Kobuleti youth hub and launched the youth-led project "Aera" backed by recurring annual municipal funding.',
        ],
        bulletBank: [
          {
            tag: '#Administration',
            text: 'Maintained donor and municipal compliance reporting, schedules, and multi-stakeholder documentation.',
          },
          {
            tag: '#Facilitation',
            text: 'Facilitated Business Model Canvas, pitching, and applied entrepreneurship workshops.',
          },
        ],
      },
      {
        id: 'exp-chess',
        role: 'Volunteer Management Manager — World Chess Olympiad',
        organization: 'Georgian Chess Federation',
        period: '2017 – 2018',
        location: 'Batumi, Georgia',
        highlights: [
          'Recruited, trained, scheduled, and supervised a workforce of 100–200 volunteers.',
          'Maintained international operational and venue standards throughout the global tournament.',
        ],
        bulletBank: [
          {
            tag: '#Venue Operations',
            text: 'Directed high-volume crowd flow and rapid incident resolution across international tournament venues.',
          },
        ],
      },
      {
        id: 'exp-bog',
        role: 'Service Administrator',
        organization: 'Bank of Georgia (BOG)',
        period: '2016 – 2019',
        location: 'Batumi, Georgia',
        highlights: [
          'Managed branch facility operations and material assets; supervised branch staff workflows and daily task coordination.',
          'Monitored safety standards, conducted emergency risk assessments, guided clients on remote banking, and prepared management reports.',
        ],
        bulletBank: [
          {
            tag: '#Terminals / Channels',
            text: 'Monitored self-service payment terminals, remote banking channels, and branch technical equipment uptime.',
          },
          {
            tag: '#Client Service',
            text: 'Managed service-hall customer flow, identified client needs, and upheld strict service-quality SLAs.',
          },
          {
            tag: '#Risk & Compliance',
            text: 'Enforced branch security protocols, asset inventory controls, and executive administrative reporting.',
          },
        ],
      },
      {
        id: 'exp-early',
        role: 'Earlier Roles — Events, PR & Corporate Sales',
        organization: 'Alliance Group Holding · Imedi L · Wings For Life · FESC',
        period: '2013 – 2016',
        location: 'Tbilisi / Batumi, Georgia',
        highlights: [
          'Project Coordinator for "Straight Line Masterclass by Jordan Belfort" (Alliance Group Holding, 2015); Corporate Sales Agent (Imedi L, 2014).',
          'Wings For Life World Run — Team Leader & Volunteer Coordinator (2014–2015); FESC Ilia State University — Projects & PR Manager (2013–2015).',
        ],
      },
    ],
    certificatesTitle: 'Certificates & Licenses',
    certificateFilters: {
      all: 'All',
      tourism: 'Tourism & Drone',
      digital: 'Digital & Design',
      business: 'Business & Leadership',
    },
    certificates: [
      {
        id: 'cert-ajara-guide',
        title: 'Guide in the Protected Areas of Ajara (105 Hours)',
        issuer: 'Department of Tourism & Resorts of Ajara A.R.',
        date: '2026',
        category: 'tourism',
        detail: 'Theoretical & practical certification · Protected Areas / UNESCO',
      },
      {
        id: 'cert-gnta-social',
        title: 'Role of Social Media in the Tourism Sector',
        issuer: 'Georgian National Tourism Administration (GNTA)',
        date: '2026',
        category: 'tourism',
      },
      {
        id: 'cert-trekking',
        title: 'Certified Trekking Guide',
        issuer: 'Adventure Tourism School (ATS) & GMGA',
        date: '2025',
        category: 'tourism',
        detail: 'Graduated with honors — Georgian Mountain Guides Association',
      },
      {
        id: 'cert-drone',
        title: 'Unmanned Aerial Vehicle (Drone) Training Certificate',
        issuer: 'MakroAir Akademi & Turkish Aviation Academy (Erasmus+, Turkey)',
        date: '2025',
        category: 'tourism',
        detail: 'Certificate #251119-İHA-3404',
      },
      {
        id: 'cert-frame-video',
        title: 'Frame by Frame — Youth Video Advocates (Youthpass)',
        issuer: 'Erasmus+ / Dione Youth Organization (Paphos, Cyprus)',
        date: '2025',
        category: 'digital',
        detail: 'Storytelling, filming & video editing · ID: QU3C-75ER-5PW4-5Q18',
      },
      {
        id: 'cert-meta-pixel',
        title: 'Boost Your Marketing With Facebook Pixel',
        issuer: 'Meta Blueprint',
        date: '2023',
        category: 'digital',
      },
      {
        id: 'cert-ebrd',
        title: 'Going Digital Training for Georgian SMEs',
        issuer: 'EBRD & EU for Georgia',
        date: '2023',
        category: 'digital',
      },
      {
        id: 'cert-gita-smm',
        title: 'Social Media Management & Copywriting',
        issuer: 'GITA & Academy of Digital Industries',
        date: '2021',
        category: 'digital',
      },
      {
        id: 'cert-google-garage',
        title: 'The Fundamentals of Digital Marketing',
        issuer: 'Google Digital Garage & IAB Europe',
        date: '2021',
        category: 'digital',
        detail: 'Cert ID: 5JS FAL GR4',
      },
      {
        id: 'cert-geolab-uiux',
        title: 'UI/UX Design Course',
        issuer: 'GITA & GeoLab (Leavingstone / GAU)',
        date: '2020',
        category: 'digital',
      },
      {
        id: 'cert-linkedin-video',
        title: 'Content Marketing: Videos',
        issuer: 'LinkedIn Learning',
        date: '2017',
        category: 'digital',
      },
      {
        id: 'cert-ukraine-se',
        title: 'Economic Inclusion Through Social Entrepreneurship — Best Business Plan',
        issuer: 'Erasmus+ / INGRIV (Vinnytsia, Ukraine)',
        date: '2025',
        category: 'business',
        detail: 'Awarded Best Social Enterprise Business Plan (Youthpass)',
      },
      {
        id: 'cert-euroweek',
        title: 'EuroWeek School of Leaders — Youth Leader',
        issuer: 'Fundacja EuroWeek (Poland)',
        date: '2023',
        category: 'business',
        detail: 'Leadership, culture sharing & English workshops facilitation',
      },
      {
        id: 'cert-linkedin-econ',
        title: 'Managerial Economics (PMI Registered Education)',
        issuer: 'LinkedIn Learning',
        date: '2023',
        category: 'business',
        detail: 'Cert #AbJoS7_d15-nFe-RS5Bnl8pSnx-9',
      },
      {
        id: 'cert-usaid-mentorship',
        title: 'Innovative Entrepreneurship Mentorship Program',
        issuer: 'American Corner Batumi / USAID',
        date: '2022',
        category: 'business',
      },
      {
        id: 'cert-additional',
        title: 'Additional Trainings, Conferences & Endorsements',
        issuer: 'British Council · Sunny House · Bank of Georgia · IBR · Jumpstart Georgia · Poland in EU',
        date: '2010–2023',
        category: 'business',
        detail:
          'Financial management, market research (IBR), labor law (CSI/Nexia TA), Straight Line Masterclass, "10 Years of Poland in EU" Conference, GIS / Open Maps Caucasus',
      },
    ],
    endorsementsTitle: 'Endorsements & Verified Credentials',
    endorsements: [
      {
        id: 'end-bog',
        title: 'JSC Bank of Georgia — Official Letter of Recommendation',
        issuer: 'N. Khorguani · Director, Retail Banking Services Department',
        date: '11.02.2019',
        detail: 'Ref #28/1347 · Administrator & Service Administrator roles (12.2016 – 02.2019)',
      },
      {
        id: 'end-iliauni',
        title: 'Apostille-Certified Bachelor’s Diploma — Business Administration',
        issuer: 'Ilia State University',
        date: '2016',
        detail: 'Official English/Georgian transcript & Hague Apostille certification',
      },
      {
        id: 'end-bsu',
        title: 'Apostille-Certified Diploma — Web Interface Designer',
        issuer: 'Batumi Shota Rustaveli State University (BSU)',
        date: '2020',
        detail: 'Level III Vocational Qualification · Hague Apostille certified',
      },
      {
        id: 'end-guide-status',
        title: 'Certified Mountain/Protected Areas Guide & Registered Small Business Status',
        issuer: 'GMGA / ATS · Ajara Dept. of Tourism · Revenue Service of Georgia',
        date: '2025–2026',
        detail: 'Certified Trekking Guide, Ajara Protected Areas Guide (105 hrs) & UAV Certificate #251119-İHA-3404',
      },
    ],
    projectsTitle: 'Selected Projects (GitHub)',
    projects: [
      {
        id: 'proj-minimalism',
        name: 'minimalism.ge',
        url: 'https://github.com/bekagelashvili/minimalism.ge',
        tag: 'Marketing & Web',
        description: 'Marketing agency web presence and digital brand showcase.',
      },
      {
        id: 'proj-findy',
        name: 'Findy (Batumi Events)',
        url: 'https://github.com/bekagelashvili/Findy',
        tag: 'Product & Events',
        description: 'Web application concept for discovering local events in Batumi.',
      },
      {
        id: 'proj-github',
        name: 'GitHub Portfolio',
        url: 'https://github.com/bekagelashvili',
        tag: 'All Repositories',
        description: 'Full collection of public repositories and web experiments.',
      },
    ],
    educationTitle: 'Education',
    education: [
      {
        id: 'edu-bsu',
        degree: 'Vocational Diploma (Level III) — Web Interface Design',
        institution: 'Batumi Shota Rustaveli State University (BSU)',
        period: '2019 – 2020',
      },
      {
        id: 'edu-iliauni',
        degree: 'Bachelor of Business Administration (Management)',
        institution: 'Ilia State University',
        period: '2012 – 2016',
      },
      {
        id: 'edu-csb',
        degree: 'Business Studies Program',
        institution: 'Caucasus School of Business (CSB), Batumi',
        period: '2011 – 2012',
      },
    ],
    leadershipTitle: 'Volunteer & Civic Leadership',
    leadership: [
      {
        id: 'lead-scout',
        role: 'Scout Leader',
        organization: 'Ajara Scout Organization',
        period: '2024 – Present',
      },
      {
        id: 'lead-eu',
        role: 'Election Observer',
        organization: 'EU Observation Mission',
        period: '2024',
      },
      {
        id: 'lead-euroweek',
        role: 'Youth Leader',
        organization: 'EuroWeek School of Leaders (Poland)',
        period: '2023',
      },
      {
        id: 'lead-redcross',
        role: 'Volunteer',
        organization: 'Georgia Red Cross Society',
        period: '2021 – 2022',
      },
      {
        id: 'lead-jumpstart',
        role: 'GIS/GPS Volunteer Coordinator',
        organization: 'Jumpstart Georgia — Open Maps Caucasus',
        period: '2010',
      },
    ],
    skillsTitle: 'Skills & Competencies',
    skills: [
      {
        id: 'skill-ops',
        category: 'Operations & Management',
        items: [
          'Facility & Operations Management',
          'Team Supervision (100–200+)',
          'Partner & Supplier Relations',
          'Logistics & Event Management',
          'Problem Analysis & Resolution',
          'Administrative Reporting',
          'Standards & Risk Compliance',
        ],
      },
      {
        id: 'skill-digital',
        category: 'Digital Marketing, Design & Media',
        items: [
          'Google Ads & Meta Pixel / Business Manager',
          'Social Media & Copywriting',
          'UI/UX & Web Interface Design',
          'Adobe Photoshop & Illustrator (Advanced)',
          'Photography, Video Production & Drone Piloting',
        ],
      },
      {
        id: 'skill-tech',
        category: 'Tech & Office Systems',
        items: [
          'Microsoft Office (Word, Excel, PowerPoint, Outlook, Project)',
          'Google Workspace (Docs, Sheets, Slides)',
          'HTML / CSS / TypeScript / Astro',
          'Booking.com Extranet, Airbnb, Expedia, Agoda, Vrbo',
          'AI Workflows & Automation',
          'Accounting & Digital Documentation',
        ],
      },
      {
        id: 'skill-soft',
        category: 'Core Soft Skills',
        items: [
          'Initiative & Decisiveness',
          'Fact-Checking & Analytical Thinking',
          'Calm Under Pressure',
          'Public Speaking & Presentations',
          'Training & Pedagogical Facilitation',
          'Negotiation & Client Focus',
        ],
      },
      {
        id: 'skill-interests',
        category: 'Interests & Hobbies',
        hidden: true,
        items: [
          'Mountain Biking & Hiking',
          'Photography & Drone Piloting',
          'Painting (Amateur)',
          'Table Tennis & Football',
        ],
      },
    ],
    languagesTitle: 'Languages',
    languages: [
      { id: 'lang-ka', name: 'Georgian', level: 'Native' },
      { id: 'lang-en', name: 'English', level: 'Fluent (C1–C2)' },
      { id: 'lang-ru', name: 'Russian', level: 'Fluent (B2–C1)' },
      { id: 'lang-pl', name: 'Polish', level: 'Basic (A1)' },
    ],
    coverLetter: {
      company: 'Target Company',
      role: 'Target Position',
      recipient: 'Hiring Team / HR Department',
      date: '2026',
      subject: 'Application for Target Position',
      greeting: 'Dear Hiring Team,',
      paragraphs: [
        'I am writing to express my interest in the open role at your organization. Over the past 10+ years, I have built hands-on experience across facility and branch operations (Bank of Georgia), large-scale team supervision (100–200 volunteers at the World Chess Olympiad, UNDP youth programs), and international partner management.',
        'Colleagues and partners rely on my operational discipline, calm crisis resolution, strict adherence to quality standards, and ability to adopt modern digital and AI workflows to streamline daily work.',
        'I would welcome the opportunity to discuss how my background can contribute to your team’s goals. Thank you for your time and consideration.',
      ],
      closing: 'Sincerely,',
      signature: 'Beka Gelashvili',
    },
    footerNote: 'Beka Gelashvili · Personal CV',
    ui: {
      editButton: '✎ CV Studio',
      doneButton: '✓ Done',
      lockStudioButton: '🔒 Lock',
      docModeCV: '📄 CV',
      docModeCL: '✉️ Cover Letter',
      presetsLabel: 'Preset:',
      presets: {
        full: 'Full CV',
        operations: 'Operations & Management',
        digital: 'Digital & Web',
        tourism: 'Tourism & Guide',
      },
      layoutLabel: 'Layout:',
      layoutVisual: '2-Column (Visual)',
      layoutAts: '1-Column (ATS Scanner)',
      densityNormal: 'Standard',
      densityCompact: 'Fit 1-Page',
      photoLabel: 'Photo:',
      photoPortrait: 'Portrait',
      photoGithub: 'GitHub',
      photoUpload: '📷 Upload…',
      photoNone: 'No Photo',
      themeLabel: 'Theme:',
      themes: {
        forest: 'Editorial Forest',
        navy: 'Corporate Navy',
        graphite: 'Executive Graphite',
        terracotta: 'Warm Terracotta',
        plum: 'Modern Plum',
      },
      fontLabel: 'Font:',
      fonts: {
        default: 'Noto Sans Georgian',
        'bpg-sans': 'BPG Sans (Drive)',
        'bpg-glaho': 'BPG Glaho Web (Drive)',
        'bpg-dejavusans': 'BPG DejaVu Sans (Drive)',
        'bpg-dejavuserif': 'BPG DejaVu Serif (Drive)',
        'bpg-excelsior': 'BPG Excelsior (Drive)',
      },
      accentColorLabel: 'Color:',
      brightnessLabel: 'Lightness:',
      formatLabel: 'Format:',
      addLinkButton: '🔗 Link',
      unlinkButton: 'Unlink',
      linkPrompt: 'Paste URL (https://...):',
      matcherToggle: '🎯 Vacancy Matcher',
      matcherTitle: 'Auto-Tailor CV to Job Description (jobs.ge / LinkedIn)',
      matcherCompanyPlaceholder: 'Company (e.g. Best Western)',
      matcherRolePlaceholder: 'Target Role (e.g. Operations Manager)',
      matcherTextPlaceholder: 'Paste the job description and requirements here…',
      matcherRunButton: '⚡ Auto-Tailor CV',
      matcherMatchedLabel: 'Matched keywords:',
      matcherMissingLabel: 'Keywords mentioned in vacancy (click to add to Skills):',
      appLogToggle: '📋 Sent Applications',
      appLogTitle: 'Sent CVs & Application Snapshot Tracker',
      appLogAddButton: '+ Save Sent Snapshot',
      appLogUrlPlaceholder: 'Job posting URL (optional)',
      appLogOpenButton: '📂 Restore Snapshot',
      appLogEmpty: 'No logged applications yet. Save a frozen snapshot whenever you send a PDF.',
      appStatusLabels: {
        sent: 'Sent',
        interview: 'Interview',
        offer: 'Offer',
        rejected: 'Closed',
      },
      clTemplatesLabel: 'Letter Template:',
      clAddParagraph: '+ Add Paragraph',
      bulletBankToggle: '🎯 Bullet Bank',
      proofLinkPrompt: 'Paste verification document URL (Drive / OneDrive / Web):',
      proofLinkLabel: '🔗 Link',
      verifyLabel: 'Verify ↗',
      savedVersionsLabel: 'Versions:',
      savedPlaceholder: 'Load saved version…',
      saveVersionButton: '💾 Save',
      deleteVersionButton: 'Delete',
      exportJsonButton: '⬇ Backup',
      importJsonButton: '⬆ Restore',
      resetButton: '↺ Reset',
      resetConfirm: 'Reset CV back to the default master profile? Current unsaved edits will be cleared.',
      savePrompt: 'Enter a name for this version (e.g. Best Western Manager):',
      addItem: '+ Add',
      addBullet: '+ Bullet',
      addSkill: '+ Skill',
      addSkillPrompt: 'Enter new skill:',
      showSection: '👁 Section visible',
      hideSection: '🚫 Section hidden',
      showItem: 'Show',
      hideItem: 'Hide',
      moveUp: 'Move up',
      moveDown: 'Move down',
      deleteItem: 'Delete',
      editHint:
        'Private CV Studio: click any text to edit inline, choose layout/preset, and click "PDF / Print CV".',
      togglePhoneShow: 'Visible',
      togglePhoneHide: 'Hidden',
      newExperience: {
        role: 'New Role (click to edit)',
        organization: 'Company / Organization',
        period: '2025 – Present',
        location: 'Batumi, Georgia',
        highlights: ['Key responsibility or measurable achievement'],
      },
      newCertificate: {
        title: 'New Certificate',
        issuer: 'Issuing Organization',
        date: '2026',
        category: 'business',
        detail: 'Credential details or ID',
      },
      newEndorsement: {
        title: 'New Endorsement / Verified Document',
        issuer: 'Organization / Referee',
        date: '2026',
        detail: 'Reference details',
      },
      newEducation: {
        degree: 'Degree / Program',
        institution: 'University / Institution',
        period: 'Years',
      },
      newLeadership: {
        role: 'Role / Title',
        organization: 'Organization',
        period: 'Years',
      },
      newProject: {
        name: 'New Project',
        url: 'https://github.com/bekagelashvili',
        tag: 'Category',
        description: 'Short project description.',
      },
      newSkillGroup: {
        category: 'New Skill Group',
        items: ['New Skill'],
      },
      newLanguage: {
        name: 'Language',
        level: 'Proficiency',
      },
    },
  },
};

export const vacancyPresets: Record<PresetKey, Record<Lang, VacancyPresetConfig>> = {
  full: {
    ka: {
      headline: cvData.ka.headline,
      summary: cvData.ka.summary,
      hiddenSections: { endorsements: true },
      hiddenIds: [],
    },
    en: {
      headline: cvData.en.headline,
      summary: cvData.en.summary,
      hiddenSections: { endorsements: true },
      hiddenIds: [],
    },
  },
  operations: {
    ka: {
      headline: 'ობიექტების, ოპერაციებისა და პროექტების მენეჯერი · გუნდის კოორდინაცია',
      summary:
        'მრავალწლიანი გამოცდილება ობიექტებისა და ყოველდღიური ოპერაციების მართვაში, 100–200+ კაციანი გუნდების კოორდინაციაში, უსაფრთხოების სტანდარტების კონტროლსა და პარტნიორებთან ურთიერთობაში (საქართველოს ბანკი, მსოფლიო საჭადრაკო ოლიმპიადა, UNDP, LTD Pin Georgia). ორიენტირებული ვარ წესრიგზე, სტანდარტებზე და რთული სიტუაციების სწრაფ გადაჭრაზე.',
      hiddenSections: { projects: true, endorsements: false },
      hiddenIds: [
        'cert-ajara-guide',
        'cert-gnta-social',
        'cert-trekking',
        'cert-drone',
        'cert-frame-video',
        'cert-meta-pixel',
        'cert-gita-smm',
        'cert-geolab-uiux',
        'cert-linkedin-video',
        'skill-digital',
        'end-guide-status',
      ],
      experienceOrder: [
        'exp-bog',
        'exp-chess',
        'exp-undp',
        'exp-pin-georgia',
        'exp-ai-sapiens',
        'exp-minimalism',
        'exp-early',
      ],
      skillsOrder: ['skill-ops', 'skill-soft', 'skill-tech', 'skill-digital'],
    },
    en: {
      headline: 'Facility, Operations & Project Manager · Team Coordination',
      summary:
        'Proven track record in daily facility and operational management, supervising teams of 100–200+ people, safety and risk compliance, and vendor/partner coordination (Bank of Georgia, World Chess Olympiad, UNDP, LTD Pin Georgia). Focused on operational discipline, service quality, and calm problem resolution.',
      hiddenSections: { projects: true, endorsements: false },
      hiddenIds: [
        'cert-ajara-guide',
        'cert-gnta-social',
        'cert-trekking',
        'cert-drone',
        'cert-frame-video',
        'cert-meta-pixel',
        'cert-gita-smm',
        'cert-geolab-uiux',
        'cert-linkedin-video',
        'skill-digital',
        'end-guide-status',
      ],
      experienceOrder: [
        'exp-bog',
        'exp-chess',
        'exp-undp',
        'exp-pin-georgia',
        'exp-ai-sapiens',
        'exp-minimalism',
        'exp-early',
      ],
      skillsOrder: ['skill-ops', 'skill-soft', 'skill-tech', 'skill-digital'],
    },
  },
  digital: {
    ka: {
      headline: 'ციფრული სტრატეგი, UI/UX ვებ-დიზაინერი და პროექტების მენეჯერი',
      summary:
        'ვებ-ინტერფეისების დიზაინის დიპლომითა და ბიზნესის ადმინისტრირების განათლებით ვაერთიანებ მარკეტინგულ სტრატეგიას, კონვერსიაზე ორიენტირებულ ვებ-პროდუქტებს, კონტენტ-წარმოებასა და AI ავტომატიზაციას. სერტიფიცირებული Google Digital Garage, Meta Blueprint, EBRD Going Digital და GITA/GeoLab პროგრამებში.',
      hiddenSections: { leadership: true, endorsements: true },
      hiddenIds: ['cert-ajara-guide', 'cert-trekking', 'exp-bog', 'exp-early'],
      experienceOrder: [
        'exp-minimalism',
        'exp-ai-sapiens',
        'exp-undp',
        'exp-pin-georgia',
        'exp-chess',
        'exp-bog',
        'exp-early',
      ],
      skillsOrder: ['skill-digital', 'skill-tech', 'skill-ops', 'skill-soft'],
    },
    en: {
      headline: 'Digital Strategist, UI/UX Web Designer & Product Builder',
      summary:
        'Combining formal training in Web Interface Design (BSU) and Business Administration with hands-on execution across conversion-focused websites, Meta/Google performance marketing, video storytelling, and AI workflow automation. Certified by Google Digital Garage, Meta Blueprint, EBRD, and GITA/GeoLab.',
      hiddenSections: { leadership: true, endorsements: true },
      hiddenIds: ['cert-ajara-guide', 'cert-trekking', 'exp-bog', 'exp-early'],
      experienceOrder: [
        'exp-minimalism',
        'exp-ai-sapiens',
        'exp-undp',
        'exp-pin-georgia',
        'exp-chess',
        'exp-bog',
        'exp-early',
      ],
      skillsOrder: ['skill-digital', 'skill-tech', 'skill-ops', 'skill-soft'],
    },
  },
  tourism: {
    ka: {
      headline: 'სერტიფიცირებული საფეხმავლო გიდი · ტურ-ოპერაციების და პარტნიორების მენეჯერი',
      summary:
        'GMGA / ATS საფეხმავლო გამყოლი და აჭარის დაცული ტერიტორიების სერტიფიცირებული გიდი (105 საათი), 2018 წლიდან პრაქტიკული გამოცდილებით ტურების ორგანიზებაში, საერთაშორისო პარტნიორებთან მუშაობაში, საველე ლოჯისტიკასა და დრონით ფოტო-ვიდეო გადაღებაში.',
      hiddenSections: { projects: true, endorsements: true },
      hiddenIds: [
        'cert-meta-pixel',
        'cert-ebrd',
        'cert-geolab-uiux',
        'cert-linkedin-econ',
        'exp-early',
      ],
      experienceOrder: [
        'exp-pin-georgia',
        'exp-minimalism',
        'exp-chess',
        'exp-undp',
        'exp-bog',
        'exp-ai-sapiens',
        'exp-early',
      ],
      skillsOrder: ['skill-ops', 'skill-soft', 'skill-digital', 'skill-tech'],
    },
    en: {
      headline: 'Certified Trekking & Protected Areas Guide · Tour Operations Manager',
      summary:
        'GMGA / ATS Certified Trekking Guide and Certified Guide in the Protected Areas of Ajara (105 hrs) with hands-on experience since 2018 leading multi-region itineraries, managing international OTA/agency partnerships, field logistics, and licensed UAV/drone media.',
      hiddenSections: { projects: true, endorsements: true },
      hiddenIds: [
        'cert-meta-pixel',
        'cert-ebrd',
        'cert-geolab-uiux',
        'cert-linkedin-econ',
        'exp-early',
      ],
      experienceOrder: [
        'exp-pin-georgia',
        'exp-minimalism',
        'exp-chess',
        'exp-undp',
        'exp-bog',
        'exp-ai-sapiens',
        'exp-early',
      ],
      skillsOrder: ['skill-ops', 'skill-soft', 'skill-digital', 'skill-tech'],
    },
  },
};

export const coverLetterTemplates: Record<
  CoverLetterTemplateKey,
  Record<Lang, CoverLetterTemplateConfig>
> = {
  operations: {
    ka: {
      label: 'ოპერაციები / მენეჯმენტი',
      subject: 'განაცხადი პოზიციაზე: {role} — {company}',
      greeting: 'მოგესალმებით,',
      paragraphs: [
        'დიდი ინტერესით გიგზავნით ჩემს რეზიუმეს {company}-ში გამოცხადებულ „{role}“ პოზიციაზე. ჩემი პროფესიული გამოცდილება აერთიანებს ობიექტებისა და სერვისის ყოველდღიურ ადმინისტრირებას (სს „საქართველოს ბანკი“), მასშტაბური გუნდების კოორდინაციას (100–200 მოხალისის მართვა მსოფლიო საჭადრაკო ოლიმპიადაზე) და პარტნიორებთან გრძელვადიან თანამშრომლობას.',
        'პრაქტიკაში გამოვირჩევი ოპერაციული დისციპლინით, უსაფრთხოებისა და ხარისხის სტანდარტების მკაცრი დაცვით, ტექნიკური და ადმინისტრაციული პროცესების გამართვითა და არასტანდარტული სიტუაციების მშვიდად, ადგილზე გადაჭრით.',
        'მოხარული ვიქნები, პირად გასაუბრებაზე დეტალურად განვიხილოთ, თუ როგორ შემიძლია წვლილის შეტანა {company}-ის გუნდის ეფექტურ მუშაობაში.',
      ],
      closing: 'პატივისცემით,',
    },
    en: {
      label: 'Operations / Management',
      subject: 'Application for {role} — {company}',
      greeting: 'Dear Hiring Team,',
      paragraphs: [
        'I am pleased to submit my application for the {role} position at {company}. My background combines daily branch and facility operations at Bank of Georgia, supervising 100–200 personnel during the World Chess Olympiad, and managing multi-partner operations across Georgia.',
        'I bring strong operational discipline, risk and quality compliance, calm on-site problem resolution, and clear administrative reporting.',
        'I would welcome the opportunity to discuss how my operational leadership can support {company}’s objectives.',
      ],
      closing: 'Sincerely,',
    },
  },
  digital: {
    ka: {
      label: 'ციფრული / მარკეტინგი',
      subject: 'განაცხადი პოზიციაზე: {role} — {company}',
      greeting: 'მოგესალმებით,',
      paragraphs: [
        'გიგზავნით ჩემს კანდიდატურას {company}-ში „{role}“ პოზიციაზე. ბიზნესის ადმინისტრირების ბაკალავრის ხარისხთან და ვებ-ინტერფეისების დიზაინის დიპლომთან ერთად, მაქვს პრაქტიკული გამოცდილება ციფრული კამპანიების, კონვერსიაზე ორიენტირებული ვებ-პროექტების (Minimalism.ge), ვიდეო/დრონ კონტენტისა და AI ავტომატიზაციის მიმართულებით.',
        'სერტიფიცირებული ვარ Google Digital Garage, Meta Blueprint, EBRD Going Digital და GITA / GeoLab UI/UX პროგრამებში, რაც მეხმარება ბიზნეს-მიზნები სწრაფად ვაქციო გაზომვად ციფრულ შედეგებად.',
        'სიამოვნებით გაგიზიარებთ ჩემს ხედვასა და პორტფოლიოს გასაუბრებაზე.',
      ],
      closing: 'პატივისცემით,',
    },
    en: {
      label: 'Digital / Marketing',
      subject: 'Application for {role} — {company}',
      greeting: 'Dear Hiring Team,',
      paragraphs: [
        'I am excited to apply for the {role} role at {company}. With formal degrees in Business Administration and Web Interface Design (BSU), I combine performance marketing (Google Ads, Meta Pixel), UI/UX web building, licensed drone/video storytelling, and AI workflow automation.',
        'Backed by certifications from Google Digital Garage, Meta Blueprint, EBRD Going Digital, and GITA/GeoLab, I focus on turning creative concepts into measurable growth.',
        'I look forward to discussing how I can contribute to {company}’s digital growth.',
      ],
      closing: 'Sincerely,',
    },
  },
  tourism: {
    ka: {
      label: 'ტურიზმი / სტუმარმასპინძლობა',
      subject: 'განაცხადი პოზიციაზე: {role} — {company}',
      greeting: 'მოგესალმებით,',
      paragraphs: [
        'გიგზავნით ჩემს რეზიუმეს {company}-ში „{role}“ პოზიციაზე. 2018 წლიდან ვმართავ ტურისტულ მარშრუტებს, საერთაშორისო პარტნიორებთან ურთიერთობასა და საველე ლოჯისტიკას (LTD Pin Georgia), ვარ ATS/GMGA სერტიფიცირებული საფეხმავლო გამყოლი და აჭარის დაცული ტერიტორიების სერტიფიცირებული გიდი.',
        'თავისუფლად ვფლობ ინგლისურ და რუსულ ენებს, კარგად ვიცნობ სასტუმრო-სარესტორნო და საერთაშორისო ჯავშნების ეკოსისტემას და გამოვირჩევი სტუმრების უმაღლესი კმაყოფილების უზრუნველყოფით.',
        'მოხარული ვიქნები, გასაუბრებაზე განვიხილოთ ჩვენი თანამშრომლობის დეტალები.',
      ],
      closing: 'პატივისცემით,',
    },
    en: {
      label: 'Tourism / Hospitality',
      subject: 'Application for {role} — {company}',
      greeting: 'Dear Hiring Team,',
      paragraphs: [
        'I am writing to apply for the {role} role at {company}. Since 2018, I have organized regional tours, managed international agency and hospitality partnerships at LTD Pin Georgia, and earned certifications as an ATS/GMGA Trekking Guide and Protected Areas Guide of Ajara (105 hrs).',
        'Fluent in English and Russian (plus native Georgian and basic Polish), I combine strong guest relations, vendor logistics, and international expo representation.',
        'I would be delighted to discuss how my experience can strengthen {company}’s guest operations.',
      ],
      closing: 'Sincerely,',
    },
  },
  international: {
    ka: {
      label: 'პროექტები / NGO / საერთაშორისო',
      subject: 'განაცხადი პოზიციაზე: {role} — {company}',
      greeting: 'მოგესალმებით,',
      paragraphs: [
        'გიგზავნით ჩემს განაცხადს {company}-ში გამოცხადებულ „{role}“ პოზიციაზე. მაქვს UNDP-ის, ბათუმის მერიისა და Erasmus+ საერთაშორისო პროგრამების (პოლონეთი, კვიპროსი, უკრაინა, თურქეთი) ფარგლებში ახალგაზრდული და საგანმანათლებლო პროექტების მართვის, ტრენერობისა და მუნიციპალურ/დონორ ორგანიზაციებთან თანამშრომლობის მდიდარი გამოცდილება.',
        'ჩემს მიერ კოორდინირებულ პროექტებს შორისაა „AI vs Sapiens“ და ქობულეთის ახალგაზრდული სივრცის/პროექტ „აერას“ დაფუძნება, ასევე საუკეთესო სოციალური საწარმოს ბიზნეს-გეგმის ჯილდო (Erasmus+ 2025).',
        'სიამოვნებით განვიხილავ გასაუბრებაზე, თუ როგორ შემიძლია თქვენი პროგრამის გაძლიერება.',
      ],
      closing: 'პატივისცემით,',
    },
    en: {
      label: 'Projects / NGO / International',
      subject: 'Application for {role} — {company}',
      greeting: 'Dear Selection Committee,',
      paragraphs: [
        'I am applying for the {role} opportunity with {company}. My background includes coordinating UNDP youth entrepreneurship programs in Kobuleti, directing the municipality-funded "AI vs Sapiens" project in Batumi, and serving as Youth Leader at EuroWeek School of Leaders in Poland as well as multiple Erasmus+ exchanges across Cyprus, Ukraine, and Turkey.',
        'I bring proven experience in project writing, stakeholder reporting, workshop facilitation, and community mobilization — including winning Best Social Enterprise Business Plan (2025).',
        'Thank you for considering my application; I look forward to speaking with you.',
      ],
      closing: 'Sincerely,',
    },
  },
};
