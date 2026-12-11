// ============================================================================
// Personal CV / Resume Data — Beka Gelashvili
// Edit your exact roles, dates, achievements, education, and links right here.
// Everything on the website updates automatically from this single file.
// ============================================================================

export type Lang = 'ka' | 'en';

export interface ExperienceItem {
  role: string;
  organization: string;
  period: string;
  location: string;
  highlights: string[];
}

export interface ProjectItem {
  name: string;
  url: string;
  tag: string;
  description: string;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  period: string;
  note?: string;
}

export interface LanguageSkill {
  name: string;
  level: string;
}

export interface LocalizedCV {
  pageTitle: string;
  metaDescription: string;
  name: string;
  headline: string;
  availability: string;
  location: string;
  summaryTitle: string;
  summary: string;
  contactTitle: string;
  emailLabel: string;
  copyEmailLabel: string;
  copiedEmailLabel: string;
  githubLabel: string;
  websiteLabel: string;
  printButtonLabel: string;
  experienceTitle: string;
  experience: ExperienceItem[];
  projectsTitle: string;
  projects: ProjectItem[];
  skillsTitle: string;
  skills: SkillGroup[];
  educationTitle: string;
  education: EducationItem[];
  languagesTitle: string;
  languages: LanguageSkill[];
  footerNote: string;
}

export const profileMeta = {
  email: 'beqa.gelashvili.2@gmail.com',
  githubUrl: 'https://github.com/bekagelashvili',
  githubHandle: '@bekagelashvili',
  siteUrl: 'https://bekagelashvili.github.io',
  avatarUrl: 'https://avatars.githubusercontent.com/u/61291277?v=4',
};

