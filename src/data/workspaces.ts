// ============================================================================
// Additional Private Workspaces for Beka Gelashvili's Personal Studio:
// 1. Youth & Erasmus+ Mobility Profile
// 2. Grants Blank / Structured Proposal Canvas
// 3. Tenders & B2B Blank / Structured Proposal Canvas
// 4. Navigation Network & API / Google Docs / jobs.ge / LinkedIn Integrations
// ============================================================================

import type { Lang } from './cv';

export type WorkspaceDocMode =
  | 'cv'
  | 'cover-letter'
  | 'youth'
  | 'grants'
  | 'tenders'
  | 'integrations';

export interface FlexibleSection {
  id: string;
  heading: string;
  body: string;
}

export interface TableLineItem {
  id: string;
  item: string;
  details: string;
  amount: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface CanvasDocumentData {
  badge: string;
  title: string;
  subtitle: string;
  metaLeft: string;
  metaRight: string;
  sections: FlexibleSection[];
  tableTitle: string;
  tableHeaders: [string, string, string];
  tableRows: TableLineItem[];
  showTable: boolean;
  autoSumTable?: boolean;
  currency?: 'GEL' | 'EUR' | 'USD';
  includeVat?: boolean;
  checklist?: ChecklistItem[];
  footerSign: string;
}

export interface OpportunityPortalGroup {
  category: string;
  links: Array<{
    name: string;
    url: string;
    note: string;
  }>;
}

export interface WorkspacesLocalizedBundle {
  navLabels: Record<WorkspaceDocMode, string>;
  canvasControls: {
    addSection: string;
    addRow: string;
    toggleTableShow: string;
    toggleTableHide: string;
    loadBlank: string;
    loadTemplate: string;
    exportDocBtn: string;
    sendGDocsBtn: string;
    blankConfirm: string;
    templateConfirm: string;
  };
  youthDoc: CanvasDocumentData;
  grantsTemplate: CanvasDocumentData;
  grantsBlank: CanvasDocumentData;
  tendersTemplate: CanvasDocumentData;
  tendersBlank: CanvasDocumentData;
  integrationsUI: {
    title: string;
    subtitle: string;
    bookmarkletTitle: string;
    bookmarkletDesc: string;
    bookmarkletBtnLabel: string;
    bookmarkletHowTo: string;
    gdocsTitle: string;
    gdocsDesc: string;
    webhookPlaceholder: string;
    webhookSaveBtn: string;
    webhookTestBtn: string;
    webhookSavedMsg: string;
    webhookSentMsg: string;
    showScriptBtn: string;
    copyScriptBtn: string;
    apiRealityTitle: string;
    apiRealityItems: Array<{ platform: string; status: string; detail: string }>;
    portalTitle: string;
    portalGroups: OpportunityPortalGroup[];
  };
}

export const APPS_SCRIPT_WEBHOOK_CODE = `// Google Apps Script — Paste at https://script.google.com (New Project)
// Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone
function getOrCreateStudioFolder() {
  var folderName = "Beka_CV_Studio_Exports";
  var folders = DriveApp.getFoldersByName(folderName);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
}

function doGet(e) {
  var folder = getOrCreateStudioFolder();
  var files = folder.getFilesByName("Beka_CV_Studio_Sync.json");
  if (!files.hasNext()) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "no_sync_file" }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  var content = files.next().getBlob().getDataAsString("UTF-8");
  return ContentService.createTextOutput(content)
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var folder = getOrCreateStudioFolder();

  if (data.action === "sync_save") {
    var syncName = "Beka_CV_Studio_Sync.json";
    var existing = folder.getFilesByName(syncName);
    var payloadStr = JSON.stringify({ ok: true, savedAt: new Date().toISOString(), state: data.state });
    if (existing.hasNext()) {
      existing.next().setContent(payloadStr);
    } else {
      folder.createFile(syncName, payloadStr, MimeType.PLAIN_TEXT);
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true, mode: "sync_save" }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var docTitle = (data.title || "Beka_Document") + " — " + new Date().toISOString().slice(0, 10);
  var doc = DocumentApp.create(docTitle);
  var body = doc.getBody();
  body.setText(data.plainText || "");
  doc.saveAndClose();

  var file = DriveApp.getFileById(doc.getId());
  folder.addFile(file);
  DriveApp.getRootFolder().removeFile(file);

  return ContentService.createTextOutput(JSON.stringify({ ok: true, url: doc.getUrl() }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

export const workspacesMaster: Record<Lang, WorkspacesLocalizedBundle> = {
  ka: {
    navLabels: {
      cv: '📄 CV / რეზიუმე',
      'cover-letter': '✉️ სამოტივაციო',
      youth: '🌍 ახალგაზრდული / Erasmus+',
      grants: '💡 საგრანტო გვერდი',
      tenders: '🏛️ ტენდერების გვერდი',
      integrations: '🔌 ინტეგრაციები & ქსელი',
    },
    canvasControls: {
      addSection: '+ ბლოკის დამატება',
      addRow: '+ ხაზის დამატება',
      toggleTableShow: '📊 ცხრილი ჩანს',
      toggleTableHide: '📊 ცხრილი დამალულია',
      loadBlank: '🧹 სუფთა (Blank) ფურცელი',
      loadTemplate: '📋 სტანდარტული სტრუქტურა',
      exportDocBtn: '📝 Word / Google Docs (.doc)',
      sendGDocsBtn: '☁️ Drive-ში გაგზავნა',
      blankConfirm: 'გავასუფთაოთ გვერდი სრულიად ცარიელ (Blank) ფურცლად?',
      templateConfirm: 'ჩავტვირთოთ საწყისი სტრუქტურირებული შაბლონი?',
    },
    youthDoc: {
      badge: 'YOUTH MOBILITY & ERASMUS+ PARTICIPANT / LEADER PROFILE',
      title: 'ბექა გელაშვილი — ახალგაზრდული პროექტებისა და Erasmus+ პროფილი',
      subtitle:
        'ახალგაზრდული ლიდერი, ტრენერი მეწარმეობის მიმართულებით, სკაუტის ლიდერი და ვიზუალური სთორითელერი',
      metaLeft: 'ბათუმი, საქართველო · ინგლისური (C1–C2), რუსული (B2–C1), პოლონური (A1)',
      metaRight: 'beqa.gelashvili.2@gmail.com · linkedin.com/in/beka-gelashvili',
      sections: [
        {
          id: 'youth-bio',
          heading: '1. მოკლე ბიოგრაფია და როლი ახალგაზრდულ საქმიანობაში',
          body: '2014 წლიდან აქტიურად ვმუშაობ ახალგაზრდულ, საგანმანათლებლო და სამოქალაქო ინიციატივებში: ვმართავდი 100–200 მოხალისის გუნდს მსოფლიო საჭადრაკო ოლიმპიადაზე, ვიყავი UNDP / Sunny House-ის მეწარმეობის ტრენერი და კოორდინატორი (სადაც დავაფუძნეთ ქობულეთის ახალგაზრდული სივრცე და პროექტი „აერა“), ვხელმძღვანელობდი ბათუმის მერიის დაფინანსებულ პროექტს „AI vs Sapiens“ და ამჟამად ვარ აჭარის სკაუტური ორგანიზაციის ლიდერი.',
        },
        {
          id: 'youth-erasmus',
          heading: '2. საერთაშორისო მობილობისა და Erasmus+ გამოცდილება (Youthpass)',
          body: '• კვიპროსი (პაფოსი, 10–11/2025): Erasmus+ „Frame by Frame — Youth Video Advocates“ (Dione Youth Organization, Youthpass ID: QU3C-75ER-5PW4-5Q18) — სოციალური ვიდეო-ადვოკატირება და სთორითელინგი.\n• თურქეთი (11/2025): Erasmus+ „Innovative Dreams of Airspace“ (`2024-1-TR01-KA152-YOU-0002422161`) — Turkish Aviation Academy & MakroAir UAV/დრონის სერტიფიკატი (#251119-İHA-3404).\n• უკრაინა (ვინიცა, 10/2025): Erasmus+ „Economic Inclusion Through Social Entrepreneurship“ (INGRIV) — საუკეთესო სოციალური საწარმოს ბიზნეს-გეგმის ჯილდო.\n• პოლონეთი (11–12/2023): Fundacja EuroWeek — School of Leaders (Youth Leader, ინგლისურენოვანი ლიდერობისა და კრეატიულობის ვორქშოფების ფასილიტაცია).',
        },
        {
          id: 'youth-contribution',
          heading: '3. რა წვლილის შეტანა შემიძლია პროექტში & შედეგების გავრცელება (Dissemination)',
          body: 'პროექტში შემიძლია ვორქშოფების ფასილიტაცია (სოციალური მეწარმეობა, AI ინსტრუმენტები, გუნდური შეჭიდულობა, აუთდორ/სკაუტური აქტივობები) და პროფესიული ფოტო/ვიდეო/დრონ დოკუმენტირება. დაბრუნების შემდეგ შედეგებს გავავრცელებ აჭარის სკაუტური ორგანიზაციის, ადგილობრივი ახალგაზრდული ცენტრებისა და ციფრული არხების მეშვეობით.',
        },
        {
          id: 'youth-motivation',
          heading: '4. კონკრეტული პროექტის მოტივაცია (ჩაასწორეთ კონკრეტული აპლიკაციისთვის)',
          body: 'დააკლიკეთ აქ და ჩაწერეთ კონკრეტული Youth Exchange / Training Course-ის თემასთან დაკავშირებული თქვენი პირადი მოტივაცია…',
        },
      ],
      tableTitle: 'საკვანძო როლები და ორგანიზაციული კავშირები',
      tableHeaders: ['ორგანიზაცია / პროგრამა', 'როლი', 'პერიოდი'],
      tableRows: [
        { id: 'yr-1', item: 'აჭარის სკაუტური ორგანიზაცია', details: 'სკაუტის ლიდერი / მოხალისე ტრენერი', amount: '2024 – დღემდე' },
        { id: 'yr-2', item: 'Fundacja EuroWeek (პოლონეთი)', details: 'Youth Leader — School of Leaders', amount: '2023' },
        { id: 'yr-3', item: 'Sunny House / UNDP (ქობულეთი)', details: 'პროგრამის კოორდინატორი და ტრენერი', amount: '2022 – 2023' },
      ],
      showTable: true,
      autoSumTable: false,
      checklist: [
        { id: 'yc-1', label: 'Youthpass სერტიფიკატები (სულ 4 ცალი / ID კოდებით)', checked: true },
        { id: 'yc-2', label: 'მოქმედი პასპორტი და ევროპული სამოგზაურო დაზღვევა', checked: false },
        { id: 'yc-3', label: 'აჭარის სკაუტური ორგანიზაციის / UNDP რეკომენდაცია', checked: false },
        { id: 'yc-4', label: 'მოტივაციის ტექსტი მორგებული კონკრეტულ პროექტზე', checked: false },
      ],
      footerSign: 'ბექა გელაშვილი · Youthpass & Erasmus+ Portfolio',
    },
    grantsTemplate: {
      badge: 'GRANT CONCEPT NOTE / საგრანტო განაცხადის სამუშაო ფურცელი',
      title: 'საგრანტო პროექტის კონცეფცია (დააკლიკეთ სათაურის შესაცვლელად)',
      subtitle: 'განმცხადებელი: ბექა გელაშვილი (მცირე მეწარმე / პროექტის ავტორი)',
      metaLeft: 'ლოკაცია: ბათუმი / აჭარა, საქართველო',
      metaRight: 'კონტაქტი: beqa.gelashvili.2@gmail.com · +995 557 204 307',
      sections: [
        {
          id: 'gr-1',
          heading: '1. პროექტის მოკლე რეზიუმე და მიზანი',
          body: 'აღწერეთ პროექტის მთავარი იდეა 3–4 წინადადებით (მაგ: GITA, აწარმოე საქართველოში, USAID, EU4Business ან მუნიციპალური საგრანტო კონკურსისთვის)…',
        },
        {
          id: 'gr-2',
          heading: '2. პრობლემის ანალიზი და სამიზნე აუდიტორია',
          body: 'რა რეალურ საჭიროებას პასუხობს პროექტი რეგიონში/ბაზარზე და ვინ არიან პირდაპირი ბენეფიციარები ან მომხმარებლები…',
        },
        {
          id: 'gr-3',
          heading: '3. განმცხადებლის კვალიფიკაცია და განხორციელებული პროექტები',
          body: 'ბიზნესის ადმინისტრირების ბაკალავრი (ილიაუნი) და ვებ-ინტერფეისების დიზაინერი (ბსუ); მუნიციპალური დაფინანსებით განხორციელებული პროექტის „AI vs Sapiens“ ავტორი და დირექტორი (2023); UNDP მეწარმეობის პროგრამის კოორდინატორი; Erasmus+ საუკეთესო სოციალური საწარმოს ბიზნეს-გეგმის ჯილდოს მფლობელი (2025); EBRD Going Digital კურსდამთავრებული; რეგისტრირებული მცირე მეწარმე და სერტიფიცირებული გიდი/დრონის ოპერატორი.',
        },
        {
          id: 'gr-4',
          heading: '4. განხორციელების ეტაპები და მდგრადობა',
          body: 'ეტაპი I: მოსამზადებელი სამუშაოები და შესყიდვები · ეტაპი II: პლატფორმის/სერვისის გაშვება · ეტაპი III: მარკეტინგი და კომერციული მდგრადობა…',
        },
      ],
      tableTitle: 'საორიენტაციო ბიუჯეტი',
      tableHeaders: ['ხარჯის კატეგორია', 'აღწერა / დასაბუთება', 'თანხა (GEL / EUR)'],
      tableRows: [
        { id: 'gb-1', item: 'აღჭურვილობა / ტექნიკური ბაზა', details: 'ძირითადი ინვენტარი და ციფრული ხელსაწყოები', amount: '4500' },
        { id: 'gb-2', item: 'ციფრული პლატფორმა და მარკეტინგი', details: 'ვებ-გამართვა, ვიდეო/დრონ კონტენტი, რეკლამა', amount: '2500' },
      ],
      showTable: true,
      autoSumTable: true,
      currency: 'GEL',
      includeVat: false,
      checklist: [
        { id: 'gc-1', label: 'აპოსტილიანი ბაკალავრის და ბსუ-ს დიპლომების PDF', checked: true },
        { id: 'gc-2', label: 'მცირე მეწარმის სტატუსის ცნობა (rs.ge)', checked: false },
        { id: 'gc-3', label: 'საქართველოს ბანკის რეკომენდაცია (#28/1347)', checked: true },
        { id: 'gc-4', label: '„AI vs Sapiens“ (2023) და EBRD / Erasmus+ სერტიფიკატები', checked: false },
        { id: 'gc-5', label: 'დეტალური ბიუჯეტი და თანამონაწილეობის დასაბუთება', checked: false },
      ],
      footerSign: 'განმცხადებელი: ბექა გელაშვილი',
    },
    grantsBlank: {
      badge: 'საგრანტო დოკუმენტი',
      title: 'უსათაურო საგრანტო დოკუმენტი',
      subtitle: 'ბექა გელაშვილი',
      metaLeft: 'ბათუმი, საქართველო',
      metaRight: 'beqa.gelashvili.2@gmail.com',
      sections: [
        {
          id: 'gr-blank-1',
          heading: 'სექციის სათაური',
          body: 'დააკლიკეთ აქ ტექსტის დასაწერად ან დააჭირეთ „+ ბლოკის დამატება“ ახალი სექციის შესაქმნელად…',
        },
      ],
      tableTitle: 'ბიუჯეტი',
      tableHeaders: ['დასახელება', 'აღწერა', 'თანხა'],
      tableRows: [{ id: 'gb-b1', item: 'პუნქტი 1', details: 'აღწერა', amount: '0.00' }],
      showTable: false,
      autoSumTable: true,
      currency: 'GEL',
      includeVat: false,
      footerSign: 'ბექა გელაშვილი',
    },
    tendersTemplate: {
      badge: 'TENDER & B2B TECHNICAL PROPOSAL / სატენდერო და კომერციული წინადადება',
      title: 'ტექნიკური და საკვალიფიკაციო წინადადება (ტენდერი № / დამკვეთი)',
      subtitle: 'მიმწოდებელი: ბექა გელაშვილი (მცირე ბიზნესის სტატუსის მქონე მეწარმე)',
      metaLeft: 'ბათუმი / თბილისი, საქართველო',
      metaRight: 'beqa.gelashvili.2@gmail.com · +995 557 204 307',
      sections: [
        {
          id: 'td-1',
          heading: '1. მიმწოდებლის კვალიფიკაცია და ოპერაციული რესურსი',
          body: 'მრავალწლიანი გამოცდილება ღონისძიებების, ტურისტული/საველე ლოჯისტიკის, ტრენინგ-პროგრამების, ვიდეო/დრონ გადაღებისა და ვებ/ციფრული პროექტების სრულ ციკლში. რეგისტრირებული მცირე მეწარმის სტატუსი, საერთაშორისო და მუნიციპალური პროექტების ადმინისტრირების გამოცდილებით.',
        },
        {
          id: 'td-2',
          heading: '2. ანალოგიური შესრულებული სამუშაოების გამოცდილება',
          body: '• ბათუმის მერია / Youth Center — პროექტი „AI vs Sapiens“ (ავტორი და დირექტორი, სრული ადმინისტრირება, 2023).\n• UNDP / სსიპ კოლეჯი „ახალი ტალღა“ — პროგრამის კოორდინაცია და მეწარმეობის ტრენინგები (2022–2023).\n• საქართველოს ჭადრაკის ფედერაცია — მსოფლიო ოლიმპიადის 100–200 მოხალისის ოპერაციული მართვა (2018).\n• LTD Pin Georgia & Minimalism.ge — ტურისტული ჯგუფების ლოჯისტიკა, B2B პარტნიორობა და ციფრული სერვისები (2018–დღემდე).',
        },
        {
          id: 'td-3',
          heading: '3. მომსახურების შესრულების მეთოდოლოგია და ვადები',
          body: 'აღწერეთ სატენდერო ტექნიკური დავალების შესრულების განრიგი, ხარისხის კონტროლი და ანგარიშგების წესი…',
        },
      ],
      tableTitle: 'ხარჯთაღრიცხვა / ფასების ცხრილი',
      tableHeaders: ['მომსახურების დასახელება', 'რაოდენობა / ერთეული', 'ღირებულება (GEL)'],
      tableRows: [
        { id: 'tb-1', item: 'მომსახურების პაკეტი 1', details: '1 კომპლექტი', amount: '3000' },
        { id: 'tb-2', item: 'ლოჯისტიკა და ადმინისტრირება', details: 'სრული ციკლი', amount: '1200' },
      ],
      showTable: true,
      autoSumTable: true,
      currency: 'GEL',
      includeVat: true,
      checklist: [
        { id: 'tc-1', label: 'მცირე მეწარმის / საგადასახადო რეგისტრაციის ამონაწერი (rs.ge)', checked: false },
        { id: 'tc-2', label: 'შესრულებული ანალოგიური პროექტების მიღება-ჩაბარების აქტები', checked: false },
        { id: 'tc-3', label: 'GMGA გიდის / დაცული ტერიტორიების / დრონის სერტიფიკატები (საჭიროებისამებრ)', checked: false },
        { id: 'tc-4', label: 'ხელმოწერილი ტექნიკური და ფასების წინადადება (დღგ-ს გათვალისწინებით)', checked: false },
      ],
      footerSign: 'უფლებამოსილი პირი: ბექა გელაშვილი',
    },
    tendersBlank: {
      badge: 'სატენდერო / კომერციული დოკუმენტი',
      title: 'უსათაურო სატენდერო დოკუმენტი',
      subtitle: 'ბექა გელაშვილი',
      metaLeft: 'ბათუმი, საქართველო',
      metaRight: 'beqa.gelashvili.2@gmail.com',
      sections: [
        {
          id: 'td-blank-1',
          heading: 'სექციის სათაური',
          body: 'დააკლიკეთ აქ ტექსტის შესაყვანად ან დაამატეთ ახალი ბლოკები და ცხრილი…',
        },
      ],
      tableTitle: 'ფასების ცხრილი',
      tableHeaders: ['დასახელება', 'ერთეული', 'ფასი (GEL)'],
      tableRows: [{ id: 'tb-b1', item: 'პოზიცია 1', details: '1 ერთ.', amount: '0.00' }],
      showTable: false,
      footerSign: 'ბექა გელაშვილი',
    },
    integrationsUI: {
      title: 'ავტომატიზაცია, API ინტეგრაციები და სწრაფი სანავიგაციო ქსელი',
      subtitle:
        'დააკავშირეთ თქვენი სტუდია jobs.ge-სთან, LinkedIn-თან და Google Docs/Drive-თან და მართეთ ყველა პლატფორმა ერთი ფანჯრიდან.',
      bookmarkletTitle: '1. jobs.ge / LinkedIn / hr.ge — 1-კლიკიანი იმპორტერი (Bookmarklet)',
      bookmarkletDesc:
        'რადგან jobs.ge-ს და LinkedIn-ს ღია უფასო API არ აქვთ, ეს Bookmarklet მუშაობს პირდაპირ თქვენს ბრაუზერში API-ს შეზღუდვების გარეშე: გადაათრიეთ ქვედა მწვანე ღილაკი Chrome-ის Bookmarks ზოლში. როცა გახსნით ნებისმიერ ვაკანსიას jobs.ge-ზე ან LinkedIn-ზე, დააჭერთ ამ Bookmark-ს — ის წამოიღებს პოზიციას, კომპანიას, ბმულს და ტექსტს და ავტომატურად ააწყობს თქვენს CV-ს და სამოტივაციოს!',
      bookmarkletBtnLabel: '⚡ გაგზავნა Beka CV სტუდიაში',
      bookmarkletHowTo: '← მოკიდეთ მაუსი და გადაათრიეთ ბრაუზერის Bookmarks Bar-ში (Cmd+Shift+B)',
      gdocsTitle: '2. Google Docs & Google Drive ავტომატიზაცია (Webhook API + .doc ექსპორტი)',
      gdocsDesc:
        'ნებისმიერი გვერდი (CV, სამოტივაციო, საგრანტო, სატენდერო) შეგიძლიათ პირდაპირ გადმოწეროთ .doc ფორმატში (იხსნება Google Docs-სა და Word-ში), ან მიაბათ უფასო Google Apps Script Webhook, რომელიც 1 კლიკით ავტომატურად შექმნის Google Doc ფაილს თქვენს Drive საქაღალდეში (Beka_CV_Studio_Exports).',
      webhookPlaceholder: 'ჩასვით Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec)',
      webhookSaveBtn: '💾 URL შენახვა',
      webhookTestBtn: '☁️ მიმდინარე CV-ს გაგზავნა Google Docs-ში',
      webhookSavedMsg: '✓ Webhook შენახულია',
      webhookSentMsg: '✓ გაიგზავნა Google Drive-ში!',
      showScriptBtn: '📜 Apps Script კოდის ჩვენება (25 ხაზი)',
      copyScriptBtn: 'კოდის კოპირება',
      apiRealityTitle: '3. API მიმაგრების რეალური შანსები და არქიტექტურა',
      apiRealityItems: [
        {
          platform: 'Google Docs / Drive / Sheets API',
          status: '100% შესაძლებელი და უფასო',
          detail:
            'Google Apps Script Web App-ით (სერვერის გარეშე) პირდაპირ ქმნის Google Docs ფაილებს და ინახავს გაგზავნილი CV-ების რეესტრს Google Sheets-ში.',
        },
        {
          platform: 'jobs.ge / hr.ge / hr.gov.ge',
          status: 'Bookmarklet + RSS/პარსერი',
          detail:
            'ოფიციალური ღია API არ აქვთ, ამიტომ ზემოთ მოცემული 1-კლიკიანი Bookmarklet ყველაზე სწრაფი და უფასო გზაა; სურვილის შემთხვევაში Google Apps Script-ით შეიძლება ყოველდღიური ახალი ვაკანსიების მეილზე/ტელეგრამზე გამოგზავნაც.',
        },
        {
          platform: 'LinkedIn',
          status: 'Bookmarklet + PDF/JSON იმპორტი',
          detail:
            'LinkedIn-ის Jobs API დახურულია პარტნიორებისთვის ($), მაგრამ ღია გვერდიდან ჩვენი Bookmarklet-ი პირდაპირ კითხულობს ვაკანსიის აღწერას 1 კლიკით.',
        },
        {
          platform: 'Gemini / OpenAI API (სამომავლოდ)',
          status: '100% შესაძლებელი (BYOK)',
          detail:
            'შეიძლება პირადი Gemini API გასაღების მხოლოდ თქვენს ბრაუზერში (localStorage) ჩასმა, რომ საგრანტო/სატენდერო და სამოტივაციო ტექსტები AI-მ პირდაპირ გვერდზევე გადაგიწეროთ.',
        },
      ],
      portalTitle: '4. სწრაფი სანავიგაციო ქსელი (ყველა სამიზნე პლატფორმა ერთ ადგილას)',
      portalGroups: [
        {
          category: '💼 სამსახური და კარიერა',
          links: [
            { name: 'Jobs.ge — აჭარა / ბათუმი', url: 'https://jobs.ge/?page=1&q=&cid=0&lid=14&jid=0', note: 'ბათუმის და აჭარის აქტიური ვაკანსიები' },
            { name: 'Jobs.ge — მენეჯმენტი / ოპერაციები', url: 'https://jobs.ge/?page=1&q=&cid=1&lid=0&jid=0', note: 'ადმინისტრირება და მართვა' },
            { name: 'LinkedIn Jobs — Georgia', url: 'https://www.linkedin.com/jobs/search/?location=Georgia', note: 'საერთაშორისო და დისტანციური პოზიციები' },
            { name: 'HR.gov.ge — საჯარო სამსახური', url: 'https://www.hr.gov.ge/', note: 'სსიპ-ები, მერია, სამინისტროები' },
            { name: 'HR.ge', url: 'https://www.hr.ge/', note: 'კორპორატიული და სერვის ვაკანსიები' },
          ],
        },
        {
          category: '🌍 ახალგაზრდული & Erasmus+',
          links: [
            { name: 'SALTO-YOUTH European Training Calendar', url: 'https://www.salto-youth.net/tools/european-training-calendar/', note: 'Erasmus+ ტრენინგები და სემინარები' },
            { name: 'European Youth Portal', url: 'https://youth.europa.eu/', note: 'ESC და საერთაშორისო მობილობა' },
            { name: 'Youthpass Certificates', url: 'https://www.youthpass.eu/', note: 'თქვენი Erasmus+ სერტიფიკატების ვერიფიკაცია' },
            { name: 'ახალგაზრდობის სააგენტო / Youth Agency', url: 'https://youthagency.gov.ge/', note: 'ადგილობრივი ახალგაზრდული კონკურსები' },
          ],
        },
        {
          category: '💡 საგრანტო პროგრამები',
          links: [
            { name: 'GITA — ინოვაციების სააგენტო', url: 'https://grants.gov.ge/', note: 'სტარტაპ და ტექნოლოგიური გრანტები' },
            { name: 'აწარმოე საქართველოში', url: 'https://www.enterprisegeorgia.gov.ge/', note: 'მიკრო/მცირე მეწარმეობის და ტურიზმის პროგრამები' },
            { name: 'EU4Business Georgia', url: 'https://eu4business.ge/', note: 'ევროკავშირისა და EBRD-ის მხარდაჭერა SME-ებისთვის' },
            { name: 'UNDP Georgia — კონკურსები', url: 'https://www.undp.org/ka/georgia', note: 'რეგიონული და საგრანტო პროექტები' },
          ],
        },
        {
          category: '🏛️ ტენდერები და შესყიდვები',
          links: [
            { name: 'სახელმწიფო შესყიდვები (SPA)', url: 'https://tenders.procurement.gov.ge/', note: 'ელექტრონული ტენდერები (NAT / SPA / CON)' },
            { name: 'Etenders.ge — კერძო ტენდერები', url: 'https://etenders.ge/', note: 'კომერციული კომპანიებისა და NGO-ების შესყიდვები' },
            { name: 'Tenders.ge', url: 'https://tenders.ge/', note: 'არასამთავრობო და დონორი ორგანიზაციების ტენდერები' },
          ],
        },
      ],
    },
  },

  en: {
    navLabels: {
      cv: '📄 CV / Resume',
      'cover-letter': '✉️ Cover Letter',
      youth: '🌍 Youth / Erasmus+',
      grants: '💡 Grants Page',
      tenders: '🏛️ Tenders Page',
      integrations: '🔌 Integrations & Hub',
    },
    canvasControls: {
      addSection: '+ Add Block',
      addRow: '+ Add Row',
      toggleTableShow: '📊 Table Visible',
      toggleTableHide: '📊 Table Hidden',
      loadBlank: '🧹 Pure Blank Sheet',
      loadTemplate: '📋 Structured Template',
      exportDocBtn: '📝 Word / Google Docs (.doc)',
      sendGDocsBtn: '☁️ Send to Drive',
      blankConfirm: 'Clear this sheet into a pure blank document?',
      templateConfirm: 'Load the structured starter template?',
    },
    youthDoc: {
      badge: 'YOUTH MOBILITY & ERASMUS+ PARTICIPANT / LEADER PROFILE',
      title: 'Beka Gelashvili — Youth Work & Erasmus+ Mobility Profile',
      subtitle: 'Youth Leader, Entrepreneurship Facilitator, Scout Leader & Visual Storyteller',
      metaLeft: 'Batumi, Georgia · English (C1–C2), Russian (B2–C1), Polish (A1)',
      metaRight: 'beqa.gelashvili.2@gmail.com · linkedin.com/in/beka-gelashvili',
      sections: [
        {
          id: 'youth-bio',
          heading: '1. Background in Youth Work & Non-Formal Education',
          body: 'Active in youth empowerment and civic initiatives since 2014: managed 100–200 volunteers at the World Chess Olympiad, served as UNDP / Sunny House Entrepreneurship Trainer & Program Coordinator (co-establishing a municipal youth hub and project "Aera"), directed the Batumi City Hall-funded project "AI vs Sapiens", and currently serve as Scout Leader in Ajara.',
        },
        {
          id: 'youth-erasmus',
          heading: '2. Erasmus+ & International Mobility Track Record (Youthpass)',
          body: '• Cyprus (Paphos, 10–11/2025): Erasmus+ "Frame by Frame — Youth Video Advocates" (Dione Youth Organization, Youthpass ID: QU3C-75ER-5PW4-5Q18).\n• Turkey (11/2025): Erasmus+ "Innovative Dreams of Airspace" (2024-1-TR01-KA152-YOU-0002422161) — Turkish Aviation Academy & MakroAir UAV Certificate (#251119-İHA-3404).\n• Ukraine (Vinnytsia, 10/2025): Erasmus+ "Economic Inclusion Through Social Entrepreneurship" (INGRIV) — Best Social Enterprise Business Plan Award.\n• Poland (11–12/2023): Fundacja EuroWeek — School of Leaders (Youth Leader facilitating English, creativity & intercultural workshops).',
        },
        {
          id: 'youth-contribution',
          heading: '3. Contribution & Dissemination Plan',
          body: 'Ready to facilitate workshops on social entrepreneurship, AI productivity tools, outdoor/scout team-building, and provide full photo/video/drone media coverage. Follow-up dissemination reaches youth across Ajara via the Scout Organization, regional colleges, and digital platforms.',
        },
        {
          id: 'youth-motivation',
          heading: '4. Project-Specific Motivation (Click to tailor per call)',
          body: 'Click here to write your specific motivation and learning goals for this Youth Exchange or Training Course…',
        },
      ],
      tableTitle: 'Youth Organizations & Leadership Roles',
      tableHeaders: ['Organization / Program', 'Role', 'Period'],
      tableRows: [
        { id: 'yr-1', item: 'Ajara Scout Organization', details: 'Scout Leader & Outdoor Facilitator', amount: '2024 – Present' },
        { id: 'yr-2', item: 'Fundacja EuroWeek (Poland)', details: 'Youth Leader — School of Leaders', amount: '2023' },
        { id: 'yr-3', item: 'Sunny House / UNDP (Kobuleti)', details: 'Program Coordinator & Trainer', amount: '2022 – 2023' },
      ],
      showTable: true,
      autoSumTable: false,
      checklist: [
        { id: 'yc-1', label: '4 Youthpass Certificates (with ID references)', checked: true },
        { id: 'yc-2', label: 'Valid Passport & Travel Insurance', checked: false },
        { id: 'yc-3', label: 'Endorsement from Ajara Scout Org / UNDP', checked: false },
        { id: 'yc-4', label: 'Project-specific motivation paragraph tailored', checked: false },
      ],
      footerSign: 'Beka Gelashvili · Youthpass & Erasmus+ Portfolio',
    },
    grantsTemplate: {
      badge: 'GRANT CONCEPT NOTE / PROPOSAL WORKSHEET',
      title: 'Grant Project Concept Title (Click to edit)',
      subtitle: 'Applicant: Beka Gelashvili (Registered Small Business / Project Lead)',
      metaLeft: 'Location: Batumi / Ajara, Georgia',
      metaRight: 'Contact: beqa.gelashvili.2@gmail.com · +995 557 204 307',
      sections: [
        {
          id: 'gr-1',
          heading: '1. Executive Summary & Objective',
          body: 'Summarize the core innovation, mission, and measurable objective in 3–4 sentences…',
        },
        {
          id: 'gr-2',
          heading: '2. Problem Statement & Target Beneficiaries',
          body: 'Describe the market or community gap and the target audience served…',
        },
        {
          id: 'gr-3',
          heading: '3. Applicant Track Record & Capacity',
          body: 'BBA in Business Administration (Ilia State University) & Diploma in Web Interface Design (BSU); Author & Director of municipality-funded "AI vs Sapiens" (2023); UNDP Entrepreneurship Coordinator; Winner of Best Social Enterprise Business Plan (Erasmus+ 2025); EBRD Going Digital graduate; Registered Small Business Owner, GMGA Trekking Guide & Certified UAV Operator.',
        },
        {
          id: 'gr-4',
          heading: '4. Implementation Timeline & Sustainability',
          body: 'Phase I: Setup & procurement · Phase II: Pilot & launch · Phase III: Commercial/community sustainability…',
        },
      ],
      tableTitle: 'Indicative Budget Summary',
      tableHeaders: ['Budget Category', 'Description / Justification', 'Amount (EUR / GEL)'],
      tableRows: [
        { id: 'gb-1', item: 'Equipment & Technical Assets', details: 'Core field or digital hardware', amount: '4500' },
        { id: 'gb-2', item: 'Digital Platform & Outreach', details: 'Web systems, media production, distribution', amount: '2500' },
      ],
      showTable: true,
      autoSumTable: true,
      currency: 'EUR',
      includeVat: false,
      checklist: [
        { id: 'gc-1', label: 'Apostilled Bachelor & BSU Design Diplomas (PDF)', checked: true },
        { id: 'gc-2', label: 'Registered Small Business Certificate (rs.ge)', checked: false },
        { id: 'gc-3', label: 'Bank of Georgia Recommendation Letter (#28/1347)', checked: true },
        { id: 'gc-4', label: '"AI vs Sapiens" (2023) & EBRD / Erasmus+ Award Proof', checked: false },
        { id: 'gc-5', label: 'Itemized Budget & Co-financing Justification', checked: false },
      ],
      footerSign: 'Applicant: Beka Gelashvili',
    },
    grantsBlank: {
      badge: 'GRANT PROPOSAL DOCUMENT',
      title: 'Untitled Grant Document',
      subtitle: 'Beka Gelashvili',
      metaLeft: 'Batumi, Georgia',
      metaRight: 'beqa.gelashvili.2@gmail.com',
      sections: [
        {
          id: 'gr-blank-1',
          heading: 'Section Heading',
          body: 'Click here to write freely or click "+ Add Block" to build custom sections…',
        },
      ],
      tableTitle: 'Budget Table',
      tableHeaders: ['Item', 'Description', 'Amount'],
      tableRows: [{ id: 'gb-b1', item: 'Item 1', details: 'Details', amount: '0.00' }],
      showTable: false,
      autoSumTable: true,
      currency: 'EUR',
      includeVat: false,
      footerSign: 'Beka Gelashvili',
    },
    tendersTemplate: {
      badge: 'TENDER & B2B TECHNICAL PROPOSAL',
      title: 'Technical & Qualification Proposal (Tender Ref # / Buyer)',
      subtitle: 'Supplier: Beka Gelashvili (Registered Small Business Status)',
      metaLeft: 'Batumi / Tbilisi, Georgia',
      metaRight: 'beqa.gelashvili.2@gmail.com · +995 557 204 307',
      sections: [
        {
          id: 'td-1',
          heading: '1. Supplier Profile & Operational Capacity',
          body: 'Full-cycle delivery capacity across regional tour/event logistics, training facilitation, licensed UAV/video production, and digital/web services under Registered Small Business status.',
        },
        {
          id: 'td-2',
          heading: '2. Relevant Past Performance',
          body: '• Batumi City Hall / Youth Center — "AI vs Sapiens" Project Director (2023).\n• UNDP / College "New Wave" — Entrepreneurship Program Coordinator & Trainer (2022–2023).\n• Georgian Chess Federation — World Chess Olympiad Manager of 100–200 Volunteers (2018).\n• LTD Pin Georgia & Minimalism.ge — Field logistics, international B2B partnerships & web delivery (2018–Present).',
        },
        {
          id: 'td-3',
          heading: '3. Execution Methodology & Deliverables Schedule',
          body: 'Outline deliverables, milestones, quality assurance, and reporting standards…',
        },
      ],
      tableTitle: 'Financial Schedule / Bill of Quantities',
      tableHeaders: ['Deliverable / Service', 'Quantity / Unit', 'Total Price (GEL)'],
      tableRows: [
        { id: 'tb-1', item: 'Service Package 1', details: '1 Lot', amount: '3000' },
        { id: 'tb-2', item: 'Logistics & Coordination', details: 'Full delivery cycle', amount: '1200' },
      ],
      showTable: true,
      autoSumTable: true,
      currency: 'GEL',
      includeVat: true,
      checklist: [
        { id: 'tc-1', label: 'Small Business / Tax Registration Extract (rs.ge)', checked: false },
        { id: 'tc-2', label: 'Past Performance Acceptance Certificates', checked: false },
        { id: 'tc-3', label: 'GMGA Guide / Protected Areas / UAV Certificates (if applicable)', checked: false },
        { id: 'tc-4', label: 'Signed Technical & Financial Proposal (with VAT check)', checked: false },
      ],
      footerSign: 'Authorized Signatory: Beka Gelashvili',
    },
    tendersBlank: {
      badge: 'TENDER / B2B PROPOSAL',
      title: 'Untitled Tender Proposal',
      subtitle: 'Beka Gelashvili',
      metaLeft: 'Batumi, Georgia',
      metaRight: 'beqa.gelashvili.2@gmail.com',
      sections: [
        {
          id: 'td-blank-1',
          heading: 'Section Heading',
          body: 'Click here to edit or add custom sections and pricing rows…',
        },
      ],
      tableTitle: 'Pricing Schedule',
      tableHeaders: ['Item', 'Unit', 'Price'],
      tableRows: [{ id: 'tb-b1', item: 'Line Item 1', details: '1 Unit', amount: '0.00' }],
      showTable: false,
      footerSign: 'Beka Gelashvili',
    },
    integrationsUI: {
      title: 'Automation, API Integrations & Opportunity Navigation Hub',
      subtitle:
        'Connect your Studio with jobs.ge, LinkedIn, and Google Docs/Drive, and jump to every career/grant/tender portal in one click.',
      bookmarkletTitle: '1. jobs.ge / LinkedIn / hr.ge — 1-Click Job Importer (Bookmarklet)',
      bookmarkletDesc:
        'Because jobs.ge and LinkedIn do not provide open free REST APIs, this browser Bookmarklet bypasses API limits cleanly: drag the green button below to your Chrome Bookmarks Bar. Whenever you open any job on jobs.ge or LinkedIn, click it to pull the Role, Company, URL, and Description directly into your Studio and auto-tailor your CV + Cover Letter!',
      bookmarkletBtnLabel: '⚡ Send to Beka CV Studio',
      bookmarkletHowTo: '← Drag this button to your Chrome Bookmarks Bar (Cmd+Shift+B)',
      gdocsTitle: '2. Google Docs & Google Drive Sync (Apps Script Webhook + .doc Export)',
      gdocsDesc:
        'Download any active sheet (CV, Cover Letter, Youth, Grant, Tender) as a .doc file for Google Docs / Word, or paste a free Google Apps Script Web App URL to push formatted Google Docs straight into your Drive folder (Beka_CV_Studio_Exports).',
      webhookPlaceholder: 'Paste Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec)',
      webhookSaveBtn: '💾 Save URL',
      webhookTestBtn: '☁️ Push Current CV to Google Docs',
      webhookSavedMsg: '✓ Webhook saved',
      webhookSentMsg: '✓ Sent to Google Drive!',
      showScriptBtn: '📜 Show Apps Script Code (25 lines)',
      copyScriptBtn: 'Copy Code',
      apiRealityTitle: '3. API Feasibility & Architecture Guide',
      apiRealityItems: [
        {
          platform: 'Google Docs / Drive / Sheets API',
          status: '100% Free & Supported',
          detail: 'Serverless Google Apps Script Web App creates live Google Docs in your Drive and logs applications to Sheets.',
        },
        {
          platform: 'jobs.ge / hr.ge / hr.gov.ge',
          status: 'Bookmarklet + Scheduled Scraper',
          detail: 'No public API exists; our 1-click Bookmarklet imports open listings instantaneously without CORS issues.',
        },
        {
          platform: 'LinkedIn',
          status: 'Bookmarklet + PDF/JSON',
          detail: 'LinkedIn Jobs API is restricted to enterprise partners, while our Bookmarklet extracts open job descriptions in 1 click.',
        },
        {
          platform: 'Gemini API (Future BYOK)',
          status: '100% Supported Client-Side',
          detail: 'Optional local API key stored only in your browser can rewrite Grant, Tender, and Cover Letter drafts on demand.',
        },
      ],
      portalTitle: '4. Opportunity Navigation Network',
      portalGroups: [
        {
          category: '💼 Jobs & Career',
          links: [
            { name: 'Jobs.ge — Ajara / Batumi', url: 'https://jobs.ge/?page=1&q=&cid=0&lid=14&jid=0', note: 'Active listings in Batumi & Ajara' },
            { name: 'Jobs.ge — Management / Ops', url: 'https://jobs.ge/?page=1&q=&cid=1&lid=0&jid=0', note: 'Administration & operations' },
            { name: 'LinkedIn Jobs — Georgia', url: 'https://www.linkedin.com/jobs/search/?location=Georgia', note: 'International & remote roles' },
            { name: 'HR.gov.ge — Public Sector', url: 'https://www.hr.gov.ge/', note: 'Municipalities, agencies & ministries' },
            { name: 'HR.ge', url: 'https://www.hr.ge/', note: 'Corporate & hospitality vacancies' },
          ],
        },
        {
          category: '🌍 Youth & Erasmus+',
          links: [
            { name: 'SALTO-YOUTH Training Calendar', url: 'https://www.salto-youth.net/tools/european-training-calendar/', note: 'Erasmus+ training courses & seminars' },
            { name: 'European Youth Portal', url: 'https://youth.europa.eu/', note: 'ESC & youth exchanges' },
            { name: 'Youthpass Portal', url: 'https://www.youthpass.eu/', note: 'Verify your Erasmus+ certificates' },
            { name: 'Youth Agency of Georgia', url: 'https://youthagency.gov.ge/', note: 'National youth programs' },
          ],
        },
        {
          category: '💡 Grants & Entrepreneurship',
          links: [
            { name: 'GITA Grants Portal', url: 'https://grants.gov.ge/', note: 'Innovation & startup grants' },
            { name: 'Enterprise Georgia', url: 'https://www.enterprisegeorgia.gov.ge/', note: 'SME & regional tourism support' },
            { name: 'EU4Business Georgia', url: 'https://eu4business.ge/', note: 'EU & EBRD SME programs' },
            { name: 'UNDP Georgia', url: 'https://www.undp.org/georgia', note: 'Regional development & calls' },
          ],
        },
        {
          category: '🏛️ Tenders & Procurement',
          links: [
            { name: 'State Procurement Agency (SPA)', url: 'https://tenders.procurement.gov.ge/', note: 'Public e-tenders (NAT / SPA)' },
            { name: 'Etenders.ge', url: 'https://etenders.ge/', note: 'Private & corporate tenders' },
            { name: 'Tenders.ge', url: 'https://tenders.ge/', note: 'NGO & donor procurement' },
          ],
        },
      ],
    },
  },
};
