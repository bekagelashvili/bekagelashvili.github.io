import type { Lang } from '../data/cv';
import {
  DEFAULT_CPV_PROFILES,
  PROCUREMENT_PORTAL_URL,
  computeTenderRelevance,
  createDemoTenders,
  daysUntilDeadline,
  type CpvInterestProfile,
  type TenderCategoryKey,
  type TenderKind,
  type TenderOpportunity,
  type TenderStatus,
} from '../data/tenders-radar';

export type TenderSubTab = 'dashboard' | 'list' | 'cpv' | 'proposal';

export interface TenderRadarState {
  tenders: TenderOpportunity[];
  profiles: CpvInterestProfile[];
  lastSyncedAt?: string;
}

interface LiveFeedPayload {
  updatedAt?: string;
  totalCount?: number;
  tenders?: TenderOpportunity[];
}

const STORAGE_TENDER_RADAR_KEY = 'beka-tender-radar-v5';
let initialAutoSyncTriggered = false;
let isSyncingLiveFeed = false;

export async function syncLiveTendersFeed(
  radar: TenderRadarState
): Promise<{ ok: boolean; count: number; updatedAt?: string }> {
  if (isSyncingLiveFeed) {
    return { ok: false, count: radar.tenders.length };
  }
  isSyncingLiveFeed = true;
  try {
    const res = await fetch(`/tenders-live.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      isSyncingLiveFeed = false;
      return { ok: false, count: radar.tenders.length };
    }
    const payload = (await res.json()) as LiveFeedPayload;
    const incoming = Array.isArray(payload.tenders) ? payload.tenders : [];
    if (incoming.length === 0) {
      isSyncingLiveFeed = false;
      return { ok: false, count: radar.tenders.length };
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    // Preserve user's saved statuses (applied / won / archived) by code or id
    const savedStatusByKey = new Map<string, TenderStatus>();
    const customUserItems: TenderOpportunity[] = [];

    for (const oldItem of radar.tenders) {
      if (oldItem.status !== 'active') {
        savedStatusByKey.set(oldItem.code, oldItem.status);
        savedStatusByKey.set(oldItem.id, oldItem.status);
      }
      const isSystemItem =
        oldItem.id.startsWith('live-') ||
        oldItem.id.startsWith('real-') ||
        Boolean(oldItem.isDemo);
      if (!isSystemItem) {
        customUserItems.push(oldItem);
      } else if (oldItem.status === 'applied' || oldItem.status === 'won') {
        // Keep applied/won tenders even after they expire from the live portal
        if (!incoming.some((inc) => inc.code === oldItem.code)) {
          customUserItems.push(oldItem);
        }
      }
    }

    const mergedLive: TenderOpportunity[] = [];
    const seenCodes = new Set<string>(customUserItems.map((x) => x.code));

    for (const item of incoming) {
      if (seenCodes.has(item.code)) continue;
      const savedSt =
        savedStatusByKey.get(item.code) || savedStatusByKey.get(item.id) || 'active';
      if (savedSt === 'active' && item.deadlineAt && item.deadlineAt < todayIso) {
        continue;
      }
      seenCodes.add(item.code);
      mergedLive.push({
        ...item,
        status: savedSt,
        isDemo: false,
      });
    }

    radar.tenders = [...customUserItems, ...mergedLive];
    radar.lastSyncedAt = payload.updatedAt || new Date().toISOString();
    saveTenderRadarState(radar);
    isSyncingLiveFeed = false;
    return { ok: true, count: radar.tenders.length, updatedAt: radar.lastSyncedAt };
  } catch {
    isSyncingLiveFeed = false;
    return { ok: false, count: radar.tenders.length };
  }
}

export function loadTenderRadarState(): TenderRadarState {
  try {
    const raw = localStorage.getItem(STORAGE_TENDER_RADAR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TenderRadarState>;
      return {
        tenders: Array.isArray(parsed.tenders) ? parsed.tenders : createDemoTenders(),
        profiles:
          Array.isArray(parsed.profiles) && parsed.profiles.length > 0
            ? parsed.profiles
            : structuredClone(DEFAULT_CPV_PROFILES),
        lastSyncedAt: parsed.lastSyncedAt,
      };
    }
  } catch {}
  return {
    tenders: createDemoTenders(),
    profiles: structuredClone(DEFAULT_CPV_PROFILES),
  };
}

export function saveTenderRadarState(radar: TenderRadarState): void {
  try {
    localStorage.setItem(STORAGE_TENDER_RADAR_KEY, JSON.stringify(radar));
  } catch {}
}

export interface TenderRadarUIOptions {
  rootEl: HTMLElement;
  lang: Lang;
  activeTab: TenderSubTab;
  radar: TenderRadarState;
  onChangeTab: (tab: TenderSubTab) => void;
  onRadarUpdated: () => void;
  onPrepareProposal: (tender: TenderOpportunity) => void;
  renderProposalInto: (container: HTMLElement) => void;
}

interface FilterPrefs {
  search: string;
  kind: 'all' | TenderKind;
  relevance: 'all' | 'high' | 'medium';
  category: 'all' | TenderCategoryKey;
  sortBy: 'deadline' | 'relevance' | 'budget' | 'newest';
  onlyClosingSoon: boolean;
  showAddForm: boolean;
}

const filterPrefs: FilterPrefs = {
  search: '',
  kind: 'all',
  relevance: 'all',
  category: 'all',
  sortBy: 'relevance',
  onlyClosingSoon: false,
  showAddForm: false,
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function buildRemindersCard(isKa: boolean): HTMLElement {
  const remCard = el('section', 'card');
  remCard.appendChild(
    el(
      'h2',
      'canvas-heading',
      isKa
        ? '📌 შესახსენებელი სია და მნიშვნელოვანი ნიუანსები'
        : '📌 Operations Checklist & Key Nuances'
    )
  );
  const remList = el('ul', 'highlights');
  const reminders = isKa
    ? [
        'ყოველკვირეული ავტო-განახლება (0 ₾, AI-ის გარეშე): ყოველ ორშაბათს 09:30-ზე GitHub Actions ავტომატურად ამოწმებს 63500000, 55200000 და 92300000 კოდებს და ანახლებს bekagelashvili.github.io/?studio=1-ს.',
        'GitHub-ის 60-დღიანი წესი: თუ 60 დღე რეპოზიტორიაში არც ერთი ახალი ტენდერი/კომიტი არ დაფიქსირდა, GitHub აჩერებს გრაფიკს — Actions → Auto-sync Tenders → Enable workflow 1 კლიკით რთავს.',
        'ონლაინ vs localhost:4322: ავტომატურად ნახლდება ონლაინ საიტი (bekagelashvili.github.io/?studio=1). ლოკალურ ასლზე განახლებისთვის გაუშვით git pull ან npm run sync:tenders.',
        'ბრაუზერის მეხსიერება (localStorage): ხელით ჩასწორებული CV, ხელმოწერა და სტატუსები ინახება ამ ბრაუზერში — სხვა კომპიუტერზე გადასატანად გამოიყენეთ 🔌 ინტეგრაციები → ☁️ Drive Sync ↑.',
        'Telegram შეტყობინებები (უფასო): @BotFather-დან აღებული TELEGRAM_BOT_TOKEN და TELEGRAM_CHAT_ID ჩასვით GitHub Secrets-ში და ახალ ტენდერებზე მყისიერი მესიჯი მოგივათ.',
      ]
    : [
        'Weekly Auto-Sync (0 GEL, No AI): Every Monday at 09:30 Tbilisi time, GitHub Actions scans CPV 63500000, 55200000, and 92300000 and updates bekagelashvili.github.io/?studio=1.',
        'GitHub 60-day inactivity rule: If no commits/new tenders happen for 60 days, re-enable Auto-sync Tenders in GitHub Actions.',
        'Live site vs localhost:4322: Only the live GitHub Pages site updates automatically; run git pull / npm run sync:tenders for local copies.',
        'Browser storage: Local edits, signature, and statuses live in localStorage — use Integrations → Drive Sync ↑ before switching devices.',
        'Telegram alerts (free): Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID to GitHub Secrets for instant mobile notifications.',
      ];
  for (const rText of reminders) {
    remList.appendChild(el('li', '', rText));
  }
  remCard.appendChild(remList);
  return remCard;
}

export function renderTenderRadarHub(opts: TenderRadarUIOptions): void {
  const {
    rootEl,
    lang,
    activeTab,
    radar,
    onChangeTab,
    onRadarUpdated,
    onPrepareProposal,
    renderProposalInto,
  } = opts;
  const isKa = lang === 'ka';
  const shell = el('div', 'tender-hub-shell');

  if (!initialAutoSyncTriggered) {
    initialAutoSyncTriggered = true;
    void syncLiveTendersFeed(radar).then((res) => {
      if (res.ok) onRadarUpdated();
    });
  }

  // Sub-tab Bar
  const subNav = el('div', 'tender-subnav no-print');
  const tabs: Array<{ key: TenderSubTab; label: string }> = [
    {
      key: 'dashboard',
      label: isKa ? '📊 დღის მიმოხილვა' : '📊 Overview',
    },
    {
      key: 'list',
      label: isKa
        ? `📡 ტენდერები & კვლევები (${radar.tenders.length})`
        : `📡 Tenders & Research (${radar.tenders.length})`,
    },
    {
      key: 'cpv',
      label: isKa ? '🎯 CPV & ინტერესები' : '🎯 CPV & Interests',
    },
    {
      key: 'proposal',
      label: isKa ? '📝 წინადადების დოკუმენტი' : '📝 Proposal Document',
    },
  ];

  tabs.forEach((t) => {
    const btn = el(
      'button',
      `studio-tab ${activeTab === t.key ? 'active' : ''}`,
      t.label
    );
    btn.type = 'button';
    btn.setAttribute('data-tender-subtab', t.key);
    btn.addEventListener('click', () => onChangeTab(t.key));
    subNav.appendChild(btn);
  });

  const syncBtn = el(
    'button',
    'btn',
    isSyncingLiveFeed
      ? isKa
        ? '⏳ განახლება…'
        : '⏳ Syncing…'
      : isKa
        ? '🔄 განახლება'
        : '🔄 Refresh Live'
  );
  syncBtn.type = 'button';
  syncBtn.setAttribute('data-sync-live-tenders', '1');
  syncBtn.title = radar.lastSyncedAt
    ? `${isKa ? 'ბოლო ავტო-სინქრონიზაცია:' : 'Last auto-sync:'} ${new Date(radar.lastSyncedAt).toLocaleString(isKa ? 'ka-GE' : 'en-GB')}`
    : isKa
      ? 'ცოცხალი ტენდერების განახლება'
      : 'Refresh live tenders';
  syncBtn.addEventListener('click', async () => {
    syncBtn.textContent = isKa ? '⏳ განახლება…' : '⏳ Syncing…';
    await syncLiveTendersFeed(radar);
    onRadarUpdated();
  });
  subNav.appendChild(syncBtn);

  const portalLink = el(
    'a',
    'btn tender-portal-link',
    '🌐 tenders.procurement.gov.ge ↗'
  );
  portalLink.href = PROCUREMENT_PORTAL_URL;
  portalLink.target = '_blank';
  portalLink.rel = 'noopener noreferrer';
  subNav.appendChild(portalLink);

  shell.appendChild(subNav);

  if (activeTab === 'proposal') {
    const propHolder = el('div');
    renderProposalInto(propHolder);
    shell.appendChild(propHolder);
    rootEl.replaceChildren(shell);
    return;
  }

  const scored = radar.tenders.map((t) => ({
    tender: t,
    rel: computeTenderRelevance(t, radar.profiles),
    daysLeft: daysUntilDeadline(t.deadlineAt),
  }));

  // =========================================================================
  // SUBTAB 1: DASHBOARD OVERVIEW
  // =========================================================================
  if (activeTab === 'dashboard') {
    const dashCard = el('section', 'card');
    const headRow = el('div', 'radar-header-row');
    const titleBox = el('div');
    const todayStr = new Date().toLocaleDateString(isKa ? 'ka-GE' : 'en-GB');
    titleBox.appendChild(
      el(
        'h1',
        'hero-name',
        isKa ? `დღის მიმოხილვა — ${todayStr}` : `Tender Radar — ${todayStr}`
      )
    );
    const syncNote = radar.lastSyncedAt
      ? ` · 🟢 ${isKa ? 'ავტო-განახლება (კვირაში ერთხელ) — ბოლო:' : 'Auto-sync (weekly) — last:'} ${new Date(radar.lastSyncedAt).toLocaleString(isKa ? 'ka-GE' : 'en-GB')}`
      : '';
    titleBox.appendChild(
      el(
        'p',
        'hero-headline',
        (isKa
          ? 'მხოლოდ თქვენი CPV კატეგორიები: 63500000 (ტურისტული სააგენტო), 55200000 (ბუნების წიაღში დასვენება), 92300000 (გასართობი)'
          : 'Focused CPVs: 63500000 (Travel Agencies), 55200000 (Nature & Camps), 92300000 (Entertainment)') + syncNote
      )
    );
    headRow.appendChild(titleBox);
    dashCard.appendChild(headRow);

    // KPI Cards
    const activeItems = scored.filter((x) => x.tender.status === 'active');
    const highRel = activeItems.filter((x) => x.rel.level === 'high');
    const marketRes = activeItems.filter((x) => x.tender.kind === 'market_research');
    const closingSoon = activeItems.filter(
      (x) => x.daysLeft !== null && x.daysLeft >= 0 && x.daysLeft <= 7
    );
    const totalBudget = activeItems.reduce((sum, x) => sum + (x.tender.budgetGel || 0), 0);

    const kpiGrid = el('div', 'radar-kpi-grid');
    const kpis: Array<{ num: string; label: string; accent?: boolean }> = [
      {
        num: String(activeItems.length),
        label: isKa ? 'აქტიური ტენდერი / კვლევა' : 'Active Opportunities',
      },
      {
        num: String(highRel.length),
        label: isKa ? 'მაღალი რელევანტურობა (≥75%)' : 'High Relevance (≥75%)',
        accent: true,
      },
      {
        num: String(marketRes.length),
        label: isKa ? 'ბაზრის კვლევა' : 'Market Research',
      },
      {
        num: String(closingSoon.length),
        label: isKa ? 'ვადა ≤ 7 დღე' : 'Closing ≤ 7 Days',
      },
      {
        num: `${totalBudget.toLocaleString('en-US')} ₾`,
        label: isKa ? 'ჯამური პოტენციალი' : 'Total Pipeline Value',
      },
    ];
    for (const k of kpis) {
      const box = el('div', `radar-kpi-card ${k.accent ? 'is-accent' : ''}`);
      box.appendChild(el('div', 'radar-kpi-num', k.num));
      box.appendChild(el('div', 'radar-kpi-label', k.label));
      kpiGrid.appendChild(box);
    }
    dashCard.appendChild(kpiGrid);

    // Action strip
    const actRow = el('div', 'radar-actions-row');
    const viewAllBtn = el(
      'button',
      'btn btn-primary',
      isKa ? 'ყველა ტენდერის ნახვა' : 'View All Tenders'
    );
    viewAllBtn.type = 'button';
    viewAllBtn.addEventListener('click', () => {
      filterPrefs.onlyClosingSoon = false;
      onChangeTab('list');
    });

    const onlySoonBtn = el(
      'button',
      'btn',
      isKa ? 'მხოლოდ დედლაინები (≤7დ)' : 'Closing Soon (≤7d)'
    );
    onlySoonBtn.type = 'button';
    onlySoonBtn.addEventListener('click', () => {
      filterPrefs.onlyClosingSoon = true;
      onChangeTab('list');
    });

    const addNewBtn = el(
      'button',
      'btn',
      isKa ? '+ ახალი ტენდერის დამატება' : '+ Add Tender'
    );
    addNewBtn.type = 'button';
    addNewBtn.addEventListener('click', () => {
      filterPrefs.showAddForm = true;
      onChangeTab('list');
    });

    const prepPropBtn = el(
      'button',
      'btn',
      isKa ? '📝 წინადადების შედგენა' : '📝 Draft Proposal'
    );
    prepPropBtn.type = 'button';
    prepPropBtn.addEventListener('click', () => onChangeTab('proposal'));

    actRow.appendChild(viewAllBtn);
    actRow.appendChild(onlySoonBtn);
    actRow.appendChild(addNewBtn);
    actRow.appendChild(prepPropBtn);
    dashCard.appendChild(actRow);
    shell.appendChild(dashCard);

    // Two-column grid: High Relevance List + Category Distribution Bars
    const splitGrid = el('div', 'radar-split-grid');

    const topCol = el('section', 'card');
    topCol.appendChild(
      el(
        'h2',
        'canvas-heading',
        isKa ? '🔥 მაღალი რელევანტურობის ტენდერები' : '🔥 High Relevance Tenders'
      )
    );
    const topItems = [...activeItems]
      .sort((a, b) => b.rel.score - a.rel.score)
      .slice(0, 4);

    if (topItems.length === 0) {
      topCol.appendChild(
        el(
          'p',
          'summary-text',
          isKa ? 'აქტიური ტენდერები ჯერ არ არის.' : 'No active tenders yet.'
        )
      );
    } else {
      const list = el('div', 'radar-mini-list');
      for (const item of topItems) {
        const row = el('div', 'radar-mini-card');
        const top = el('div', 'radar-mini-top');
        const badgeCls =
          item.rel.level === 'high'
            ? 'rel-high'
            : item.rel.level === 'medium'
              ? 'rel-med'
              : 'rel-low';
        const relLabel =
          item.rel.level === 'high'
            ? isKa
              ? `მაღალი · ${item.rel.score}`
              : `High · ${item.rel.score}`
            : isKa
              ? `საშუალო · ${item.rel.score}`
              : `Med · ${item.rel.score}`;
        top.appendChild(el('span', `rel-badge ${badgeCls}`, relLabel));
        top.appendChild(
          el(
            'span',
            'kind-pill',
            item.tender.kind === 'market_research'
              ? isKa
                ? 'ბაზრის კვლევა'
                : 'Market Research'
              : isKa
                ? 'ტენდერი'
                : 'Tender'
          )
        );
        if (item.tender.isDemo) {
          top.appendChild(el('span', 'demo-pill', isKa ? 'დემო' : 'DEMO'));
        }
        top.appendChild(
          el(
            'span',
            'radar-budget',
            `${item.tender.budgetGel.toLocaleString('en-US')} ₾`
          )
        );
        row.appendChild(top);

        row.appendChild(el('div', 'radar-mini-title', item.tender.title));
        const metaTxt = `${item.tender.buyer} · ${item.tender.code} · ${
          item.daysLeft !== null
            ? isKa
              ? `დარჩა ${item.daysLeft} დღე`
              : `${item.daysLeft}d left`
            : item.tender.deadlineAt
        }`;
        row.appendChild(el('div', 'radar-mini-meta', metaTxt));

        const act = el('div', 'radar-mini-actions');
        const openLink = el(
          'a',
          'btn',
          isKa ? '🔗 გახსნა პორტალზე ↗' : '🔗 Open Tender ↗'
        );
        openLink.href = item.tender.url;
        openLink.target = '_blank';
        openLink.rel = 'noopener noreferrer';
        openLink.style.marginRight = '0.45rem';
        openLink.style.textDecoration = 'none';
        const prepBtn = el(
          'button',
          'add-btn',
          isKa ? '📝 შეთავაზების მომზადება' : '📝 Prepare Proposal'
        );
        prepBtn.type = 'button';
        prepBtn.addEventListener('click', () => onPrepareProposal(item.tender));
        act.appendChild(openLink);
        act.appendChild(prepBtn);
        row.appendChild(act);
        list.appendChild(row);
      }
      topCol.appendChild(list);
    }
    splitGrid.appendChild(topCol);

    // Right Column: Category Distribution
    const catCol = el('section', 'card');
    catCol.appendChild(
      el(
        'h2',
        'canvas-heading',
        isKa ? '📊 კატეგორიების განაწილება' : '📊 Category Distribution'
      )
    );
    const maxCount = Math.max(
      1,
      ...radar.profiles.map(
        (p) => activeItems.filter((x) => x.tender.category === p.key).length
      )
    );
    const barsWrap = el('div', 'radar-bars-wrap');
    for (const p of radar.profiles) {
      const count = activeItems.filter((x) => x.tender.category === p.key).length;
      const pct = Math.round((count / maxCount) * 100);
      const barRow = el('div', 'radar-bar-row');
      const labelRow = el('div', 'radar-bar-head');
      labelRow.appendChild(el('span', '', isKa ? p.labelKa : p.labelEn));
      labelRow.appendChild(el('strong', '', String(count)));
      barRow.appendChild(labelRow);
      const track = el('div', 'radar-bar-track');
      const fill = el('div', 'radar-bar-fill');
      fill.style.width = `${Math.max(count > 0 ? 12 : 0, pct)}%`;
      track.appendChild(fill);
      barRow.appendChild(track);
      barsWrap.appendChild(barRow);
    }
    catCol.appendChild(barsWrap);
    splitGrid.appendChild(catCol);

    shell.appendChild(splitGrid);
    shell.appendChild(buildRemindersCard(isKa));
    rootEl.replaceChildren(shell);
    return;
  }

  // =========================================================================
  // SUBTAB 2: TENDERS & MARKET RESEARCH TABLE
  // =========================================================================
  if (activeTab === 'list') {
    const listCard = el('section', 'card');
    listCard.appendChild(
      el(
        'h2',
        'canvas-heading',
        isKa ? 'ტენდერები და ბაზრის კვლევები' : 'Tenders & Market Research'
      )
    );

    // Filter Toolbar
    const filterBar = el('div', 'radar-filter-bar');

    const searchIn = document.createElement('input');
    searchIn.type = 'search';
    searchIn.className = 'studio-input';
    searchIn.placeholder = isKa
      ? 'ძებნა: დასახელება, შემსყიდველი, CPV…'
      : 'Search title, buyer, CPV…';
    searchIn.value = filterPrefs.search;
    searchIn.addEventListener('input', () => {
      filterPrefs.search = searchIn.value;
      renderTenderRadarHub(opts);
    });

    const kindSel = document.createElement('select');
    kindSel.className = 'studio-select';
    kindSel.innerHTML = `
      <option value="all">${isKa ? 'ყველა ტიპი' : 'All Types'}</option>
      <option value="tender">${isKa ? 'ტენდერი' : 'Tender'}</option>
      <option value="market_research">${isKa ? 'ბაზრის კვლევა' : 'Market Research'}</option>
    `;
    kindSel.value = filterPrefs.kind;
    kindSel.addEventListener('change', () => {
      filterPrefs.kind = kindSel.value as FilterPrefs['kind'];
      renderTenderRadarHub(opts);
    });

    const catSel = document.createElement('select');
    catSel.className = 'studio-select';
    const allCatOpt = document.createElement('option');
    allCatOpt.value = 'all';
    allCatOpt.textContent = isKa ? 'ყველა კატეგორია' : 'All Categories';
    catSel.appendChild(allCatOpt);
    for (const p of radar.profiles) {
      const opt = document.createElement('option');
      opt.value = p.key;
      opt.textContent = isKa ? p.labelKa : p.labelEn;
      catSel.appendChild(opt);
    }
    catSel.value = filterPrefs.category;
    catSel.addEventListener('change', () => {
      filterPrefs.category = catSel.value as FilterPrefs['category'];
      renderTenderRadarHub(opts);
    });

    const relSel = document.createElement('select');
    relSel.className = 'studio-select';
    relSel.innerHTML = `
      <option value="all">${isKa ? 'ყველა რელევანტურობა' : 'All Relevance'}</option>
      <option value="high">${isKa ? 'მაღალი (≥75)' : 'High (≥75)'}</option>
      <option value="medium">${isKa ? 'საშუალო (50–74)' : 'Medium (50–74)'}</option>
    `;
    relSel.value = filterPrefs.relevance;
    relSel.addEventListener('change', () => {
      filterPrefs.relevance = relSel.value as FilterPrefs['relevance'];
      renderTenderRadarHub(opts);
    });

    const sortSel = document.createElement('select');
    sortSel.className = 'studio-select';
    sortSel.innerHTML = `
      <option value="relevance">${isKa ? 'რელევანტურობით' : 'By Relevance'}</option>
      <option value="deadline">${isKa ? 'ვადის მიხედვით' : 'By Deadline'}</option>
      <option value="budget">${isKa ? 'ბიუჯეტით' : 'By Budget'}</option>
      <option value="newest">${isKa ? 'თარიღით' : 'By Date'}</option>
    `;
    sortSel.value = filterPrefs.sortBy;
    sortSel.addEventListener('change', () => {
      filterPrefs.sortBy = sortSel.value as FilterPrefs['sortBy'];
      renderTenderRadarHub(opts);
    });

    const addToggleBtn = el(
      'button',
      'btn btn-primary',
      isKa ? '+ დამატება' : '+ Add'
    );
    addToggleBtn.type = 'button';
    addToggleBtn.setAttribute('data-toggle-add-tender', '1');
    addToggleBtn.addEventListener('click', () => {
      filterPrefs.showAddForm = !filterPrefs.showAddForm;
      renderTenderRadarHub(opts);
    });

    const csvBtn = el('button', 'btn', isKa ? '📤 CSV' : '📤 CSV');
    csvBtn.type = 'button';
    csvBtn.addEventListener('click', () => {
      const rows = [
        ['Code', 'Title', 'Buyer', 'Kind', 'CPV', 'Deadline', 'BudgetGEL', 'Status', 'URL'],
        ...radar.tenders.map((t) => [
          t.code,
          t.title.replace(/"/g, '""'),
          t.buyer.replace(/"/g, '""'),
          t.kind,
          t.cpv,
          t.deadlineAt,
          String(t.budgetGel),
          t.status,
          t.url,
        ]),
      ];
      const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
      const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Beka_Tenders_Radar_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });

    filterBar.appendChild(searchIn);
    filterBar.appendChild(catSel);
    filterBar.appendChild(kindSel);
    filterBar.appendChild(relSel);
    filterBar.appendChild(sortSel);
    filterBar.appendChild(addToggleBtn);
    filterBar.appendChild(csvBtn);

    if (radar.tenders.some((t) => t.isDemo)) {
      const clearDemoBtn = el(
        'button',
        'btn',
        isKa ? '🧹 დემო-ს წაშლა' : '🧹 Clear Demo'
      );
      clearDemoBtn.type = 'button';
      clearDemoBtn.addEventListener('click', () => {
        radar.tenders = radar.tenders.filter((t) => !t.isDemo);
        saveTenderRadarState(radar);
        onRadarUpdated();
      });
      filterBar.appendChild(clearDemoBtn);
    }

    listCard.appendChild(filterBar);

    // Quick Add Form
    if (filterPrefs.showAddForm) {
      const form = el('div', 'tender-add-form');
      const fTitle = document.createElement('input');
      fTitle.className = 'studio-input';
      fTitle.placeholder = isKa ? 'ტენდერის დასახელება *' : 'Tender Title *';

      const fBuyer = document.createElement('input');
      fBuyer.className = 'studio-input';
      fBuyer.placeholder = isKa ? 'შემსყიდველი ორგანიზაცია' : 'Buyer Organization';

      const fCode = document.createElement('input');
      fCode.className = 'studio-input';
      fCode.placeholder = 'NAT26... / CPV (e.g. 92111200)';

      const fKind = document.createElement('select');
      fKind.className = 'studio-select';
      fKind.innerHTML = `
        <option value="tender">${isKa ? 'ტენდერი' : 'Tender'}</option>
        <option value="market_research">${isKa ? 'ბაზრის კვლევა' : 'Market Research'}</option>
      `;

      const fCat = document.createElement('select');
      fCat.className = 'studio-select';
      for (const p of radar.profiles) {
        const opt = document.createElement('option');
        opt.value = p.key;
        opt.textContent = isKa ? p.labelKa : p.labelEn;
        fCat.appendChild(opt);
      }

      const fBudget = document.createElement('input');
      fBudget.type = 'number';
      fBudget.className = 'studio-input';
      fBudget.placeholder = isKa ? 'ბიუჯეტი (₾)' : 'Budget (GEL)';

      const fDeadline = document.createElement('input');
      fDeadline.type = 'date';
      fDeadline.className = 'studio-input';
      const defDate = new Date();
      defDate.setDate(defDate.getDate() + 10);
      fDeadline.value = defDate.toISOString().slice(0, 10);

      const fUrl = document.createElement('input');
      fUrl.type = 'url';
      fUrl.className = 'studio-input';
      fUrl.placeholder = PROCUREMENT_PORTAL_URL;

      const saveBtn = el(
        'button',
        'btn btn-primary',
        isKa ? '✓ შენახვა რადარში' : '✓ Save to Radar'
      );
      saveBtn.type = 'button';
      saveBtn.addEventListener('click', () => {
        if (!fTitle.value.trim()) return;
        const codeOrCpv = fCode.value.trim();
        const cpvMatch = codeOrCpv.match(/\b\d{8}\b/);
        radar.tenders.unshift({
          id: `td-${Date.now().toString(36)}`,
          code: codeOrCpv || `TND-${new Date().getFullYear()}`,
          title: fTitle.value.trim(),
          buyer: fBuyer.value.trim() || (isKa ? 'სახელმწიფო შემსყიდველი' : 'State Buyer'),
          kind: fKind.value as TenderKind,
          category: fCat.value as TenderCategoryKey,
          cpv: cpvMatch ? cpvMatch[0] : codeOrCpv,
          publishedAt: new Date().toISOString().slice(0, 10),
          deadlineAt: fDeadline.value || '',
          budgetGel: Number(fBudget.value) || 0,
          url: fUrl.value.trim() || PROCUREMENT_PORTAL_URL,
          notes: '',
          status: 'active',
          isDemo: false,
        });
        filterPrefs.showAddForm = false;
        saveTenderRadarState(radar);
        onRadarUpdated();
      });

      form.appendChild(fTitle);
      form.appendChild(fBuyer);
      form.appendChild(fCode);
      form.appendChild(fKind);
      form.appendChild(fCat);
      form.appendChild(fBudget);
      form.appendChild(fDeadline);
      form.appendChild(fUrl);
      form.appendChild(saveBtn);
      listCard.appendChild(form);
    }

    // Filter + Sort
    const q = filterPrefs.search.trim().toLowerCase();
    const filtered = scored.filter((x) => {
      if (filterPrefs.category !== 'all' && x.tender.category !== filterPrefs.category) {
        return false;
      }
      if (filterPrefs.kind !== 'all' && x.tender.kind !== filterPrefs.kind) return false;
      if (filterPrefs.relevance !== 'all' && x.rel.level !== filterPrefs.relevance) return false;
      if (filterPrefs.onlyClosingSoon && (x.daysLeft === null || x.daysLeft > 7 || x.daysLeft < 0)) {
        return false;
      }
      if (q) {
        const hay = `${x.tender.title} ${x.tender.buyer} ${x.tender.code} ${x.tender.cpv}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (filterPrefs.sortBy === 'relevance') return b.rel.score - a.rel.score;
      if (filterPrefs.sortBy === 'budget') return b.tender.budgetGel - a.tender.budgetGel;
      if (filterPrefs.sortBy === 'deadline') {
        return (a.daysLeft ?? 999) - (b.daysLeft ?? 999);
      }
      return b.tender.publishedAt.localeCompare(a.tender.publishedAt);
    });

    // Table
    const tblWrap = el('div', 'canvas-table-wrap');
    const table = el('table', 'canvas-table radar-table');
    const thead = el('thead');
    const trH = el('tr');
    const headers = isKa
      ? ['რელევანტურობა', 'ტენდერი / შემსყიდველი', 'ტიპი', 'ვადა', 'ბიუჯეტი', 'სტატუსი', 'მოქმედება']
      : ['Relevance', 'Tender / Buyer', 'Type', 'Deadline', 'Budget', 'Status', 'Action'];
    headers.forEach((h) => trH.appendChild(el('th', '', h)));
    thead.appendChild(trH);
    table.appendChild(thead);

    const tbody = el('tbody');
    filtered.forEach(({ tender, rel, daysLeft }) => {
      const tr = el('tr');

      const tdRel = el('td');
      const badgeCls =
        rel.level === 'high' ? 'rel-high' : rel.level === 'medium' ? 'rel-med' : 'rel-low';
      tdRel.appendChild(
        el(
          'span',
          `rel-badge ${badgeCls}`,
          rel.level === 'high'
            ? `${isKa ? 'მაღალი' : 'High'} · ${rel.score}`
            : rel.level === 'medium'
              ? `${isKa ? 'საშუალო' : 'Med'} · ${rel.score}`
              : `${isKa ? 'დაბალი' : 'Low'} · ${rel.score}`
        )
      );
      tr.appendChild(tdRel);

      const tdTitle = el('td');
      const titleLink = el('a', 'radar-row-title', tender.title);
      titleLink.href = tender.url || PROCUREMENT_PORTAL_URL;
      titleLink.target = '_blank';
      titleLink.rel = 'noopener noreferrer';
      tdTitle.appendChild(titleLink);
      tdTitle.appendChild(
        el(
          'div',
          'radar-row-sub',
          `${tender.buyer} · ${tender.code}${tender.cpv ? ` · CPV ${tender.cpv}` : ''}`
        )
      );
      if (tender.isDemo) {
        tdTitle.appendChild(el('span', 'demo-pill', isKa ? 'დემო' : 'DEMO'));
      }
      tr.appendChild(tdTitle);

      const tdKind = el('td');
      tdKind.appendChild(
        el(
          'span',
          'kind-pill',
          tender.kind === 'market_research'
            ? isKa
              ? 'ბაზრის კვლევა'
              : 'Research'
            : isKa
              ? 'ტენდერი'
              : 'Tender'
        )
      );
      tr.appendChild(tdKind);

      const tdDead = el('td', '', daysLeft !== null ? `${tender.deadlineAt} (${daysLeft}დ)` : tender.deadlineAt);
      tr.appendChild(tdDead);

      const tdBud = el(
        'td',
        'radar-budget-cell',
        `${tender.budgetGel.toLocaleString('en-US')} ₾`
      );
      tr.appendChild(tdBud);

      const tdStat = el('td');
      const stSel = document.createElement('select');
      stSel.className = 'studio-select';
      stSel.innerHTML = `
        <option value="active">${isKa ? 'აქტიური' : 'Active'}</option>
        <option value="applied">${isKa ? 'გაგზავნილი' : 'Applied'}</option>
        <option value="won">${isKa ? 'მოგებული' : 'Won'}</option>
        <option value="archived">${isKa ? 'არქივი' : 'Archived'}</option>
      `;
      stSel.value = tender.status;
      stSel.addEventListener('change', () => {
        tender.status = stSel.value as TenderStatus;
        saveTenderRadarState(radar);
        onRadarUpdated();
      });
      tdStat.appendChild(stSel);
      tr.appendChild(tdStat);

      const tdAct = el('td');
      const actWrap = el('div', 'radar-cell-actions');
      const goPortal = el('a', 'ctrl-btn', '↗');
      goPortal.href = tender.url || PROCUREMENT_PORTAL_URL;
      goPortal.target = '_blank';
      goPortal.rel = 'noopener noreferrer';
      goPortal.title = isKa ? 'გახსნა tenders.procurement.gov.ge-ზე' : 'Open on procurement.gov.ge';
      goPortal.style.textDecoration = 'none';

      const propBtn = el('button', 'add-btn', isKa ? '📝 წინადადება' : '📝 Proposal');
      propBtn.type = 'button';
      propBtn.setAttribute('data-prepare-proposal', tender.id);
      propBtn.addEventListener('click', () => onPrepareProposal(tender));

      const rmBtn = el('button', 'ctrl-btn ctrl-btn-danger', '×');
      rmBtn.type = 'button';
      rmBtn.addEventListener('click', () => {
        const idx = radar.tenders.findIndex((x) => x.id === tender.id);
        if (idx >= 0) {
          radar.tenders.splice(idx, 1);
          saveTenderRadarState(radar);
          onRadarUpdated();
        }
      });
      actWrap.appendChild(goPortal);
      actWrap.appendChild(propBtn);
      actWrap.appendChild(rmBtn);
      tdAct.appendChild(actWrap);
      tr.appendChild(tdAct);

      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tblWrap.appendChild(table);
    listCard.appendChild(tblWrap);

    shell.appendChild(listCard);
    rootEl.replaceChildren(shell);
    return;
  }

  // =========================================================================
  // SUBTAB 3: CPV & INTERESTS PROFILE
  // =========================================================================
  const cpvCard = el('section', 'card');
  cpvCard.appendChild(
    el(
      'h2',
      'canvas-heading',
      isKa
        ? '🎯 თქვენი CPV კოდები და ინტერესების პროფილი'
        : '🎯 Your CPV Codes & Relevance Profile'
    )
  );
  cpvCard.appendChild(
    el(
      'p',
      'summary-text',
      isKa
        ? 'აქტიური კატეგორიები, CPV კოდები და საკვანძო სიტყვები ავტომატურად ითვლის თითოეული ტენდერის რელევანტურობას (0–99).'
        : 'Enabled categories, CPV codes, and keywords automatically score each tender from 0–99.'
    )
  );

  const cpvGrid = el('div', 'radar-cpv-grid');
  radar.profiles.forEach((prof) => {
    const box = el('div', 'cert-item');
    const top = el('div', 'cert-top');
    const lbl = el('label', 'checklist-item');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = prof.enabled;
    cb.addEventListener('change', () => {
      prof.enabled = cb.checked;
      saveTenderRadarState(radar);
      onRadarUpdated();
    });
    lbl.appendChild(cb);
    lbl.appendChild(el('strong', '', isKa ? prof.labelKa : prof.labelEn));
    top.appendChild(lbl);
    box.appendChild(top);

    const cpvIn = document.createElement('input');
    cpvIn.className = 'studio-input';
    cpvIn.value = prof.cpvCodes.join(', ');
    cpvIn.placeholder = 'CPV codes';
    cpvIn.addEventListener('change', () => {
      prof.cpvCodes = cpvIn.value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      saveTenderRadarState(radar);
    });
    box.appendChild(el('span', 'cert-date', 'CPV:'));
    box.appendChild(cpvIn);

    const kwIn = document.createElement('input');
    kwIn.className = 'studio-input';
    kwIn.value = prof.keywords.join(', ');
    kwIn.placeholder = 'Keywords';
    kwIn.addEventListener('change', () => {
      prof.keywords = kwIn.value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      saveTenderRadarState(radar);
    });
    box.appendChild(el('span', 'cert-date', isKa ? 'საკვანძო სიტყვები:' : 'Keywords:'));
    box.appendChild(kwIn);

    cpvGrid.appendChild(box);
  });
  cpvCard.appendChild(cpvGrid);
  shell.appendChild(cpvCard);
  shell.appendChild(buildRemindersCard(isKa));

  rootEl.replaceChildren(shell);
}