export const cvData: Record<Lang, LocalizedCV> = {
  ka: {
    pageTitle: 'ბექა გელაშვილი — პერსონალური CV / რეზიუმე',
    metaDescription:
      'ბექა გელაშვილის პერსონალური CV და პროფესიული პორტფოლიო — ციფრული სტრატეგია, ვებ-პროდუქტები და ოპერაციული მართვა.',
    name: 'ბექა გელაშვილი',
    headline: 'ციფრული სტრატეგი, პროდუქტის შემქმნელი და ტურიზმის ოპერაციების ლიდერი',
    availability: 'ღიაა სტრატეგიული პარტნიორობებისა და პროექტებისთვის',
    location: 'ბათუმი, საქართველო',
    summaryTitle: 'პროფესიული პროფილი',
    summary:
      'ვქმნი და ვმართავ ციფრულ პროდუქტებს, მარკეტინგულ სისტემებსა და საველე ტურისტულ ოპერაციებს. ვაერთიანებ ბიზნეს-სტრატეგიას, ვებ-ტექნოლოგიებს და AI ავტომატიზაციას იმისთვის, რომ იდეები სწრაფად იქცეს მუშა, შემოსავლიან სერვისებად.',
    contactTitle: 'კონტაქტი',
    emailLabel: 'ელფოსტა',
    copyEmailLabel: 'კოპირება',
    copiedEmailLabel: 'დაკოპირდა',
    githubLabel: 'GitHub',
    websiteLabel: 'ვებ-მისამართი',
    printButtonLabel: 'PDF / ბეჭდვა',
    experienceTitle: 'გამოცდილება',
    // შეცვალეთ ან დაამატეთ თქვენი ზუსტი თარიღები, პოზიციები და მიღწევები:
    experience: [
      {
        role: 'დამფუძნებელი და ოპერაციების ხელმძღვანელი',
        organization: 'სათავგადასავლო ტურიზმი და Beka Adventure Crafter',
        period: 'მიმდინარე (შეავსეთ წლები)',
        location: 'ბათუმი / აჭარა, საქართველო',
        highlights: [
          'ავტორული სათავგადასავლო და კულტურული ტურების დაგეგმვა, მარშრუტების დიზაინი და საველე ოპერაციების სრული კოორდინაცია.',
          'საერთაშორისო გაყიდვების არხების (GetYourGuide, პირდაპირი ჯავშნები) და სტუმრების ავტომატიზებული რეგისტრაციის პროცესების აწყობა.',
          'კონტენტ-მარკეტინგისა და ლოკალური SEO-ს მეშვეობით ბრენდის ცნობადობისა და ჯავშნების ზრდა.',
        ],
      },
      {
        role: 'ციფრული მარკეტინგის სტრატეგი და ვებ-შემქმნელი',
        organization: 'minimalism.ge (მარკეტინგული სააგენტო და ვებ-პროექტები)',
        period: '2024 — მიმდინარე (შეავსეთ წლები)',
        location: 'ბათუმი, საქართველო',
        highlights: [
          'ბრენდის სტრატეგიის, კონვერსიაზე ორიენტირებული ვებსაიტებისა და ციფრული კამპანიების შექმნა მცირე და საშუალო ბიზნესებისთვის.',
          'მულტიპლატფორმული კონტენტის დისტრიბუციის და AI სამუშაო პროცესების დანერგვა ყოველდღიური ოპერაციების დასაჩქარებლად.',
        ],
      },
      {
        role: 'პროდუქტის ინიციატორი და ციფრული პლატფორმების დეველოპერი',
        organization: 'Findy Events & ველო-თემის ინიციატივები',
        period: '2021 — 2023',
        location: 'ბათუმი, საქართველო',
        highlights: [
          'ბათუმის ლოკალური ივენთების აღმომჩენი პლატფორმის (Findy) კონცეფციისა და ვებ-პროტოტიპის შემუშავება.',
          'საქართველოს ველო-საზოგადოებისა და მარშრუტების პოპულარიზაციის ციფრული პლატფორმების შექმნა.',
        ],
      },
    ],
    projectsTitle: 'რჩეული პროექტები (GitHub)',
    projects: [
      {
        name: 'minimalism.ge',
        url: 'https://github.com/bekagelashvili/minimalism.ge',
        tag: 'მარკეტინგი & ვები',
        description: 'მარკეტინგული სააგენტოს ვებსაიტი და ბრენდინგის კონცეფცია.',
      },
      {
        name: 'Findy (Batumi Events)',
        url: 'https://github.com/bekagelashvili/Findy',
        tag: 'პროდუქტი & ივენთები',
        description: 'ბათუმში ღონისძიებებისა და აქტივობების აღმოჩენის ვებ-აპლიკაცია.',
      },
      {
        name: 'GitHub პორტფოლიო',
        url: 'https://github.com/bekagelashvili',
        tag: 'ყველა რეპოზიტორი',
        description: 'საჯარო და ექსპერიმენტული ვებ-პროექტების სრული არქივი.',
      },
    ],
    skillsTitle: 'კომპეტენციები',
    skills: [
      {
        category: 'სტრატეგია და ოპერაციები',
        items: ['პროდუქტის მართვა', 'ტურიზმის ოპერაციები', 'მომხმარებლის გამოცდილება (CX)', 'OTA პლატფორმები'],
      },
      {
        category: 'ციფრული მარკეტინგი',
        items: ['ბრენდ სტრატეგია', 'SEO და კონტენტი', 'Performance Ads', 'კონვერსიის ოპტიმიზაცია'],
      },
      {
        category: 'ვები და ავტომატიზაცია',
        items: ['HTML / CSS / TypeScript', 'Astro & GitHub Pages', 'AI Workflows', 'Google Apps Script'],
      },
    ],
    educationTitle: 'განათლება და სერტიფიკატები',
    // შეავსეთ თქვენი რეალური განათლება / ტრენინგები აქ:
    education: [
      {
        degree: '[შეავსეთ სპეციალობა / ხარისხი ან სერტიფიკატი]',
        institution: '[შეავსეთ უნივერსიტეტი ან სასწავლო დაწესებულება]',
        period: '[წლები]',
        note: 'ეს ბლოკი შექმნილია შაბლონად — მომწერეთ თქვენი ზუსტი მონაცემები და მაშინვე განვაახლებ.',
      },
    ],
    languagesTitle: 'ენები',
    languages: [
      { name: 'ქართული', level: 'მშობლიური' },
      { name: 'ინგლისური', level: 'თავისუფლად' },
    ],
    footerNote: 'ბექა გელაშვილი · პერსონალური CV',
  },

  en: {
    pageTitle: 'Beka Gelashvili — Personal CV & Resume',
    metaDescription:
      'Personal CV and professional portfolio of Beka Gelashvili — Digital Strategy, Web Products, and Adventure Operations.',
    name: 'Beka Gelashvili',
    headline: 'Digital Strategist, Product Builder & Adventure Operations Lead',
    availability: 'Open to strategic partnerships & select projects',
    location: 'Batumi, Georgia',
    summaryTitle: 'Executive Summary',
    summary:
      'I design and operate digital products, marketing systems, and field-tested tourism experiences. By combining business strategy, modern web tooling, and AI-driven automation, I turn concepts into reliable, revenue-generating services.',
    contactTitle: 'Contact',
    emailLabel: 'Email',
    copyEmailLabel: 'Copy',
    copiedEmailLabel: 'Copied',
    githubLabel: 'GitHub',
    websiteLabel: 'Website',
    printButtonLabel: 'PDF / Print CV',
    experienceTitle: 'Experience',
    // Edit your exact roles, dates & achievements here:
    experience: [
      {
        role: 'Founder & Operations Lead',
        organization: 'Adventure Tourism & Beka Adventure Crafter',
        period: 'Present (Add exact years)',
        location: 'Batumi / Adjara, Georgia',
        highlights: [
          'Designed signature adventure and cultural itineraries and managed end-to-end field operations across Georgia.',
          'Built international distribution workflows (GetYourGuide, direct bookings) and automated guest registration pipelines.',
          'Grew organic reach and conversion through localized storytelling, content systems, and technical SEO.',
        ],
      },
      {
        role: 'Digital Marketing Strategist & Web Builder',
        organization: 'minimalism.ge (Marketing Agency & Web Projects)',
        period: '2024 — Present (Add exact years)',
        location: 'Batumi, Georgia',
        highlights: [
          'Delivered brand positioning, conversion-focused websites, and growth campaigns for local and regional businesses.',
          'Implemented multi-platform content distribution and AI automation workflows to streamline daily execution.',
        ],
      },
      {
        role: 'Product Initiator & Web Developer',
        organization: 'Findy Events & Cycling Georgia Community',
        period: '2021 — 2023',
        location: 'Batumi, Georgia',
        highlights: [
          'Architected and built Findy, a local event discovery web prototype tailored for Batumi.',
          'Created community web platforms supporting cycling routes and outdoor initiatives in Georgia.',
        ],
      },
    ],
    projectsTitle: 'Selected Projects (GitHub)',
    projects: [
      {
        name: 'minimalism.ge',
        url: 'https://github.com/bekagelashvili/minimalism.ge',
        tag: 'Marketing & Web',
        description: 'Marketing agency web presence and digital brand showcase.',
      },
      {
        name: 'Findy (Batumi Events)',
        url: 'https://github.com/bekagelashvili/Findy',
        tag: 'Product & Events',
        description: 'Web application concept for discovering local events in Batumi.',
      },
      {
        name: 'GitHub Portfolio',
        url: 'https://github.com/bekagelashvili',
        tag: 'All Repositories',
        description: 'Full collection of public repositories and web experiments.',
      },
    ],
    skillsTitle: 'Core Capabilities',
    skills: [
      {
        category: 'Strategy & Operations',
        items: ['Product Management', 'Tourism Operations', 'Customer Experience', 'OTA Distribution'],
      },
      {
        category: 'Digital Growth',
        items: ['Brand Strategy', 'SEO & Content', 'Performance Marketing', 'Conversion Optimization'],
      },
      {
        category: 'Web & Automation',
        items: ['HTML / CSS / TypeScript', 'Astro & GitHub Pages', 'AI Workflows', 'Google Apps Script'],
      },
    ],
    educationTitle: 'Education & Certifications',
    // Replace with your exact education or certifications:
    education: [
      {
        degree: '[Add Degree / Field of Study or Certification]',
        institution: '[Add University or Institution Name]',
        period: '[Years]',
        note: 'Template placeholder — share your exact education details and this section will be updated immediately.',
      },
    ],
    languagesTitle: 'Languages',
    languages: [
      { name: 'Georgian', level: 'Native' },
      { name: 'English', level: 'Fluent' },
    ],
    footerNote: 'Beka Gelashvili · Personal CV',
  },
};
