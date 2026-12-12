import type {
  ApplicationStatus,
  CertificateCategory,
  ColorThemeKey,
  CoverLetterTemplateConfig,
  CoverLetterTemplateKey,
  DensityMode,
  DocMode,
  FontKey,
  Lang,
  LayoutMode,
  LocalizedCV,
  PhotoMode,
  PresetKey,
  SectionKey,
  VacancyPresetConfig,
} from '../data/cv';
import {
  analyzeAndTailorVacancy,
  applyCoverLetterTemplate,
  type MatchAnalysisResult,
} from './vacancy-matcher';
import {
  APPS_SCRIPT_WEBHOOK_CODE,
  workspacesMaster,
  type CanvasDocumentData,
} from '../data/workspaces';
import {
  STORAGE_WEBHOOK_KEY,
  buildJobImporterBookmarklet,
  consumeIncomingJobImport,
  exportElementAsWordDoc,
  pushToGoogleDocsWebhook,
  syncLoadFromDrive,
  syncSaveToDrive,
} from './integrations';
import {
  STORAGE_GEMINI_KEY,
  buildTailoredAiPrompt,
  generateQrSvg,
  runGeminiRewrite,
  type AiRewriteResult,
} from './ai-and-qr';
import {
  loadTenderRadarState,
  renderTenderRadarHub,
  saveTenderRadarState,
  type TenderRadarState,
  type TenderSubTab,
} from './tender-radar-ui';
import { renderAiWorkspace } from './ai-workspace-ui';

interface ProfileMeta {
  phone: string;
  phoneHref: string;
  email: string;
  linkedinUrl: string;
  linkedinHandle: string;
  githubUrl: string;
  githubHandle: string;
  siteUrl: string;
  avatarUrl: string;
  portraitUrl: string;
}

interface MasterPayload {
  cvData: Record<Lang, LocalizedCV>;
  profileMeta: ProfileMeta;
  vacancyPresets: Record<PresetKey, Record<Lang, VacancyPresetConfig>>;
  coverLetterTemplates: Record<
    CoverLetterTemplateKey,
    Record<Lang, CoverLetterTemplateConfig>
  >;
}

interface BuilderState {
  profileMeta: ProfileMeta;
  cvData: Record<Lang, LocalizedCV>;
  activePreset: PresetKey;
  activeVersionId: string;
  docMode: DocMode;
  layoutMode: LayoutMode;
  densityMode: DensityMode;
  photoMode: PhotoMode;
  customPhotoDataUrl?: string;
  colorTheme: ColorThemeKey;
  fontFamily: FontKey;
  customAccent?: string;
  brightness: number;
  textScale?: number;
  showQr?: boolean;
  qrTarget?: 'site' | 'linkedin';
  workspaces: Record<
    Lang,
    {
      youth: CanvasDocumentData;
      grants: CanvasDocumentData;
      tenders: CanvasDocumentData;
    }
  >;
}

interface SavedVersion {
  id: string;
  name: string;
  updatedAt: string;
  data: BuilderState;
}

interface ApplicationLogEntry {
  id: string;
  company: string;
  role: string;
  jobUrl: string;
  dateSent: string;
  status: ApplicationStatus;
  snapshot: BuilderState;
}

interface FullBackupBundle {
  kind: 'beka-cv-studio-backup-v2';
  state: BuilderState;
  savedVersions: SavedVersion[];
  applications: ApplicationLogEntry[];
}

const STORAGE_STATE_KEY = 'beka-cv-builder-v2';
const STORAGE_VERSIONS_KEY = 'beka-cv-saved-versions-v2';
const STORAGE_APPS_KEY = 'beka-cv-applications-v1';
const STORAGE_UNLOCK_KEY = 'beka-studio-unlocked';
const STORAGE_LANG_KEY = 'cv-lang';
const STORAGE_THEME_KEY = 'cv-theme';

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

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

function moveItem<T>(arr: T[], index: number, delta: -1 | 1): boolean {
  const target = index + delta;
  if (target < 0 || target >= arr.length) return false;
  const [item] = arr.splice(index, 1);
  if (item === undefined) return false;
  arr.splice(target, 0, item);
  return true;
}

function reorderByIds<T extends { id: string }>(arr: T[], order?: string[]): T[] {
  if (!order || order.length === 0) return arr;
  const map = new Map(arr.map((item) => [item.id, item]));
  const result: T[] = [];
  for (const id of order) {
    const found = map.get(id);
    if (found) {
      result.push(found);
      map.delete(id);
    }
  }
  for (const leftover of map.values()) {
    result.push(leftover);
  }
  return result;
}

function resizeImageToDataUrl(file: File, maxSize = 240): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read-failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img-failed'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ctx-failed'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function loadMaster(): MasterPayload | null {
  const script = document.getElementById('cv-master-data');
  if (!script?.textContent) return null;
  try {
    return JSON.parse(script.textContent) as MasterPayload;
  } catch {
    return null;
  }
}

function sanitizeRichHtml(rawHtml: string): string {
  const tpl = document.createElement('template');
  tpl.innerHTML = rawHtml;
  const allowedTags = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'A', 'BR']);

  const walk = (node: Node): void => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const elNode = child as HTMLElement;
        if (!allowedTags.has(elNode.tagName)) {
          const textNode = document.createTextNode(elNode.textContent || '');
          node.replaceChild(textNode, elNode);
          continue;
        }
        // Strip unsafe attributes; only keep safe http(s)/mailto href on <a>
        const attrs = Array.from(elNode.attributes);
        for (const attr of attrs) {
          if (elNode.tagName === 'A' && attr.name === 'href') {
            const val = attr.value.trim();
            if (!/^(https?:|mailto:|tel:)/i.test(val)) {
              elNode.removeAttribute('href');
            }
          } else {
            elNode.removeAttribute(attr.name);
          }
        }
        if (elNode.tagName === 'A' && elNode.getAttribute('href')) {
          elNode.setAttribute('target', '_blank');
          elNode.setAttribute('rel', 'noopener noreferrer');
        }
        walk(elNode);
      } else if (child.nodeType !== Node.TEXT_NODE) {
        node.removeChild(child);
      }
    }
  };

  walk(tpl.content);
  return tpl.innerHTML;
}

export function initCVBuilder(): void {
  const master = loadMaster();
  const rootEl = document.getElementById('cv-root');
  const studioNavEl = document.getElementById('studio-nav');
  const editorBarEl = document.getElementById('editor-bar');
  const editToggleBtn = document.getElementById('edit-toggle');
  const docModeBtn = document.getElementById('doc-mode-toggle');
  const topExportDocBtn = document.getElementById('top-export-doc');
  const langToggleBtn = document.getElementById('lang-toggle');
  const themeToggleBtn = document.getElementById('theme-toggle');
  const printBtn = document.getElementById('print-btn');
  const brandMarkEl = document.querySelector('.brand-mark');

  if (!master || !rootEl || !editorBarEl) return;

  const STORAGE_SIGNATURE_KEY = 'beka-studio-signature-data';
  const docRoot = document.documentElement;
  let editMode = false;
  let activeDrawer:
    | 'none'
    | 'layout'
    | 'style'
    | 'format'
    | 'versions'
    | 'matcher'
    | 'applog'
    | 'ai' = 'layout';
  let activeCertFilter: 'all' | CertificateCategory = 'all';
  let openBulletBanks = new Set<string>();
  let saveTimer: number | undefined;

  // AI Assistant working state
  let aiBriefText = '';
  let aiResult: AiRewriteResult | null = null;
  let aiLoading = false;
  let aiError = '';

  // Undo / Redo history stack
  const undoStack: string[] = [];
  const redoStack: string[] = [];
  let lastSnapshotJson = '';
  let isRestoringHistory = false;

  // Tender Radar state
  let tenderRadarState: TenderRadarState = loadTenderRadarState();
  let activeTenderTab: TenderSubTab = 'dashboard';

  // Matcher working inputs (preserved while drawer stays open)
  let matcherCompany = '';
  let matcherRole = '';
  let matcherText = '';
  let lastMatchResult: MatchAnalysisResult | null = null;

  // Private Studio Gate
  const checkInitialUnlock = (): boolean => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('studio') === '1') {
        localStorage.setItem(STORAGE_UNLOCK_KEY, '1');
        params.delete('studio');
        const cleanQuery = params.toString();
        const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
        return true;
      }
      if (params.get('studio') === '0') {
        localStorage.removeItem(STORAGE_UNLOCK_KEY);
        return false;
      }
      if (localStorage.getItem(STORAGE_UNLOCK_KEY) === '1') {
        return true;
      }
      if (localStorage.getItem(STORAGE_UNLOCK_KEY) === '0') {
        return false;
      }
    } catch {}
    return (
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    );
  };

  let studioUnlocked = checkInitialUnlock();

  const createDefaultWorkspaces = () => ({
    ka: {
      youth: deepClone(workspacesMaster.ka.youthDoc),
      grants: deepClone(workspacesMaster.ka.grantsTemplate),
      tenders: deepClone(workspacesMaster.ka.tendersTemplate),
    },
    en: {
      youth: deepClone(workspacesMaster.en.youthDoc),
      grants: deepClone(workspacesMaster.en.grantsTemplate),
      tenders: deepClone(workspacesMaster.en.tendersTemplate),
    },
  });

  const createDefaultState = (): BuilderState => ({
    profileMeta: deepClone(master.profileMeta),
    cvData: deepClone(master.cvData),
    activePreset: 'full',
    activeVersionId: '',
    docMode: 'cv',
    layoutMode: 'visual',
    densityMode: 'normal',
    photoMode: 'portrait',
    colorTheme: 'forest',
    fontFamily: 'default',
    brightness: 100,
    textScale: 100,
    showQr: false,
    qrTarget: 'site',
    workspaces: createDefaultWorkspaces(),
  });

  const refreshStateSchemas = (rawState: BuilderState): BuilderState => {
    for (const lang of ['ka', 'en'] as Lang[]) {
      const m = master.cvData[lang];
      const c = rawState.cvData[lang];
      c.ui = deepClone(m.ui);
      if (c.headline) {
        c.headline = c.headline.replace(/სერტიფიციცირებული/g, 'სერტიფიცირებული');
      }
      if (c.summary) {
        c.summary = c.summary.replace(/სერტიფიციცირებული/g, 'სერტიფიცირებული');
      }
      if (!c.endorsements) c.endorsements = deepClone(m.endorsements);
      if (!c.endorsementsTitle) c.endorsementsTitle = m.endorsementsTitle;
      if (!c.coverLetter) c.coverLetter = deepClone(m.coverLetter);
      if (!c.hiddenSections) c.hiddenSections = { endorsements: true };
      // Ensure bulletBank exists on known experience items
      const bankMap = new Map(m.experience.map((e) => [e.id, e.bulletBank]));
      for (const exp of c.experience) {
        if (!exp.bulletBank && bankMap.get(exp.id)) {
          exp.bulletBank = deepClone(bankMap.get(exp.id));
        }
      }
      if (rawState.workspaces?.[lang]) {
        const defaults = createDefaultWorkspaces()[lang];
        for (const k of ['youth', 'grants', 'tenders'] as const) {
          const w = rawState.workspaces[lang][k];
          const dw = defaults[k];
          if (w) {
            if (w.autoSumTable === undefined && dw.autoSumTable !== undefined) {
              w.autoSumTable = dw.autoSumTable;
            }
            if (!w.currency && dw.currency) {
              w.currency = dw.currency;
            }
            if (w.includeVat === undefined && dw.includeVat !== undefined) {
              w.includeVat = dw.includeVat;
            }
            if (!w.checklist && dw.checklist) {
              w.checklist = deepClone(dw.checklist);
            }
          }
        }
      }
    }
    if (!rawState.profileMeta.portraitUrl) {
      rawState.profileMeta.portraitUrl = master.profileMeta.portraitUrl;
    }
    rawState.docMode = rawState.docMode || 'cv';
    rawState.layoutMode = rawState.layoutMode || 'visual';
    rawState.densityMode = rawState.densityMode || 'normal';
    rawState.photoMode = rawState.photoMode || 'portrait';
    rawState.colorTheme = rawState.colorTheme || 'forest';
    rawState.fontFamily = rawState.fontFamily || 'default';
    rawState.brightness = typeof rawState.brightness === 'number' ? rawState.brightness : 100;
    const defWs = createDefaultWorkspaces();
    if (!rawState.workspaces) {
      rawState.workspaces = defWs;
    } else {
      for (const l of ['ka', 'en'] as Lang[]) {
        rawState.workspaces[l] = rawState.workspaces[l] || defWs[l];
        rawState.workspaces[l].youth = rawState.workspaces[l].youth || defWs[l].youth;
        rawState.workspaces[l].grants = rawState.workspaces[l].grants || defWs[l].grants;
        rawState.workspaces[l].tenders = rawState.workspaces[l].tenders || defWs[l].tenders;
      }
    }
    return rawState;
  };

  const loadState = (): BuilderState => {
    try {
      const raw = localStorage.getItem(STORAGE_STATE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw) as Partial<BuilderState>;
      if (!parsed.cvData?.ka || !parsed.cvData?.en || !parsed.profileMeta) {
        return createDefaultState();
      }
      return refreshStateSchemas(parsed as BuilderState);
    } catch {
      return createDefaultState();
    }
  };

  const loadVersions = (): SavedVersion[] => {
    try {
      const raw = localStorage.getItem(STORAGE_VERSIONS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SavedVersion[]) : [];
    } catch {
      return [];
    }
  };

  const loadApplications = (): ApplicationLogEntry[] => {
    try {
      const raw = localStorage.getItem(STORAGE_APPS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as ApplicationLogEntry[]) : [];
    } catch {
      return [];
    }
  };

  let state: BuilderState = loadState();
  lastSnapshotJson = JSON.stringify(state);
  let savedVersions: SavedVersion[] = loadVersions();
  let applications: ApplicationLogEntry[] = loadApplications();

  const getLang = (): Lang => (docRoot.dataset.lang === 'en' ? 'en' : 'ka');

  const loadSignatureData = (): string => {
    try {
      return localStorage.getItem(STORAGE_SIGNATURE_KEY) || '';
    } catch {
      return '';
    }
  };

  const saveSignatureData = (dataUrl: string): void => {
    try {
      if (dataUrl) {
        localStorage.setItem(STORAGE_SIGNATURE_KEY, dataUrl);
      } else {
        localStorage.removeItem(STORAGE_SIGNATURE_KEY);
      }
    } catch {}
  };

  const persistState = (): void => {
    try {
      const nextJson = JSON.stringify(state);
      if (!isRestoringHistory && lastSnapshotJson && nextJson !== lastSnapshotJson) {
        undoStack.push(lastSnapshotJson);
        if (undoStack.length > 40) undoStack.shift();
        redoStack.length = 0;
      }
      lastSnapshotJson = nextJson;
      localStorage.setItem(STORAGE_STATE_KEY, nextJson);
    } catch {}
  };

  const undoState = (): void => {
    const prev = undoStack.pop();
    if (!prev) return;
    try {
      redoStack.push(JSON.stringify(state));
      isRestoringHistory = true;
      state = refreshStateSchemas(JSON.parse(prev) as BuilderState);
      lastSnapshotJson = JSON.stringify(state);
      localStorage.setItem(STORAGE_STATE_KEY, lastSnapshotJson);
      isRestoringHistory = false;
      renderAll();
    } catch {
      isRestoringHistory = false;
    }
  };

  const redoState = (): void => {
    const next = redoStack.pop();
    if (!next) return;
    try {
      undoStack.push(JSON.stringify(state));
      isRestoringHistory = true;
      state = refreshStateSchemas(JSON.parse(next) as BuilderState);
      lastSnapshotJson = JSON.stringify(state);
      localStorage.setItem(STORAGE_STATE_KEY, lastSnapshotJson);
      isRestoringHistory = false;
      renderAll();
    } catch {
      isRestoringHistory = false;
    }
  };

  const updateA4Meter = (): void => {
    const badge = document.getElementById('a4-meter-badge');
    const existingGuide = rootEl.querySelector('.a4-guide-line');
    if (existingGuide) existingGuide.remove();
    if (state.docMode === 'integrations') {
      if (badge) badge.textContent = '';
      return;
    }
    const pagePx = 1032; // ~273mm printable A4 height at 96dpi
    const h = rootEl.scrollHeight;
    const ratio = Math.max(0.5, h / pagePx);
    if (badge) {
      const formatted = ratio.toFixed(1);
      badge.textContent = `~${formatted} A4`;
      badge.className = `a4-meter ${ratio <= 1.08 ? 'a4-meter-ok' : 'a4-meter-warn'}`;
    }
    if (editMode && h > pagePx + 30) {
      const guide = el('div', 'a4-guide-line no-print');
      guide.style.top = `${pagePx}px`;
      guide.appendChild(
        el(
          'span',
          'a4-guide-label',
          getLang() === 'ka' ? '— A4 გვერდი 1 / 2 საზღვარი —' : '— A4 Page 1 / 2 Break —'
        )
      );
      rootEl.appendChild(guide);
    }
  };

  const schedulePersist = (): void => {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(persistState, 180);
  };

  const persistVersions = (): void => {
    try {
      localStorage.setItem(STORAGE_VERSIONS_KEY, JSON.stringify(savedVersions));
    } catch {}
  };

  const persistApplications = (): void => {
    try {
      localStorage.setItem(STORAGE_APPS_KEY, JSON.stringify(applications));
    } catch {}
  };

  const resolvePhotoSrc = (): string | null => {
    if (state.layoutMode === 'ats' || state.photoMode === 'none') return null;
    if (state.photoMode === 'custom' && state.customPhotoDataUrl) {
      return state.customPhotoDataUrl;
    }
    if (state.photoMode === 'github') {
      return state.profileMeta.avatarUrl;
    }
    return state.profileMeta.portraitUrl || state.profileMeta.avatarUrl;
  };

  const isEditableDocumentView = (): boolean =>
    state.docMode !== 'integrations' &&
    state.docMode !== 'ai' &&
    !(state.docMode === 'tenders' && activeTenderTab !== 'proposal');

  const syncDocumentAttributes = (): void => {
    const lang = getLang();
    const cv = state.cvData[lang];
    const isDocView = isEditableDocumentView();
    document.title = cv.pageTitle;
    docRoot.dataset.layout = state.layoutMode;
    docRoot.dataset.density = state.densityMode;
    docRoot.dataset.doc = state.docMode;
    docRoot.dataset.palette = state.colorTheme || 'forest';
    docRoot.dataset.font = state.fontFamily || 'default';
    docRoot.style.setProperty('--cv-brightness', `${state.brightness || 100}%`);
    docRoot.style.setProperty('--cv-scale', String((state.textScale || 100) / 100));
    if (state.customAccent) {
      docRoot.style.setProperty('--accent', state.customAccent);
      docRoot.style.setProperty('--accent-soft', `${state.customAccent}1f`);
    } else {
      docRoot.style.removeProperty('--accent');
      docRoot.style.removeProperty('--accent-soft');
    }
    docRoot.classList.toggle('edit-mode-active', editMode && isDocView);

    if (editToggleBtn) {
      editToggleBtn.hidden = !studioUnlocked || !isDocView;
      editToggleBtn.textContent = editMode
        ? lang === 'ka'
          ? '✓ მზადაა'
          : '✓ Done'
        : lang === 'ka'
          ? 'რედაქტირება'
          : 'Edit';
      editToggleBtn.classList.toggle('btn-editing', editMode);
      editToggleBtn.setAttribute('aria-pressed', String(editMode));
    }

    if (topExportDocBtn) {
      topExportDocBtn.hidden = !studioUnlocked || !isDocView;
    }

    if (printBtn) {
      printBtn.hidden = !isDocView;
    }

    if (docModeBtn) {
      // Topbar single button replaced by the 6-tab #studio-nav bar
      docModeBtn.hidden = true;
    }
  };

  const makeEditable = (
    node: HTMLElement,
    getValue: () => string,
    setValue: (next: string) => void
  ): void => {
    node.textContent = getValue();
    if (!editMode) return;
    node.contentEditable = 'true';
    node.spellcheck = false;
    node.addEventListener('input', () => {
      setValue((node.textContent || '').trim());
      schedulePersist();
    });
  };

  const makeRichEditable = (
    node: HTMLElement,
    getValue: () => string,
    setValue: (next: string) => void
  ): void => {
    node.innerHTML = sanitizeRichHtml(getValue());
    if (!editMode) return;
    node.contentEditable = 'true';
    node.spellcheck = false;
    node.addEventListener('input', () => {
      setValue(sanitizeRichHtml(node.innerHTML));
      schedulePersist();
    });
  };

  const createControlCluster = (
    ui: LocalizedCV['ui'],
    opts: {
      isHidden: boolean;
      canMoveUp: boolean;
      canMoveDown: boolean;
      onToggleHide: () => void;
      onMoveUp: () => void;
      onMoveDown: () => void;
      onDelete: () => void;
      extraButton?: { label: string; onClick: () => void };
    }
  ): HTMLElement => {
    const bar = el('div', 'edit-controls no-print');

    if (opts.extraButton) {
      const ext = el('button', 'ctrl-btn', opts.extraButton.label);
      ext.type = 'button';
      const handler = opts.extraButton.onClick;
      ext.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        handler();
      });
      bar.appendChild(ext);
    }

    const hideBtn = el(
      'button',
      'ctrl-btn',
      opts.isHidden ? `👁 ${ui.showItem}` : `🚫 ${ui.hideItem}`
    );
    hideBtn.type = 'button';
    hideBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      opts.onToggleHide();
    });
    bar.appendChild(hideBtn);

    const upBtn = el('button', 'ctrl-btn', '↑');
    upBtn.type = 'button';
    upBtn.title = ui.moveUp;
    upBtn.disabled = !opts.canMoveUp;
    upBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      opts.onMoveUp();
    });
    bar.appendChild(upBtn);

    const downBtn = el('button', 'ctrl-btn', '↓');
    downBtn.type = 'button';
    downBtn.title = ui.moveDown;
    downBtn.disabled = !opts.canMoveDown;
    downBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      opts.onMoveDown();
    });
    bar.appendChild(downBtn);

    const delBtn = el('button', 'ctrl-btn ctrl-btn-danger', '×');
    delBtn.type = 'button';
    delBtn.title = ui.deleteItem;
    delBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      opts.onDelete();
    });
    bar.appendChild(delBtn);

    return bar;
  };

  const createSectionHeader = (
    titleText: string,
    sectionKey: SectionKey,
    cv: LocalizedCV,
    onAdd?: () => void
  ): HTMLElement => {
    const isHidden = Boolean(cv.hiddenSections?.[sectionKey]);
    const row = el('div', 'section-header-bar');
    row.appendChild(el('h2', 'section-label', titleText));

    if (editMode) {
      const actions = el('div', 'section-ctrl-row no-print');
      const toggleBtn = el(
        'button',
        `ctrl-btn ${isHidden ? 'ctrl-btn-warn' : ''}`,
        isHidden ? cv.ui.hideSection : cv.ui.showSection
      );
      toggleBtn.type = 'button';
      toggleBtn.addEventListener('click', () => {
        cv.hiddenSections = cv.hiddenSections || {};
        cv.hiddenSections[sectionKey] = !isHidden;
        persistState();
        renderAll();
      });
      actions.appendChild(toggleBtn);

      if (onAdd) {
        const addBtn = el('button', 'add-btn', cv.ui.addItem);
        addBtn.type = 'button';
        addBtn.addEventListener('click', onAdd);
        actions.appendChild(addBtn);
      }
      row.appendChild(actions);
    }

    return row;
  };

  const createSidebarHeader = (
    titleText: string,
    sectionKey: SectionKey,
    cv: LocalizedCV,
    onAdd?: () => void
  ): HTMLElement => {
    const isHidden = Boolean(cv.hiddenSections?.[sectionKey]);
    const row = el('div', 'section-header-bar');
    const heading = el('h2', 'sidebar-heading', titleText);
    heading.style.margin = '0';
    row.style.marginBottom = '0.85rem';
    row.appendChild(heading);

    if (editMode) {
      const actions = el('div', 'section-ctrl-row no-print');
      const toggleBtn = el(
        'button',
        `ctrl-btn ${isHidden ? 'ctrl-btn-warn' : ''}`,
        isHidden ? '🚫' : '👁'
      );
      toggleBtn.type = 'button';
      toggleBtn.title = isHidden ? cv.ui.hideSection : cv.ui.showSection;
      toggleBtn.addEventListener('click', () => {
        cv.hiddenSections = cv.hiddenSections || {};
        cv.hiddenSections[sectionKey] = !isHidden;
        persistState();
        renderAll();
      });
      actions.appendChild(toggleBtn);

      if (onAdd) {
        const addBtn = el('button', 'add-btn', '+');
        addBtn.type = 'button';
        addBtn.title = cv.ui.addItem;
        addBtn.addEventListener('click', onAdd);
        actions.appendChild(addBtn);
      }
      row.appendChild(actions);
    }

    return row;
  };

  const applyPreset = (presetKey: PresetKey): void => {
    for (const lang of ['ka', 'en'] as Lang[]) {
      const masterCv = deepClone(master.cvData[lang]);
      const preset = master.vacancyPresets[presetKey][lang];
      const currentCv = state.cvData[lang];
      const hiddenSet = new Set(preset.hiddenIds || []);

      currentCv.headline = preset.headline;
      currentCv.summary = preset.summary;
      currentCv.hiddenSections = deepClone(preset.hiddenSections || { endorsements: true });
      currentCv.hidePhone = presetKey === 'full' ? true : false;
      currentCv.hideEmail = false;
      currentCv.hideLinkedin = false;
      currentCv.hideGithub = false;
      currentCv.hideWebsite = false;

      currentCv.experience = reorderByIds(
        deepClone(masterCv.experience),
        preset.experienceOrder
      ).map((item) => ({ ...item, hidden: hiddenSet.has(item.id) }));

      currentCv.certificates = deepClone(masterCv.certificates).map((item) => ({
        ...item,
        hidden: hiddenSet.has(item.id),
      }));

      currentCv.endorsements = deepClone(masterCv.endorsements).map((item) => ({
        ...item,
        hidden: hiddenSet.has(item.id),
      }));

      currentCv.skills = reorderByIds(
        deepClone(masterCv.skills),
        preset.skillsOrder
      ).map((item) => ({ ...item, hidden: hiddenSet.has(item.id) }));

      currentCv.education = deepClone(masterCv.education).map((item) => ({
        ...item,
        hidden: hiddenSet.has(item.id),
      }));

      currentCv.leadership = deepClone(masterCv.leadership).map((item) => ({
        ...item,
        hidden: hiddenSet.has(item.id),
      }));

      currentCv.projects = deepClone(masterCv.projects).map((item) => ({
        ...item,
        hidden: hiddenSet.has(item.id),
      }));

      currentCv.languages = deepClone(masterCv.languages).map((item) => ({
        ...item,
        hidden: hiddenSet.has(item.id),
      }));
    }

    state.activePreset = presetKey;
    state.activeVersionId = '';
    activeCertFilter = 'all';
    persistState();
    renderAll();
  };

  // ===========================================================================
  // STUDIO TOOLBAR & DRAWERS (Vacancy Matcher + Sent Applications Log)
  // ===========================================================================
  const renderEditorBar = (): void => {
    if (!editMode || !studioUnlocked || !isEditableDocumentView()) {
      editorBarEl.hidden = true;
      editorBarEl.replaceChildren();
      return;
    }

    editorBarEl.hidden = false;
    const lang = getLang();
    const isKa = lang === 'ka';
    const cv = state.cvData[lang];
    const ui = cv.ui;

    const inner = el('div', 'editor-bar-inner');

    // Primary 1-Row Minimalist Inspector Bar
    const topBar = el('div', 'inspector-top-row');
    const leftGroup = el('div', 'editor-group');

    const undoBtn = el('button', 'editor-btn', '↶');
    undoBtn.type = 'button';
    undoBtn.title = isKa ? 'უკან (Cmd+Z)' : 'Undo (Cmd+Z)';
    undoBtn.disabled = undoStack.length === 0;
    undoBtn.setAttribute('data-undo-btn', '1');
    undoBtn.addEventListener('click', undoState);
    leftGroup.appendChild(undoBtn);

    const redoBtn = el('button', 'editor-btn', '↷');
    redoBtn.type = 'button';
    redoBtn.title = isKa ? 'წინ (Cmd+Shift+Z)' : 'Redo (Cmd+Shift+Z)';
    redoBtn.disabled = redoStack.length === 0;
    redoBtn.setAttribute('data-redo-btn', '1');
    redoBtn.addEventListener('click', redoState);
    leftGroup.appendChild(redoBtn);

    const a4Badge = el('span', 'a4-meter', '~1.0 A4');
    a4Badge.id = 'a4-meter-badge';
    a4Badge.title = isKa ? 'სავარაუდო A4 გვერდების რაოდენობა' : 'Estimated A4 page count';
    leftGroup.appendChild(a4Badge);

    const nav = el('div', 'inspector-nav');
    const inspectorTabs: Array<{
      key: typeof activeDrawer;
      label: string;
      show?: boolean;
    }> = [
      {
        key: 'layout',
        label: isKa ? 'შაბლონი' : 'Layout',
        show: state.docMode === 'cv' || state.docMode === 'cover-letter',
      },
      { key: 'style', label: isKa ? 'დიზაინი' : 'Style', show: true },
      { key: 'format', label: isKa ? 'ტექსტი & ხელმოწერა' : 'Text & Sign', show: true },
      { key: 'versions', label: isKa ? 'ვერსიები' : 'Versions', show: true },
      { key: 'matcher', label: isKa ? 'ვაკანსია' : 'Match', show: true },
      { key: 'ai', label: 'AI', show: true },
      {
        key: 'applog',
        label: isKa ? `ისტორია (${applications.length})` : `Sent (${applications.length})`,
        show: true,
      },
    ];

    if (
      activeDrawer === 'layout' &&
      state.docMode !== 'cv' &&
      state.docMode !== 'cover-letter'
    ) {
      activeDrawer = 'style';
    }

    for (const tab of inspectorTabs) {
      if (tab.show === false) continue;
      const tBtn = el(
        'button',
        `inspector-tab ${activeDrawer === tab.key ? 'active' : ''}`,
        tab.label
      );
      tBtn.type = 'button';
      tBtn.setAttribute('data-drawer-btn', tab.key);
      tBtn.addEventListener('click', () => {
        activeDrawer = activeDrawer === tab.key ? 'none' : tab.key;
        renderEditorBar();
      });
      nav.appendChild(tBtn);
    }
    leftGroup.appendChild(nav);
    topBar.appendChild(leftGroup);

    const lockBtn = el(
      'button',
      'editor-btn btn-ghost',
      isKa ? 'სტუდიის დამალვა' : 'Lock Studio'
    );
    lockBtn.type = 'button';
    lockBtn.setAttribute('data-lock-studio', '1');
    lockBtn.addEventListener('click', () => {
      studioUnlocked = false;
      editMode = false;
      try {
        localStorage.setItem(STORAGE_UNLOCK_KEY, '0');
      } catch {}
      renderAll();
    });
    topBar.appendChild(lockBtn);
    inner.appendChild(topBar);

    // PANEL 1: LAYOUT & PRESETS
    if (activeDrawer === 'layout') {
      const formatRow = el('div', 'inspector-panel');

    if (state.docMode === 'cv') {
      const presetGroup = el('div', 'editor-group');
      presetGroup.appendChild(el('span', 'editor-label', ui.presetsLabel));
      for (const key of ['full', 'operations', 'digital', 'tourism'] as PresetKey[]) {
        const chip = el(
          'button',
          `preset-chip ${state.activePreset === key ? 'active' : ''}`,
          ui.presets[key]
        );
        chip.type = 'button';
        chip.setAttribute('data-preset', key);
        chip.addEventListener('click', () => applyPreset(key));
        presetGroup.appendChild(chip);
      }
      formatRow.appendChild(presetGroup);

      // Layout + Density + Photo group
      const layoutGroup = el('div', 'editor-group');
      layoutGroup.appendChild(el('span', 'editor-label', ui.layoutLabel));

      const visBtn = el(
        'button',
        `preset-chip ${state.layoutMode === 'visual' ? 'active' : ''}`,
        ui.layoutVisual
      );
      visBtn.type = 'button';
      visBtn.setAttribute('data-layout-btn', 'visual');
      visBtn.addEventListener('click', () => {
        state.layoutMode = 'visual';
        persistState();
        renderAll();
      });
      layoutGroup.appendChild(visBtn);

      const atsBtn = el(
        'button',
        `preset-chip ${state.layoutMode === 'ats' ? 'active' : ''}`,
        ui.layoutAts
      );
      atsBtn.type = 'button';
      atsBtn.setAttribute('data-layout-btn', 'ats');
      atsBtn.addEventListener('click', () => {
        state.layoutMode = 'ats';
        persistState();
        renderAll();
      });
      layoutGroup.appendChild(atsBtn);

      const compactBtn = el(
        'button',
        `preset-chip ${state.densityMode === 'compact' ? 'active' : ''}`,
        ui.densityCompact
      );
      compactBtn.type = 'button';
      compactBtn.setAttribute('data-density-btn', 'compact');
      compactBtn.addEventListener('click', () => {
        state.densityMode = state.densityMode === 'compact' ? 'normal' : 'compact';
        persistState();
        renderAll();
      });
      layoutGroup.appendChild(compactBtn);

      // Photo Mode
      if (state.layoutMode === 'visual') {
        layoutGroup.appendChild(el('span', 'editor-label', ui.photoLabel));
        const photoSelect = el('select', 'version-select');
        photoSelect.name = 'cv-photo-mode';
        const pOpts: Array<{ value: PhotoMode; label: string }> = [
          { value: 'portrait', label: ui.photoPortrait },
          { value: 'github', label: ui.photoGithub },
          { value: 'none', label: ui.photoNone },
        ];
        if (state.customPhotoDataUrl) {
          pOpts.splice(2, 0, { value: 'custom', label: 'Custom' });
        }
        for (const po of pOpts) {
          const opt = el('option', undefined, po.label);
          opt.value = po.value;
          if (state.photoMode === po.value) opt.selected = true;
          photoSelect.appendChild(opt);
        }
        photoSelect.addEventListener('change', () => {
          state.photoMode = photoSelect.value as PhotoMode;
          persistState();
          renderAll();
        });
        layoutGroup.appendChild(photoSelect);

        const photoInput = document.createElement('input');
        photoInput.type = 'file';
        photoInput.name = 'cv-custom-photo';
        photoInput.accept = 'image/*';
        photoInput.hidden = true;
        photoInput.addEventListener('change', async () => {
          const file = photoInput.files?.[0];
          if (!file) return;
          try {
            const dataUrl = await resizeImageToDataUrl(file, 260);
            state.customPhotoDataUrl = dataUrl;
            state.photoMode = 'custom';
            persistState();
            renderAll();
          } catch {}
        });

        const uploadPhotoBtn = el('button', 'editor-btn', ui.photoUpload);
        uploadPhotoBtn.type = 'button';
        uploadPhotoBtn.addEventListener('click', () => photoInput.click());
        layoutGroup.appendChild(uploadPhotoBtn);
        layoutGroup.appendChild(photoInput);
      }

      formatRow.appendChild(layoutGroup);
    } else if (state.docMode === 'cover-letter') {
      // Cover Letter template bar
      const clGroup = el('div', 'editor-group');
      clGroup.appendChild(el('span', 'editor-label', ui.clTemplatesLabel));
      const tplKeys: CoverLetterTemplateKey[] = [
        'operations',
        'digital',
        'tourism',
        'international',
      ];
      for (const tk of tplKeys) {
        const tpl = master.coverLetterTemplates[tk][lang];
        const btn = el('button', 'preset-chip', tpl.label);
        btn.type = 'button';
        btn.setAttribute('data-cl-tpl', tk);
        btn.addEventListener('click', () => {
          for (const l of ['ka', 'en'] as Lang[]) {
            applyCoverLetterTemplate(
              state.cvData[l],
              master.coverLetterTemplates[tk][l],
              state.cvData[lang].coverLetter.company,
              state.cvData[lang].coverLetter.role
            );
          }
          persistState();
          renderAll();
        });
        clGroup.appendChild(btn);
      }
      formatRow.appendChild(clGroup);
      }
      inner.appendChild(formatRow);
    }

    // PANEL 2: SAVED VERSIONS + BACKUP / RESTORE / RESET
    if (activeDrawer === 'versions') {
      const verPanel = el('div', 'inspector-panel');
      const versionGroup = el('div', 'editor-group');
    versionGroup.appendChild(el('span', 'editor-label', ui.savedVersionsLabel));

    const select = el('select', 'version-select');
    select.name = 'cv-saved-version';
    select.setAttribute('aria-label', ui.savedVersionsLabel);
    const placeholderOpt = el('option', undefined, ui.savedPlaceholder);
    placeholderOpt.value = '';
    select.appendChild(placeholderOpt);
    for (const ver of savedVersions) {
      const opt = el('option', undefined, ver.name);
      opt.value = ver.id;
      if (state.activeVersionId === ver.id) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => {
      const picked = savedVersions.find((v) => v.id === select.value);
      if (!picked) return;
      state = refreshStateSchemas(deepClone(picked.data));
      state.activeVersionId = picked.id;
      persistState();
      renderAll();
    });
    versionGroup.appendChild(select);

    const saveBtn = el('button', 'editor-btn editor-btn-accent', ui.saveVersionButton);
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => {
      const defaultName = matcherCompany
        ? `${matcherCompany}${matcherRole ? ` — ${matcherRole}` : ''}`
        : '';
      const name = window.prompt(ui.savePrompt, defaultName);
      if (!name || !name.trim()) return;
      const version: SavedVersion = {
        id: uid('ver'),
        name: name.trim(),
        updatedAt: new Date().toISOString(),
        data: deepClone(state),
      };
      savedVersions.unshift(version);
      state.activeVersionId = version.id;
      persistVersions();
      persistState();
      renderEditorBar();
    });
    versionGroup.appendChild(saveBtn);

    if (state.activeVersionId) {
      const delVerBtn = el('button', 'editor-btn editor-btn-danger', ui.deleteVersionButton);
      delVerBtn.type = 'button';
      delVerBtn.addEventListener('click', () => {
        savedVersions = savedVersions.filter((v) => v.id !== state.activeVersionId);
        state.activeVersionId = '';
        persistVersions();
        persistState();
        renderEditorBar();
      });
      versionGroup.appendChild(delVerBtn);
    }

    const exportBtn = el('button', 'editor-btn', ui.exportJsonButton);
    exportBtn.type = 'button';
    exportBtn.addEventListener('click', () => {
      const bundle: FullBackupBundle = {
        kind: 'beka-cv-studio-backup-v2',
        state,
        savedVersions,
        applications,
      };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `beka-cv-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    versionGroup.appendChild(exportBtn);

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.name = 'cv-backup-import';
    fileInput.accept = 'application/json,.json';
    fileInput.hidden = true;
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (parsed.kind === 'beka-cv-studio-backup-v2' && parsed.state) {
          state = refreshStateSchemas(parsed.state as BuilderState);
          if (Array.isArray(parsed.savedVersions)) savedVersions = parsed.savedVersions;
          if (Array.isArray(parsed.applications)) applications = parsed.applications;
          persistState();
          persistVersions();
          persistApplications();
          renderAll();
        } else if (parsed.cvData?.ka && parsed.cvData?.en && parsed.profileMeta) {
          state = refreshStateSchemas(parsed as BuilderState);
          persistState();
          renderAll();
        }
      } catch {}
    });

    const importBtn = el('button', 'editor-btn', ui.importJsonButton);
    importBtn.type = 'button';
    importBtn.addEventListener('click', () => fileInput.click());
    versionGroup.appendChild(importBtn);
    versionGroup.appendChild(fileInput);

    const resetBtn = el('button', 'editor-btn editor-btn-danger', ui.resetButton);
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      if (!window.confirm(ui.resetConfirm)) return;
      state = createDefaultState();
      activeCertFilter = 'all';
      lastMatchResult = null;
      persistState();
      renderAll();
    });
    versionGroup.appendChild(resetBtn);

      verPanel.appendChild(versionGroup);
      inner.appendChild(verPanel);
    }

    // PANEL 3: STYLE (Themes + 5 Georgian Fonts + Color + Lightness + Scale)
    if (activeDrawer === 'style') {
      const styleRow = el('div', 'inspector-panel');
      const themeGroup = el('div', 'editor-group');
    themeGroup.appendChild(el('span', 'editor-label', ui.themeLabel));
    const themeSel = el('select', 'version-select');
    themeSel.name = 'cv-color-theme';
    for (const tk of ['forest', 'navy', 'graphite', 'terracotta', 'plum'] as ColorThemeKey[]) {
      const opt = el('option', undefined, ui.themes[tk]);
      opt.value = tk;
      if (state.colorTheme === tk) opt.selected = true;
      themeSel.appendChild(opt);
    }
    themeSel.addEventListener('change', () => {
      state.colorTheme = themeSel.value as ColorThemeKey;
      state.customAccent = undefined;
      persistState();
      syncDocumentAttributes();
    });
    themeGroup.appendChild(themeSel);

    // Font selector (5 Georgian fonts from Google Drive + default)
    themeGroup.appendChild(el('span', 'editor-label', ui.fontLabel));
    const fontSel = el('select', 'version-select');
    fontSel.name = 'cv-font-family';
    for (const fk of [
      'default',
      'bpg-sans',
      'bpg-glaho',
      'bpg-dejavusans',
      'bpg-dejavuserif',
      'bpg-excelsior',
    ] as FontKey[]) {
      const opt = el('option', undefined, ui.fonts[fk]);
      opt.value = fk;
      if (state.fontFamily === fk) opt.selected = true;
      fontSel.appendChild(opt);
    }
    fontSel.addEventListener('change', () => {
      state.fontFamily = fontSel.value as FontKey;
      persistState();
      syncDocumentAttributes();
    });
    themeGroup.appendChild(fontSel);

    // Accent color picker
    themeGroup.appendChild(el('span', 'editor-label', ui.accentColorLabel));
    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.name = 'cv-accent-color';
    colorInput.className = 'color-picker-input';
    colorInput.value = state.customAccent || '#1d4e3f';
    colorInput.addEventListener('input', () => {
      state.customAccent = colorInput.value;
      schedulePersist();
      syncDocumentAttributes();
    });
    themeGroup.appendChild(colorInput);

    // Brightness / Lightness slider ("გაღიავება")
    themeGroup.appendChild(el('span', 'editor-label', ui.brightnessLabel));
    const brightSlider = document.createElement('input');
    brightSlider.type = 'range';
    brightSlider.name = 'cv-brightness';
    brightSlider.className = 'brightness-slider';
    brightSlider.min = '88';
    brightSlider.max = '115';
    brightSlider.value = String(state.brightness || 100);
    brightSlider.addEventListener('input', () => {
      state.brightness = Number(brightSlider.value);
      schedulePersist();
      syncDocumentAttributes();
    });
    themeGroup.appendChild(brightSlider);

    // Text Scale Slider (85% - 115%)
    const scaleLabel = el('span', 'editor-label', lang === 'ka' ? 'მასშტაბი:' : 'Scale:');
    themeGroup.appendChild(scaleLabel);
    const scaleSlider = document.createElement('input');
    scaleSlider.type = 'range';
    scaleSlider.className = 'brightness-slider';
    scaleSlider.setAttribute('data-scale-slider', '1');
    scaleSlider.min = '85';
    scaleSlider.max = '115';
    scaleSlider.value = String(state.textScale || 100);
    scaleSlider.title = `${state.textScale || 100}%`;
    scaleSlider.addEventListener('input', () => {
      state.textScale = Number(scaleSlider.value);
      scaleSlider.title = `${state.textScale}%`;
      schedulePersist();
      syncDocumentAttributes();
      requestAnimationFrame(updateA4Meter);
    });
    themeGroup.appendChild(scaleSlider);
      styleRow.appendChild(themeGroup);
      inner.appendChild(styleRow);
    }

    // PANEL 4: TEXT FORMATTING, QR & SIGNATURE
    if (activeDrawer === 'format') {
      const textPanel = el('div', 'inspector-panel');
      const fmtGroup = el('div', 'editor-group');
      fmtGroup.appendChild(el('span', 'editor-label', ui.formatLabel));

      const makeFormatBtn = (
        label: string,
        cmd: string,
        title: string,
        extraCss = ''
      ): HTMLButtonElement => {
        const b = el('button', `format-btn ${extraCss}`, label);
        b.type = 'button';
        b.title = title;
        b.setAttribute('data-rich-cmd', cmd);
        b.addEventListener('mousedown', (e) => {
          e.preventDefault();
        });
        b.addEventListener('click', () => {
          if (cmd === 'createLink') {
            const url = window.prompt(ui.linkPrompt, 'https://');
            if (!url || !url.trim()) return;
            document.execCommand('createLink', false, url.trim());
          } else {
            document.execCommand(cmd, false);
          }
          const active = document.activeElement;
          if (active instanceof HTMLElement && active.isContentEditable) {
            active.dispatchEvent(new Event('input', { bubbles: true }));
          }
        });
        return b;
      };

      const boldB = makeFormatBtn('B', 'bold', 'Bold');
      boldB.style.fontWeight = '700';
      const italicB = makeFormatBtn('I', 'italic', 'Italic');
      italicB.style.fontStyle = 'italic';
      const underB = makeFormatBtn('U', 'underline', 'Underline');
      underB.style.textDecoration = 'underline';
      const linkB = makeFormatBtn(isKa ? 'ლინკი' : 'Link', 'createLink', ui.addLinkButton);
      const unlinkB = makeFormatBtn(
        isKa ? 'ლინკის მოხსნა' : 'Unlink',
        'unlink',
        ui.unlinkButton
      );

      fmtGroup.appendChild(boldB);
      fmtGroup.appendChild(italicB);
      fmtGroup.appendChild(underB);
      fmtGroup.appendChild(linkB);
      fmtGroup.appendChild(unlinkB);

      const qrBtn = el(
        'button',
        `preset-chip ${state.showQr ? 'active' : ''}`,
        state.showQr ? 'QR ✓' : 'QR'
      );
      qrBtn.type = 'button';
      qrBtn.setAttribute('data-qr-toggle', '1');
      qrBtn.title = isKa ? 'ბეჭდური QR კოდის ჩვენება' : 'Show printable QR code';
      qrBtn.addEventListener('click', () => {
        state.showQr = !state.showQr;
        persistState();
        renderAll();
      });
      fmtGroup.appendChild(qrBtn);

      const existingSig = loadSignatureData();
      const sigFileInput = document.createElement('input');
      sigFileInput.type = 'file';
      sigFileInput.accept = 'image/*';
      sigFileInput.hidden = true;
      sigFileInput.addEventListener('change', async () => {
        const f = sigFileInput.files?.[0];
        if (!f) return;
        try {
          const dataUrl = await resizeImageToDataUrl(f, 340);
          saveSignatureData(dataUrl);
          renderAll();
        } catch {}
      });
      fmtGroup.appendChild(sigFileInput);

      const sigBtn = el(
        'button',
        `preset-chip ${existingSig ? 'active' : ''}`,
        existingSig
          ? isKa
            ? 'ხელმოწერა ×'
            : 'Clear Sign'
          : isKa
            ? 'ხელმოწერა'
            : 'Signature'
      );
      sigBtn.type = 'button';
      sigBtn.setAttribute('data-signature-btn', '1');
      sigBtn.addEventListener('click', () => {
        if (loadSignatureData()) {
          saveSignatureData('');
          renderAll();
        } else {
          sigFileInput.click();
        }
      });
      fmtGroup.appendChild(sigBtn);

      textPanel.appendChild(fmtGroup);
      inner.appendChild(textPanel);
    }

    // =========================================================================
    // DRAWER A: VACANCY KEYWORD MATCHER
    // =========================================================================
    if (activeDrawer === 'matcher') {
      const drawer = el('div', 'studio-drawer');
      drawer.appendChild(el('h3', 'drawer-title', ui.matcherTitle));

      const inputsRow = el('div', 'matcher-inputs-row');
      const compInput = document.createElement('input');
      compInput.type = 'text';
      compInput.name = 'matcher-company';
      compInput.className = 'studio-input';
      compInput.placeholder = ui.matcherCompanyPlaceholder;
      compInput.value = matcherCompany;
      compInput.addEventListener('input', () => {
        matcherCompany = compInput.value;
      });

      const roleInput = document.createElement('input');
      roleInput.type = 'text';
      roleInput.name = 'matcher-role';
      roleInput.className = 'studio-input';
      roleInput.placeholder = ui.matcherRolePlaceholder;
      roleInput.value = matcherRole;
      roleInput.addEventListener('input', () => {
        matcherRole = roleInput.value;
      });

      const runBtn = el('button', 'btn btn-primary', ui.matcherRunButton);
      runBtn.type = 'button';
      runBtn.setAttribute('data-run-matcher', '1');

      inputsRow.appendChild(compInput);
      inputsRow.appendChild(roleInput);
      inputsRow.appendChild(runBtn);
      drawer.appendChild(inputsRow);

      const textArea = document.createElement('textarea');
      textArea.name = 'matcher-job-text';
      textArea.className = 'studio-textarea';
      textArea.rows = 4;
      textArea.placeholder = ui.matcherTextPlaceholder;
      textArea.value = matcherText;
      textArea.addEventListener('input', () => {
        matcherText = textArea.value;
      });
      drawer.appendChild(textArea);

      runBtn.addEventListener('click', () => {
        lastMatchResult = analyzeAndTailorVacancy({
          jobText: matcherText,
          company: matcherCompany,
          roleTitle: matcherRole,
          masterData: master.cvData,
          targetStateData: state.cvData,
          presets: master.vacancyPresets,
          clTemplates: master.coverLetterTemplates,
          activeLang: lang,
        });
        state.activePreset = lastMatchResult.presetUsed;
        state.activeVersionId = '';
        persistState();
        renderAll();
      });

      if (lastMatchResult) {
        const resBox = el('div', 'matcher-results');
        if (lastMatchResult.matchedKeywords.length > 0) {
          const row1 = el('div', 'editor-group');
          row1.appendChild(el('span', 'editor-label', ui.matcherMatchedLabel));
          for (const kw of lastMatchResult.matchedKeywords) {
            row1.appendChild(el('span', 'keyword-chip keyword-matched', `✓ ${kw}`));
          }
          resBox.appendChild(row1);
        }
        if (lastMatchResult.suggestedSkills.length > 0) {
          const row2 = el('div', 'editor-group');
          row2.appendChild(el('span', 'editor-label', ui.matcherMissingLabel));
          for (const sk of lastMatchResult.suggestedSkills) {
            const addChip = el('button', 'keyword-chip keyword-suggest', `+ ${sk}`);
            addChip.type = 'button';
            addChip.addEventListener('click', () => {
              const targetGroup = state.cvData[lang].skills[0];
              if (targetGroup && !targetGroup.items.includes(sk)) {
                targetGroup.items.unshift(sk);
                if (lastMatchResult) {
                  lastMatchResult.suggestedSkills = lastMatchResult.suggestedSkills.filter(
                    (s) => s !== sk
                  );
                }
                persistState();
                renderAll();
              }
            });
            row2.appendChild(addChip);
          }
          resBox.appendChild(row2);
        }
        drawer.appendChild(resBox);
      }

      inner.appendChild(drawer);
    }

    // =========================================================================
    // DRAWER B: SENT APPLICATIONS TRACKER & SNAPSHOT ARCHIVE
    // =========================================================================
    if (activeDrawer === 'applog') {
      const drawer = el('div', 'studio-drawer');
      drawer.appendChild(el('h3', 'drawer-title', ui.appLogTitle));

      const addRow = el('div', 'matcher-inputs-row');
      const compIn = document.createElement('input');
      compIn.type = 'text';
      compIn.name = 'applog-company';
      compIn.className = 'studio-input';
      compIn.placeholder = ui.matcherCompanyPlaceholder;
      compIn.value = matcherCompany || cv.coverLetter.company;

      const roleIn = document.createElement('input');
      roleIn.type = 'text';
      roleIn.name = 'applog-role';
      roleIn.className = 'studio-input';
      roleIn.placeholder = ui.matcherRolePlaceholder;
      roleIn.value = matcherRole || cv.headline.split('·')[0]?.trim() || '';

      const urlIn = document.createElement('input');
      urlIn.type = 'url';
      urlIn.name = 'applog-url';
      urlIn.className = 'studio-input';
      urlIn.placeholder = ui.appLogUrlPlaceholder;

      const logBtn = el('button', 'btn btn-primary', ui.appLogAddButton);
      logBtn.type = 'button';
      logBtn.setAttribute('data-add-applog', '1');
      logBtn.addEventListener('click', () => {
        const cName = compIn.value.trim();
        const rName = roleIn.value.trim();
        if (!cName) return;
        const entry: ApplicationLogEntry = {
          id: uid('app'),
          company: cName,
          role: rName || cv.headline,
          jobUrl: urlIn.value.trim(),
          dateSent: new Date().toISOString().slice(0, 10),
          status: 'sent',
          snapshot: deepClone(state),
        };
        applications.unshift(entry);
        persistApplications();
        renderEditorBar();
      });

      addRow.appendChild(compIn);
      addRow.appendChild(roleIn);
      addRow.appendChild(urlIn);
      addRow.appendChild(logBtn);
      drawer.appendChild(addRow);

      if (applications.length === 0) {
        drawer.appendChild(el('p', 'edu-note', ui.appLogEmpty));
      } else {
        const list = el('div', 'app-log-list');
        applications.forEach((app, idx) => {
          const row = el('div', 'app-log-row');
          const info = el('div', 'app-log-info');
          const titleStrong = el('strong', undefined, `${app.company} — ${app.role}`);
          info.appendChild(titleStrong);
          const dateMeta = el('span', 'entry-period', ` · ${app.dateSent}`);
          info.appendChild(dateMeta);
          if (app.jobUrl) {
            const link = el('a', 'verify-link', ' ↗');
            link.href = app.jobUrl;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            info.appendChild(link);
          }
          row.appendChild(info);

          const actions = el('div', 'editor-group');
          const statusSel = el('select', 'version-select');
          statusSel.name = `app-status-${app.id}`;
          for (const st of ['sent', 'interview', 'offer', 'rejected'] as ApplicationStatus[]) {
            const o = el('option', undefined, ui.appStatusLabels[st]);
            o.value = st;
            if (app.status === st) o.selected = true;
            statusSel.appendChild(o);
          }
          statusSel.addEventListener('change', () => {
            app.status = statusSel.value as ApplicationStatus;
            persistApplications();
          });
          actions.appendChild(statusSel);

          const restoreBtn = el('button', 'editor-btn editor-btn-accent', ui.appLogOpenButton);
          restoreBtn.type = 'button';
          restoreBtn.setAttribute('data-restore-app', app.id);
          restoreBtn.addEventListener('click', () => {
            state = refreshStateSchemas(deepClone(app.snapshot));
            persistState();
            renderAll();
          });
          actions.appendChild(restoreBtn);

          const delBtn = el('button', 'ctrl-btn ctrl-btn-danger', '×');
          delBtn.type = 'button';
          delBtn.addEventListener('click', () => {
            applications.splice(idx, 1);
            persistApplications();
            renderEditorBar();
          });
          actions.appendChild(delBtn);

          row.appendChild(actions);
          list.appendChild(row);
        });
        drawer.appendChild(list);
      }

      inner.appendChild(drawer);
    }

    // =========================================================================
    // DRAWER C: AI REWRITE ASSISTANT (Prompt Copy + Optional Gemini API)
    // =========================================================================
    if (activeDrawer === 'ai') {
      const drawer = el('div', 'studio-drawer');
      drawer.appendChild(
        el(
          'h3',
          'drawer-title',
          lang === 'ka'
            ? '✨ AI გადაწერის დამხმარე (პრომპტი ან პირადი Gemini API)'
            : '✨ AI Rewrite Assistant (Copy Prompt or Personal Gemini API)'
        )
      );

      const apiRow = el('div', 'matcher-inputs-row');
      const keyInput = document.createElement('input');
      keyInput.type = 'password';
      keyInput.className = 'studio-input';
      keyInput.placeholder =
        lang === 'ka'
          ? 'სურვილისამებრ: Gemini API Key (ინახება მხოლოდ ამ ბრაუზერში)'
          : 'Optional: Gemini API Key (stored only in this browser)';
      try {
        keyInput.value = localStorage.getItem(STORAGE_GEMINI_KEY) || '';
      } catch {}
      keyInput.addEventListener('change', () => {
        try {
          localStorage.setItem(STORAGE_GEMINI_KEY, keyInput.value.trim());
        } catch {}
      });

      const copyPromptBtn = el(
        'button',
        'btn',
        lang === 'ka' ? '📋 პრომპტის კოპირება' : '📋 Copy AI Prompt'
      );
      copyPromptBtn.type = 'button';
      copyPromptBtn.setAttribute('data-ai-copy-prompt', '1');

      const runAiBtn = el(
        'button',
        'btn btn-primary',
        aiLoading
          ? lang === 'ka'
            ? '⏳ მუშავდება…'
            : '⏳ Generating…'
          : lang === 'ka'
            ? '✨ AI გადაწერა'
            : '✨ Rewrite with Gemini'
      );
      runAiBtn.type = 'button';
      runAiBtn.disabled = aiLoading;
      runAiBtn.setAttribute('data-ai-run', '1');

      apiRow.appendChild(keyInput);
      apiRow.appendChild(copyPromptBtn);
      apiRow.appendChild(runAiBtn);
      drawer.appendChild(apiRow);

      const briefArea = document.createElement('textarea');
      briefArea.className = 'studio-textarea';
      briefArea.rows = 3;
      briefArea.placeholder =
        lang === 'ka'
          ? 'ჩასვით ვაკანსიის, გრანტის ან ტენდერის ტექსტი…'
          : 'Paste target vacancy, grant, or tender requirements…';
      briefArea.value = aiBriefText || matcherText;
      briefArea.addEventListener('input', () => {
        aiBriefText = briefArea.value;
      });
      drawer.appendChild(briefArea);

      copyPromptBtn.addEventListener('click', async () => {
        const prompt = buildTailoredAiPrompt({
          lang,
          docMode: state.docMode,
          targetText: aiBriefText || matcherText,
          currentTitle: cv.headline,
          currentSummary: cv.summary,
        });
        try {
          await navigator.clipboard.writeText(prompt);
          copyPromptBtn.textContent = lang === 'ka' ? '✓ დაკოპირდა' : '✓ Copied';
        } catch {}
      });

      runAiBtn.addEventListener('click', async () => {
        const key = keyInput.value.trim();
        try {
          if (key) localStorage.setItem(STORAGE_GEMINI_KEY, key);
        } catch {}
        const prompt = buildTailoredAiPrompt({
          lang,
          docMode: state.docMode,
          targetText: aiBriefText || matcherText,
          currentTitle: cv.headline,
          currentSummary: cv.summary,
        });
        aiLoading = true;
        aiError = '';
        renderEditorBar();
        const res = await runGeminiRewrite(key, prompt);
        aiLoading = false;
        if (res.ok) {
          aiResult = res;
        } else {
          aiError =
            res.error === 'missing_key'
              ? lang === 'ka'
                ? 'ჩასვით Gemini API Key ან გამოიყენეთ „📋 პრომპტის კოპირება“.'
                : 'Enter a Gemini API Key or use "📋 Copy AI Prompt" for free.'
              : `${lang === 'ka' ? 'შეცდომა:' : 'Error:'} ${res.error}`;
        }
        renderEditorBar();
      });

      if (aiError) {
        drawer.appendChild(el('p', 'editor-hint', aiError));
      }

      if (aiResult && aiResult.ok) {
        const preview = el('div', 'matcher-result-box');
        if (aiResult.summary) {
          preview.appendChild(el('p', 'summary-text', `Summary: ${aiResult.summary}`));
        }
        if (aiResult.coverLetterIntro) {
          preview.appendChild(
            el('p', 'summary-text', `Intro: ${aiResult.coverLetterIntro}`)
          );
        }
        const applyAiBtn = el(
          'button',
          'btn btn-primary',
          lang === 'ka'
            ? '✓ ჩასმა CV-სა და სამოტივაციოში'
            : '✓ Apply to CV & Cover Letter'
        );
        applyAiBtn.type = 'button';
        applyAiBtn.addEventListener('click', () => {
          if (aiResult?.summary) {
            cv.summary = aiResult.summary;
          }
          if (aiResult?.bullets && aiResult.bullets.length && cv.experience[0]) {
            cv.experience[0].highlights = aiResult.bullets;
          }
          if (aiResult?.coverLetterIntro && cv.coverLetter.paragraphs.length) {
            cv.coverLetter.paragraphs[0] = aiResult.coverLetterIntro;
          }
          persistState();
          renderAll();
        });
        preview.appendChild(applyAiBtn);
        drawer.appendChild(preview);
      }

      inner.appendChild(drawer);
    }

    editorBarEl.replaceChildren(inner);
  };

  // ===========================================================================
  // COVER LETTER SHEET RENDERER
  // ===========================================================================
  const renderCoverLetter = (): void => {
    const lang = getLang();
    const cv = state.cvData[lang];
    const cl = cv.coverLetter;
    const meta = state.profileMeta;

    const sheet = el('article', 'card cover-letter-sheet');

    // Letterhead
    const head = el('header', 'cl-header');
    const headLeft = el('div');
    const nameH1 = el('h1', 'hero-name');
    makeEditable(
      nameH1,
      () => cv.name,
      (v) => {
        cv.name = v;
      }
    );
    headLeft.appendChild(nameH1);
    const headlineP = el('p', 'hero-headline');
    makeEditable(
      headlineP,
      () => cv.headline,
      (v) => {
        cv.headline = v;
      }
    );
    headLeft.appendChild(headlineP);
    head.appendChild(headLeft);

    const headRight = el('div', 'cl-contact-meta');
    if (!cv.hidePhone || editMode) {
      headRight.appendChild(el('div', undefined, meta.phone));
    }
    if (!cv.hideEmail || editMode) {
      headRight.appendChild(el('div', undefined, meta.email));
    }
    if (!cv.hideLinkedin || editMode) {
      headRight.appendChild(el('div', undefined, meta.linkedinHandle));
    }
    headRight.appendChild(el('div', undefined, cv.location));
    head.appendChild(headRight);
    sheet.appendChild(head);

    // Recipient + Date bar
    const metaRow = el('div', 'cl-recipient-row');
    const recLeft = el('div');
    const compEl = el('div', 'cl-company');
    makeEditable(
      compEl,
      () => cl.company,
      (v) => {
        cl.company = v;
      }
    );
    const recEl = el('div', 'cl-recipient');
    makeEditable(
      recEl,
      () => cl.recipient,
      (v) => {
        cl.recipient = v;
      }
    );
    recLeft.appendChild(compEl);
    recLeft.appendChild(recEl);

    const dateEl = el('div', 'entry-period');
    makeEditable(
      dateEl,
      () => cl.date,
      (v) => {
        cl.date = v;
      }
    );
    metaRow.appendChild(recLeft);
    metaRow.appendChild(dateEl);
    sheet.appendChild(metaRow);

    // Subject
    const subjEl = el('h2', 'cl-subject');
    makeEditable(
      subjEl,
      () => cl.subject,
      (v) => {
        cl.subject = v;
      }
    );
    sheet.appendChild(subjEl);

    // Greeting
    const greetEl = el('p', 'cl-greeting');
    makeEditable(
      greetEl,
      () => cl.greeting,
      (v) => {
        cl.greeting = v;
      }
    );
    sheet.appendChild(greetEl);

    // Body paragraphs
    const bodyWrap = el('div', 'cl-body');
    cl.paragraphs.forEach((para, idx) => {
      const row = el('div', 'bullet-row');
      const p = el('p', 'cl-paragraph');
      makeRichEditable(
        p,
        () => para,
        (v) => {
          cl.paragraphs[idx] = v;
        }
      );
      row.appendChild(p);
      if (editMode && cl.paragraphs.length > 1) {
        const rm = el('button', 'ctrl-btn ctrl-btn-danger no-print', '×');
        rm.type = 'button';
        rm.addEventListener('click', () => {
          cl.paragraphs.splice(idx, 1);
          persistState();
          renderAll();
        });
        row.appendChild(rm);
      }
      bodyWrap.appendChild(row);
    });
    sheet.appendChild(bodyWrap);

    if (editMode) {
      const addP = el('button', 'add-btn no-print', cv.ui.clAddParagraph);
      addP.type = 'button';
      addP.style.marginTop = '0.75rem';
      addP.addEventListener('click', () => {
        cl.paragraphs.push('ახალი აბზაცი…');
        persistState();
        renderAll();
      });
      sheet.appendChild(addP);
    }

    // Sign-off
    const signWrap = el('footer', 'cl-footer');
    const closingEl = el('p', 'cl-closing');
    makeEditable(
      closingEl,
      () => cl.closing,
      (v) => {
        cl.closing = v;
      }
    );
    const sigDataUrl = loadSignatureData();
    if (sigDataUrl) {
      const sigImg = document.createElement('img');
      sigImg.src = sigDataUrl;
      sigImg.alt = cl.signature;
      sigImg.className = 'signature-img';
      signWrap.appendChild(closingEl);
      signWrap.appendChild(sigImg);
    } else {
      signWrap.appendChild(closingEl);
    }
    const sigEl = el('p', 'cl-signature');
    makeEditable(
      sigEl,
      () => cl.signature,
      (v) => {
        cl.signature = v;
      }
    );
    signWrap.appendChild(sigEl);

    if (state.showQr) {
      const qrWrap = el('div', 'qr-box qr-box-inline');
      const qrTargetUrl =
        state.qrTarget === 'linkedin' ? meta.linkedinUrl : meta.siteUrl;
      void generateQrSvg(qrTargetUrl).then((svg) => {
        if (svg) qrWrap.innerHTML = svg;
      });
      signWrap.appendChild(qrWrap);
    }
    sheet.appendChild(signWrap);

    rootEl.replaceChildren(sheet);
  };

  // ===========================================================================
  // CV SHEET RENDERER (Visual 2-Column & ATS 1-Column)
  // ===========================================================================
  const renderCV = (): void => {
    const lang = getLang();
    const cv = state.cvData[lang];
    const meta = state.profileMeta;
    const isAts = state.layoutMode === 'ats';
    const photoSrc = resolvePhotoSrc();

    const grid = el('div', 'cv-grid');
    grid.setAttribute('data-active-lang', lang);

    // Build reusable section builders so Visual (2-col) and ATS (1-col top-down) share exact logic
    const buildIdentityAndContactSidebar = (): HTMLElement => {
      const sidebar = el('aside', 'sidebar');

      // 1. Identity Card (Visual mode only)
      if (!isAts) {
        const identityCard = el('section', 'card identity-card');
        const avatarRow = el('div', 'avatar-row');
        if (photoSrc) {
          const avatar = document.createElement('img');
          avatar.className = 'avatar';
          avatar.src = photoSrc;
          avatar.alt = cv.name;
          avatar.width = 68;
          avatar.height = 68;
          avatarRow.appendChild(avatar);
        } else {
          const mono = el('div', 'avatar-monogram', 'BG');
          avatarRow.appendChild(mono);
        }

        const idText = el('div');
        const idName = el('div');
        idName.style.fontWeight = '600';
        idName.style.fontSize = '1.02rem';
        makeEditable(
          idName,
          () => cv.name,
          (v) => {
            cv.name = v;
          }
        );
        const idLoc = el('div');
        idLoc.style.fontSize = '0.82rem';
        idLoc.style.color = 'var(--muted)';
        makeEditable(
          idLoc,
          () => cv.location,
          (v) => {
            cv.location = v;
          }
        );
        idText.appendChild(idName);
        idText.appendChild(idLoc);
        avatarRow.appendChild(idText);
        identityCard.appendChild(avatarRow);

        const statusPill = el('div', 'status-pill');
        statusPill.appendChild(el('span', 'status-dot'));
        const statusText = el('span');
        makeEditable(
          statusText,
          () => cv.availability,
          (v) => {
            cv.availability = v;
          }
        );
        statusPill.appendChild(statusText);
        identityCard.appendChild(statusPill);
        sidebar.appendChild(identityCard);
      }

      // 2. Contact Card (in ATS mode, compact contact line is rendered inside Hero card instead!)
      if (!isAts) {
        const contactCard = el('section', 'card');
        contactCard.appendChild(el('h2', 'sidebar-heading', cv.contactTitle));
        const contactList = el('ul', 'contact-list');

        if (!cv.hidePhone || editMode) {
          const phoneLi = el('li', `contact-item ${cv.hidePhone ? 'item-is-hidden' : ''}`);
          const phoneLabelRow = el('div', 'contact-value-row');
          phoneLabelRow.appendChild(el('span', 'contact-label', cv.phoneLabel));
          if (editMode) {
            const phoneToggle = el(
              'button',
              'ctrl-btn no-print',
              cv.hidePhone ? `🚫 ${cv.ui.togglePhoneHide}` : `👁 ${cv.ui.togglePhoneShow}`
            );
            phoneToggle.type = 'button';
            phoneToggle.addEventListener('click', () => {
              cv.hidePhone = !cv.hidePhone;
              persistState();
              renderAll();
            });
            phoneLabelRow.appendChild(phoneToggle);
          }
          phoneLi.appendChild(phoneLabelRow);
          if (editMode) {
            const phoneSpan = el('span', 'contact-link');
            makeEditable(
              phoneSpan,
              () => meta.phone,
              (v) => {
                meta.phone = v;
                meta.phoneHref = `tel:${v.replace(/\s+/g, '')}`;
              }
            );
            phoneLi.appendChild(phoneSpan);
          } else {
            const phoneA = el('a', 'contact-link', meta.phone);
            phoneA.href = meta.phoneHref;
            phoneLi.appendChild(phoneA);
          }
          contactList.appendChild(phoneLi);
        }

        // Email
        if (!cv.hideEmail || editMode) {
          const emailLi = el('li', `contact-item ${cv.hideEmail ? 'item-is-hidden' : ''}`);
          const emailLabelRow = el('div', 'contact-value-row');
          emailLabelRow.appendChild(el('span', 'contact-label', cv.emailLabel));
          if (editMode) {
            const emailToggle = el(
              'button',
              'ctrl-btn no-print',
              cv.hideEmail ? `🚫 ${cv.ui.togglePhoneHide}` : `👁 ${cv.ui.togglePhoneShow}`
            );
            emailToggle.type = 'button';
            emailToggle.setAttribute('data-contact-toggle', 'email');
            emailToggle.addEventListener('click', () => {
              cv.hideEmail = !cv.hideEmail;
              persistState();
              renderAll();
            });
            emailLabelRow.appendChild(emailToggle);
          }
          emailLi.appendChild(emailLabelRow);
          const emailRow = el('div', 'contact-value-row');
          if (editMode) {
            const emailSpan = el('span', 'contact-link');
            makeEditable(
              emailSpan,
              () => meta.email,
              (v) => {
                meta.email = v;
              }
            );
            emailRow.appendChild(emailSpan);
          } else {
            const emailA = el('a', 'contact-link', meta.email);
            emailA.href = `mailto:${meta.email}`;
            emailRow.appendChild(emailA);
            const copyBtn = el('button', 'copy-btn no-print', cv.copyEmailLabel);
            copyBtn.type = 'button';
            copyBtn.addEventListener('click', async () => {
              try {
                await navigator.clipboard.writeText(meta.email);
                copyBtn.textContent = cv.copiedEmailLabel;
                copyBtn.classList.add('copied');
                setTimeout(() => {
                  copyBtn.textContent = cv.copyEmailLabel;
                  copyBtn.classList.remove('copied');
                }, 1800);
              } catch {}
            });
            emailRow.appendChild(copyBtn);
          }
          emailLi.appendChild(emailRow);
          contactList.appendChild(emailLi);
        }

        // LinkedIn, GitHub, Website (each individually hideable)
        const externalLinks: Array<{
          key: 'linkedin' | 'github' | 'website';
          isHidden: boolean;
          toggle: () => void;
          label: string;
          text: string;
          url: string;
        }> = [
          {
            key: 'linkedin',
            isHidden: Boolean(cv.hideLinkedin),
            toggle: () => {
              cv.hideLinkedin = !cv.hideLinkedin;
            },
            label: cv.linkedinLabel,
            text: `${meta.linkedinHandle} ↗`,
            url: meta.linkedinUrl,
          },
          {
            key: 'github',
            isHidden: Boolean(cv.hideGithub),
            toggle: () => {
              cv.hideGithub = !cv.hideGithub;
            },
            label: cv.githubLabel,
            text: `${meta.githubHandle} ↗`,
            url: meta.githubUrl,
          },
          {
            key: 'website',
            isHidden: Boolean(cv.hideWebsite),
            toggle: () => {
              cv.hideWebsite = !cv.hideWebsite;
            },
            label: cv.websiteLabel,
            text: 'bekagelashvili.github.io ↗',
            url: meta.siteUrl,
          },
        ];
        for (const item of externalLinks) {
          if (item.isHidden && !editMode) continue;
          const li = el('li', `contact-item ${item.isHidden ? 'item-is-hidden' : ''}`);
          const labelRow = el('div', 'contact-value-row');
          labelRow.appendChild(el('span', 'contact-label', item.label));
          if (editMode) {
            const togBtn = el(
              'button',
              'ctrl-btn no-print',
              item.isHidden ? `🚫 ${cv.ui.togglePhoneHide}` : `👁 ${cv.ui.togglePhoneShow}`
            );
            togBtn.type = 'button';
            togBtn.setAttribute('data-contact-toggle', item.key);
            togBtn.addEventListener('click', () => {
              item.toggle();
              persistState();
              renderAll();
            });
            labelRow.appendChild(togBtn);
          }
          li.appendChild(labelRow);
          const a = el('a', 'contact-link', item.text);
          a.href = item.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          li.appendChild(a);
          contactList.appendChild(li);
        }
        contactCard.appendChild(contactList);

        if (state.showQr) {
          const qrBox = el('div', 'qr-box');
          const qrSvgHolder = el('div', 'qr-svg-holder');
          const qrTargetUrl =
            state.qrTarget === 'linkedin' ? meta.linkedinUrl : meta.siteUrl;
          void generateQrSvg(qrTargetUrl).then((svg) => {
            if (svg) qrSvgHolder.innerHTML = svg;
          });
          qrBox.appendChild(qrSvgHolder);
          qrBox.appendChild(
            el(
              'span',
              'qr-caption',
              state.qrTarget === 'linkedin' ? 'LinkedIn' : 'bekagelashvili.github.io'
            )
          );
          contactCard.appendChild(qrBox);
        }

        sidebar.appendChild(contactCard);
      }

      // 3. Skills Card
      if (!cv.hiddenSections?.skills || editMode) {
        const skillsCard = el(
          'section',
          `card ${cv.hiddenSections?.skills ? 'section-is-hidden' : ''}`
        );
        skillsCard.appendChild(
          createSidebarHeader(cv.skillsTitle, 'skills', cv, () => {
            cv.skills.push({ id: uid('skill'), ...deepClone(cv.ui.newSkillGroup) });
            persistState();
            renderAll();
          })
        );

        cv.skills.forEach((group, idx) => {
          if (group.hidden && !editMode) return;
          const groupEl = el('div', `skill-group ${group.hidden ? 'item-is-hidden' : ''}`);

          const headRow = el('div', 'entry-header');
          const catTitle = el('h3', 'skill-category');
          makeEditable(
            catTitle,
            () => group.category,
            (v) => {
              group.category = v;
            }
          );
          headRow.appendChild(catTitle);
          if (editMode) {
            headRow.appendChild(
              createControlCluster(cv.ui, {
                isHidden: Boolean(group.hidden),
                canMoveUp: idx > 0,
                canMoveDown: idx < cv.skills.length - 1,
                onToggleHide: () => {
                  group.hidden = !group.hidden;
                  persistState();
                  renderAll();
                },
                onMoveUp: () => {
                  if (moveItem(cv.skills, idx, -1)) {
                    persistState();
                    renderAll();
                  }
                },
                onMoveDown: () => {
                  if (moveItem(cv.skills, idx, 1)) {
                    persistState();
                    renderAll();
                  }
                },
                onDelete: () => {
                  cv.skills.splice(idx, 1);
                  persistState();
                  renderAll();
                },
              })
            );
          }
          groupEl.appendChild(headRow);

          const tagList = el('div', 'tag-list');
          group.items.forEach((skillName, sIdx) => {
            const tag = el('span', editMode ? 'tag tag-removable' : 'tag');
            const txt = el('span');
            makeEditable(
              txt,
              () => skillName,
              (v) => {
                group.items[sIdx] = v;
              }
            );
            tag.appendChild(txt);
            if (editMode) {
              const rm = el('button', 'tag-remove no-print', '×');
              rm.type = 'button';
              rm.title = cv.ui.deleteItem;
              rm.addEventListener('click', () => {
                group.items.splice(sIdx, 1);
                persistState();
                renderAll();
              });
              tag.appendChild(rm);
            }
            tagList.appendChild(tag);
          });

          if (editMode) {
            const addSkillBtn = el('button', 'add-btn no-print', cv.ui.addSkill);
            addSkillBtn.type = 'button';
            addSkillBtn.addEventListener('click', () => {
              const val = window.prompt(cv.ui.addSkillPrompt);
              if (!val || !val.trim()) return;
              group.items.push(val.trim());
              persistState();
              renderAll();
            });
            tagList.appendChild(addSkillBtn);
          }

          groupEl.appendChild(tagList);
          skillsCard.appendChild(groupEl);
        });

        sidebar.appendChild(skillsCard);
      }

      // 4. Languages Card
      if (!cv.hiddenSections?.languages || editMode) {
        const langCard = el(
          'section',
          `card ${cv.hiddenSections?.languages ? 'section-is-hidden' : ''}`
        );
        langCard.appendChild(
          createSidebarHeader(cv.languagesTitle, 'languages', cv, () => {
            cv.languages.push({ id: uid('lang'), ...deepClone(cv.ui.newLanguage) });
            persistState();
            renderAll();
          })
        );
        const langUl = el('ul', 'lang-list');
        cv.languages.forEach((language, idx) => {
          if (language.hidden && !editMode) return;
          const li = el('li', `lang-row ${language.hidden ? 'item-is-hidden' : ''}`);
          const nameSpan = el('span');
          makeEditable(
            nameSpan,
            () => language.name,
            (v) => {
              language.name = v;
            }
          );
          const levelSpan = el('span', 'lang-level');
          makeEditable(
            levelSpan,
            () => language.level,
            (v) => {
              language.level = v;
            }
          );
          li.appendChild(nameSpan);
          li.appendChild(levelSpan);
          if (editMode) {
            li.appendChild(
              createControlCluster(cv.ui, {
                isHidden: Boolean(language.hidden),
                canMoveUp: idx > 0,
                canMoveDown: idx < cv.languages.length - 1,
                onToggleHide: () => {
                  language.hidden = !language.hidden;
                  persistState();
                  renderAll();
                },
                onMoveUp: () => {
                  if (moveItem(cv.languages, idx, -1)) {
                    persistState();
                    renderAll();
                  }
                },
                onMoveDown: () => {
                  if (moveItem(cv.languages, idx, 1)) {
                    persistState();
                    renderAll();
                  }
                },
                onDelete: () => {
                  cv.languages.splice(idx, 1);
                  persistState();
                  renderAll();
                },
              })
            );
          }
          langUl.appendChild(li);
        });
        langCard.appendChild(langUl);
        sidebar.appendChild(langCard);
      }

      return sidebar;
    };

    const mainCol = el('div', 'main-col');

    // 1. Hero + Summary Card
    const heroCard = el('section', 'card hero-card');
    if (!isAts) {
      heroCard.appendChild(
        el('p', 'hero-eyebrow', `CURRICULUM VITAE · ${cv.location.toUpperCase()}`)
      );
    }
    const heroName = el('h1', 'hero-name');
    makeEditable(
      heroName,
      () => cv.name,
      (v) => {
        cv.name = v;
      }
    );
    heroCard.appendChild(heroName);

    const heroHeadline = el('p', 'hero-headline');
    makeRichEditable(
      heroHeadline,
      () => cv.headline,
      (v) => {
        cv.headline = v;
      }
    );
    heroCard.appendChild(heroHeadline);

    if (isAts) {
      const parts = [
        cv.location,
        !cv.hidePhone ? meta.phone : '',
        !cv.hideEmail ? meta.email : '',
        !cv.hideLinkedin ? meta.linkedinHandle : '',
        !cv.hideGithub ? meta.githubHandle : '',
        !cv.hideWebsite ? 'bekagelashvili.github.io' : '',
      ].filter(Boolean);
      heroCard.appendChild(el('p', 'ats-contact-line', parts.join('  |  ')));
    }

    const summaryBlock = el('div', 'summary-block');
    summaryBlock.appendChild(el('h2', 'section-label', cv.summaryTitle));
    const summaryText = el('p', 'summary-text');
    makeRichEditable(
      summaryText,
      () => cv.summary,
      (v) => {
        cv.summary = v;
      }
    );
    summaryBlock.appendChild(summaryText);
    heroCard.appendChild(summaryBlock);
    mainCol.appendChild(heroCard);

    // 2. Experience Card (+ Bullet Bank!)
    if (!cv.hiddenSections?.experience || editMode) {
      const expCard = el(
        'section',
        `card ${cv.hiddenSections?.experience ? 'section-is-hidden' : ''}`
      );
      expCard.appendChild(
        createSectionHeader(cv.experienceTitle, 'experience', cv, () => {
          cv.experience.unshift({ id: uid('exp'), ...deepClone(cv.ui.newExperience) });
          persistState();
          renderAll();
        })
      );

      const timeline = el('div', 'timeline');
      cv.experience.forEach((job, idx) => {
        if (job.hidden && !editMode) return;
        const item = el('article', `timeline-item ${job.hidden ? 'item-is-hidden' : ''}`);

        const header = el('div', 'entry-header');
        const roleEl = el('h3', 'entry-role');
        makeEditable(
          roleEl,
          () => job.role,
          (v) => {
            job.role = v;
          }
        );
        const periodEl = el('span', 'entry-period');
        makeEditable(
          periodEl,
          () => job.period,
          (v) => {
            job.period = v;
          }
        );
        header.appendChild(roleEl);
        header.appendChild(periodEl);
        if (editMode) {
          header.appendChild(
            createControlCluster(cv.ui, {
              isHidden: Boolean(job.hidden),
              canMoveUp: idx > 0,
              canMoveDown: idx < cv.experience.length - 1,
              onToggleHide: () => {
                job.hidden = !job.hidden;
                persistState();
                renderAll();
              },
              onMoveUp: () => {
                if (moveItem(cv.experience, idx, -1)) {
                  persistState();
                  renderAll();
                }
              },
              onMoveDown: () => {
                if (moveItem(cv.experience, idx, 1)) {
                  persistState();
                  renderAll();
                }
              },
              onDelete: () => {
                cv.experience.splice(idx, 1);
                persistState();
                renderAll();
              },
            })
          );
        }
        item.appendChild(header);

        const orgP = el('p', 'entry-org');
        const orgSpan = el('span');
        makeEditable(
          orgSpan,
          () => job.organization,
          (v) => {
            job.organization = v;
          }
        );
        orgP.appendChild(orgSpan);
        orgP.appendChild(document.createTextNode(' · '));
        const locSpan = el('span', 'entry-location');
        makeEditable(
          locSpan,
          () => job.location,
          (v) => {
            job.location = v;
          }
        );
        orgP.appendChild(locSpan);
        item.appendChild(orgP);

        const bulletsUl = el('ul', 'entry-bullets');
        job.highlights.forEach((bullet, bIdx) => {
          const li = el('li');
          if (editMode) {
            const row = el('div', 'bullet-row');
            const bSpan = el('span', 'bullet-text');
            makeRichEditable(
              bSpan,
              () => bullet,
              (v) => {
                job.highlights[bIdx] = v;
              }
            );
            const rm = el('button', 'ctrl-btn ctrl-btn-danger no-print', '×');
            rm.type = 'button';
            rm.title = cv.ui.deleteItem;
            rm.addEventListener('click', () => {
              job.highlights.splice(bIdx, 1);
              persistState();
              renderAll();
            });
            row.appendChild(bSpan);
            row.appendChild(rm);
            li.appendChild(row);
          } else {
            li.innerHTML = sanitizeRichHtml(bullet);
          }
          bulletsUl.appendChild(li);
        });
        item.appendChild(bulletsUl);

        if (editMode) {
          const actionRow = el('div', 'editor-group no-print');
          actionRow.style.marginTop = '0.5rem';

          const addB = el('button', 'add-btn', cv.ui.addBullet);
          addB.type = 'button';
          addB.addEventListener('click', () => {
            job.highlights.push(cv.ui.newExperience.highlights[0] || '');
            persistState();
            renderAll();
          });
          actionRow.appendChild(addB);

          if (job.bulletBank && job.bulletBank.length > 0) {
            const isOpen = openBulletBanks.has(job.id);
            const bankBtn = el(
              'button',
              `ctrl-btn ${isOpen ? 'ctrl-btn-warn' : ''}`,
              `${cv.ui.bulletBankToggle} (${job.bulletBank.length})`
            );
            bankBtn.type = 'button';
            bankBtn.setAttribute('data-bullet-bank-btn', job.id);
            bankBtn.addEventListener('click', () => {
              if (openBulletBanks.has(job.id)) openBulletBanks.delete(job.id);
              else openBulletBanks.add(job.id);
              renderAll();
            });
            actionRow.appendChild(bankBtn);
          }
          item.appendChild(actionRow);

          if (job.bulletBank && openBulletBanks.has(job.id)) {
            const bankTray = el('div', 'bullet-bank-tray no-print');
            for (const bb of job.bulletBank) {
              const included = job.highlights.includes(bb.text);
              const chip = el(
                'button',
                `bullet-bank-chip ${included ? 'included' : ''}`,
                `${included ? '✓' : '+'} ${bb.tag}: ${bb.text}`
              );
              chip.type = 'button';
              chip.addEventListener('click', () => {
                const existingIdx = job.highlights.indexOf(bb.text);
                if (existingIdx >= 0) {
                  job.highlights.splice(existingIdx, 1);
                } else {
                  job.highlights.push(bb.text);
                }
                persistState();
                renderAll();
              });
              bankTray.appendChild(chip);
            }
            item.appendChild(bankTray);
          }
        }

        timeline.appendChild(item);
      });

      expCard.appendChild(timeline);
      mainCol.appendChild(expCard);
    }

    // 3. Education Card (Placed high for ATS readability too!)
    const buildEducationCard = (): HTMLElement | null => {
      if (cv.hiddenSections?.education && !editMode) return null;
      const eduCard = el(
        'section',
        `card ${cv.hiddenSections?.education ? 'section-is-hidden' : ''}`
      );
      eduCard.appendChild(
        createSectionHeader(cv.educationTitle, 'education', cv, () => {
          cv.education.unshift({ id: uid('edu'), ...deepClone(cv.ui.newEducation) });
          persistState();
          renderAll();
        })
      );

      const eduList = el('div', 'edu-list');
      cv.education.forEach((edu, idx) => {
        if (edu.hidden && !editMode) return;
        const item = el('article', `edu-item ${edu.hidden ? 'item-is-hidden' : ''}`);
        const header = el('div', 'entry-header');
        const degEl = el('h3', 'entry-role');
        makeEditable(
          degEl,
          () => edu.degree,
          (v) => {
            edu.degree = v;
          }
        );
        const perEl = el('span', 'entry-period');
        makeEditable(
          perEl,
          () => edu.period,
          (v) => {
            edu.period = v;
          }
        );
        header.appendChild(degEl);
        header.appendChild(perEl);
        if (editMode) {
          header.appendChild(
            createControlCluster(cv.ui, {
              isHidden: Boolean(edu.hidden),
              canMoveUp: idx > 0,
              canMoveDown: idx < cv.education.length - 1,
              onToggleHide: () => {
                edu.hidden = !edu.hidden;
                persistState();
                renderAll();
              },
              onMoveUp: () => {
                if (moveItem(cv.education, idx, -1)) {
                  persistState();
                  renderAll();
                }
              },
              onMoveDown: () => {
                if (moveItem(cv.education, idx, 1)) {
                  persistState();
                  renderAll();
                }
              },
              onDelete: () => {
                cv.education.splice(idx, 1);
                persistState();
                renderAll();
              },
            })
          );
        }
        item.appendChild(header);

        const instEl = el('p', 'entry-org');
        instEl.style.marginBottom = '0';
        makeEditable(
          instEl,
          () => edu.institution,
          (v) => {
            edu.institution = v;
          }
        );
        item.appendChild(instEl);
        eduList.appendChild(item);
      });

      eduCard.appendChild(eduList);
      return eduCard;
    };

    if (isAts) {
      const eduNode = buildEducationCard();
      if (eduNode) mainCol.appendChild(eduNode);
    }

    // 4. Certificates Card (+ Proof Links)
    if (!cv.hiddenSections?.certificates || editMode) {
      const certCard = el(
        'section',
        `card ${cv.hiddenSections?.certificates ? 'section-is-hidden' : ''}`
      );
      certCard.appendChild(
        createSectionHeader(cv.certificatesTitle, 'certificates', cv, () => {
          cv.certificates.unshift({ id: uid('cert'), ...deepClone(cv.ui.newCertificate) });
          persistState();
          renderAll();
        })
      );

      const visibleCerts = cv.certificates.filter((c) => !c.hidden);
      const filterBar = el('div', 'cert-filters no-print');
      filterBar.style.marginBottom = '1rem';
      const filterOptions: Array<{ key: 'all' | CertificateCategory; label: string }> = [
        { key: 'all', label: `${cv.certificateFilters.all} (${visibleCerts.length})` },
        { key: 'tourism', label: cv.certificateFilters.tourism },
        { key: 'digital', label: cv.certificateFilters.digital },
        { key: 'business', label: cv.certificateFilters.business },
      ];
      for (const opt of filterOptions) {
        const btn = el(
          'button',
          `cert-filter-btn ${activeCertFilter === opt.key ? 'active' : ''}`,
          opt.label
        );
        btn.type = 'button';
        btn.addEventListener('click', () => {
          activeCertFilter = opt.key;
          renderAll();
        });
        filterBar.appendChild(btn);
      }
      certCard.appendChild(filterBar);

      const certGrid = el('div', 'cert-grid');
      cv.certificates.forEach((cert, idx) => {
        if (cert.hidden && !editMode) return;
        const hiddenByFilter =
          activeCertFilter !== 'all' && cert.category !== activeCertFilter;
        const item = el('article', `cert-item ${cert.hidden ? 'item-is-hidden' : ''}`);
        if (hiddenByFilter) item.hidden = true;

        const topWrap = el('div');
        const topRow = el('div', 'cert-top');
        const titleEl = el('h3', 'cert-title');
        makeEditable(
          titleEl,
          () => cert.title,
          (v) => {
            cert.title = v;
          }
        );
        const dateEl = el('span', 'cert-date');
        makeEditable(
          dateEl,
          () => cert.date,
          (v) => {
            cert.date = v;
          }
        );
        topRow.appendChild(titleEl);
        topRow.appendChild(dateEl);
        topWrap.appendChild(topRow);

        const issuerEl = el('p', 'cert-issuer');
        issuerEl.style.marginTop = '0.3rem';
        makeEditable(
          issuerEl,
          () => cert.issuer,
          (v) => {
            cert.issuer = v;
          }
        );
        topWrap.appendChild(issuerEl);
        item.appendChild(topWrap);

        if (cert.detail || editMode) {
          const detailEl = el('p', 'cert-detail');
          makeEditable(
            detailEl,
            () => cert.detail || '',
            (v) => {
              cert.detail = v || undefined;
            }
          );
          item.appendChild(detailEl);
        }

        if (cert.proofUrl && !editMode) {
          const vLink = el('a', 'verify-link', cv.ui.verifyLabel);
          vLink.href = cert.proofUrl;
          vLink.target = '_blank';
          vLink.rel = 'noopener noreferrer';
          item.appendChild(vLink);
        }

        if (editMode) {
          item.appendChild(
            createControlCluster(cv.ui, {
              isHidden: Boolean(cert.hidden),
              canMoveUp: idx > 0,
              canMoveDown: idx < cv.certificates.length - 1,
              extraButton: {
                label: cert.proofUrl ? `✓ ${cv.ui.proofLinkLabel}` : cv.ui.proofLinkLabel,
                onClick: () => {
                  const nextUrl = window.prompt(cv.ui.proofLinkPrompt, cert.proofUrl || '');
                  if (nextUrl === null) return;
                  cert.proofUrl = nextUrl.trim() || undefined;
                  persistState();
                  renderAll();
                },
              },
              onToggleHide: () => {
                cert.hidden = !cert.hidden;
                persistState();
                renderAll();
              },
              onMoveUp: () => {
                if (moveItem(cv.certificates, idx, -1)) {
                  persistState();
                  renderAll();
                }
              },
              onMoveDown: () => {
                if (moveItem(cv.certificates, idx, 1)) {
                  persistState();
                  renderAll();
                }
              },
              onDelete: () => {
                cv.certificates.splice(idx, 1);
                persistState();
                renderAll();
              },
            })
          );
        }

        certGrid.appendChild(item);
      });

      certCard.appendChild(certGrid);
      mainCol.appendChild(certCard);
    }

    if (!isAts) {
      const eduNode = buildEducationCard();
      if (eduNode) mainCol.appendChild(eduNode);
    }

    // 5. Verified Endorsements & Official Credentials Appendix (Off by default, 1-click ON!)
    if (!cv.hiddenSections?.endorsements || editMode) {
      const endCard = el(
        'section',
        `card ${cv.hiddenSections?.endorsements ? 'section-is-hidden' : ''}`
      );
      endCard.setAttribute('data-endorsements-section', '1');
      endCard.appendChild(
        createSectionHeader(cv.endorsementsTitle, 'endorsements', cv, () => {
          cv.endorsements.unshift({ id: uid('end'), ...deepClone(cv.ui.newEndorsement) });
          persistState();
          renderAll();
        })
      );

      const endList = el('div', 'edu-list');
      cv.endorsements.forEach((endItem, idx) => {
        if (endItem.hidden && !editMode) return;
        const item = el('article', `edu-item ${endItem.hidden ? 'item-is-hidden' : ''}`);
        const header = el('div', 'entry-header');
        const titleEl = el('h3', 'entry-role');
        makeEditable(
          titleEl,
          () => endItem.title,
          (v) => {
            endItem.title = v;
          }
        );
        const dateEl = el('span', 'entry-period');
        makeEditable(
          dateEl,
          () => endItem.date,
          (v) => {
            endItem.date = v;
          }
        );
        header.appendChild(titleEl);
        header.appendChild(dateEl);
        if (editMode) {
          header.appendChild(
            createControlCluster(cv.ui, {
              isHidden: Boolean(endItem.hidden),
              canMoveUp: idx > 0,
              canMoveDown: idx < cv.endorsements.length - 1,
              extraButton: {
                label: endItem.proofUrl ? `✓ ${cv.ui.proofLinkLabel}` : cv.ui.proofLinkLabel,
                onClick: () => {
                  const nextUrl = window.prompt(cv.ui.proofLinkPrompt, endItem.proofUrl || '');
                  if (nextUrl === null) return;
                  endItem.proofUrl = nextUrl.trim() || undefined;
                  persistState();
                  renderAll();
                },
              },
              onToggleHide: () => {
                endItem.hidden = !endItem.hidden;
                persistState();
                renderAll();
              },
              onMoveUp: () => {
                if (moveItem(cv.endorsements, idx, -1)) {
                  persistState();
                  renderAll();
                }
              },
              onMoveDown: () => {
                if (moveItem(cv.endorsements, idx, 1)) {
                  persistState();
                  renderAll();
                }
              },
              onDelete: () => {
                cv.endorsements.splice(idx, 1);
                persistState();
                renderAll();
              },
            })
          );
        }
        item.appendChild(header);

        const issuerEl = el('p', 'entry-org');
        issuerEl.style.marginBottom = '0.25rem';
        makeEditable(
          issuerEl,
          () => endItem.issuer,
          (v) => {
            endItem.issuer = v;
          }
        );
        item.appendChild(issuerEl);

        const detEl = el('p', 'cert-detail');
        makeEditable(
          detEl,
          () => endItem.detail,
          (v) => {
            endItem.detail = v;
          }
        );
        item.appendChild(detEl);

        if (endItem.proofUrl && !editMode) {
          const vLink = el('a', 'verify-link', cv.ui.verifyLabel);
          vLink.href = endItem.proofUrl;
          vLink.target = '_blank';
          vLink.rel = 'noopener noreferrer';
          item.appendChild(vLink);
        }

        endList.appendChild(item);
      });

      endCard.appendChild(endList);
      mainCol.appendChild(endCard);
    }

    // 6. Leadership Card
    if (!cv.hiddenSections?.leadership || editMode) {
      const leadCard = el(
        'section',
        `card ${cv.hiddenSections?.leadership ? 'section-is-hidden' : ''}`
      );
      leadCard.appendChild(
        createSectionHeader(cv.leadershipTitle, 'leadership', cv, () => {
          cv.leadership.unshift({ id: uid('lead'), ...deepClone(cv.ui.newLeadership) });
          persistState();
          renderAll();
        })
      );

      const leadList = el('div', 'leadership-list');
      cv.leadership.forEach((lead, idx) => {
        if (lead.hidden && !editMode) return;
        const item = el('article', `leadership-item ${lead.hidden ? 'item-is-hidden' : ''}`);
        const header = el('div', 'entry-header');
        const roleEl = el('h3', 'entry-role');
        makeEditable(
          roleEl,
          () => lead.role,
          (v) => {
            lead.role = v;
          }
        );
        const perEl = el('span', 'entry-period');
        makeEditable(
          perEl,
          () => lead.period,
          (v) => {
            lead.period = v;
          }
        );
        header.appendChild(roleEl);
        header.appendChild(perEl);
        if (editMode) {
          header.appendChild(
            createControlCluster(cv.ui, {
              isHidden: Boolean(lead.hidden),
              canMoveUp: idx > 0,
              canMoveDown: idx < cv.leadership.length - 1,
              onToggleHide: () => {
                lead.hidden = !lead.hidden;
                persistState();
                renderAll();
              },
              onMoveUp: () => {
                if (moveItem(cv.leadership, idx, -1)) {
                  persistState();
                  renderAll();
                }
              },
              onMoveDown: () => {
                if (moveItem(cv.leadership, idx, 1)) {
                  persistState();
                  renderAll();
                }
              },
              onDelete: () => {
                cv.leadership.splice(idx, 1);
                persistState();
                renderAll();
              },
            })
          );
        }
        item.appendChild(header);

        const orgEl = el('p', 'entry-org');
        orgEl.style.marginBottom = '0';
        makeEditable(
          orgEl,
          () => lead.organization,
          (v) => {
            lead.organization = v;
          }
        );
        item.appendChild(orgEl);
        leadList.appendChild(item);
      });

      leadCard.appendChild(leadList);
      mainCol.appendChild(leadCard);
    }

    // 7. Projects Card
    if (!cv.hiddenSections?.projects || editMode) {
      const projCard = el(
        'section',
        `card ${cv.hiddenSections?.projects ? 'section-is-hidden' : ''}`
      );
      projCard.appendChild(
        createSectionHeader(cv.projectsTitle, 'projects', cv, () => {
          cv.projects.unshift({ id: uid('proj'), ...deepClone(cv.ui.newProject) });
          persistState();
          renderAll();
        })
      );

      const projGrid = el('div', 'projects-grid');
      cv.projects.forEach((project, idx) => {
        if (project.hidden && !editMode) return;
        const wrapperTag = editMode ? 'div' : 'a';
        const card = el(wrapperTag, `project-card ${project.hidden ? 'item-is-hidden' : ''}`);
        if (!editMode && card instanceof HTMLAnchorElement) {
          card.href = project.url;
          card.target = '_blank';
          card.rel = 'noopener noreferrer';
        }

        const innerTop = el('div');
        const pTop = el('div', 'project-top');
        const pName = el('h3', 'project-name');
        makeEditable(
          pName,
          () => project.name,
          (v) => {
            project.name = v;
          }
        );
        const pTag = el('span', 'project-tag');
        makeEditable(
          pTag,
          () => project.tag,
          (v) => {
            project.tag = v;
          }
        );
        pTop.appendChild(pName);
        pTop.appendChild(pTag);
        innerTop.appendChild(pTop);

        const pDesc = el('p', 'project-desc');
        pDesc.style.marginTop = '0.45rem';
        makeEditable(
          pDesc,
          () => project.description,
          (v) => {
            project.description = v;
          }
        );
        innerTop.appendChild(pDesc);
        card.appendChild(innerTop);

        if (editMode) {
          card.appendChild(
            createControlCluster(cv.ui, {
              isHidden: Boolean(project.hidden),
              canMoveUp: idx > 0,
              canMoveDown: idx < cv.projects.length - 1,
              onToggleHide: () => {
                project.hidden = !project.hidden;
                persistState();
                renderAll();
              },
              onMoveUp: () => {
                if (moveItem(cv.projects, idx, -1)) {
                  persistState();
                  renderAll();
                }
              },
              onMoveDown: () => {
                if (moveItem(cv.projects, idx, 1)) {
                  persistState();
                  renderAll();
                }
              },
              onDelete: () => {
                cv.projects.splice(idx, 1);
                persistState();
                renderAll();
              },
            })
          );
        } else {
          const linkFoot = el('span', undefined, 'github.com ↗');
          linkFoot.style.fontFamily = 'var(--font-mono)';
          linkFoot.style.fontSize = '0.74rem';
          linkFoot.style.color = 'var(--accent)';
          card.appendChild(linkFoot);
        }

        projGrid.appendChild(card);
      });

      projCard.appendChild(projGrid);
      mainCol.appendChild(projCard);
    }

    const sidebarNode = buildIdentityAndContactSidebar();
    if (isAts) {
      // ATS single-column reading order: Main Column (Header, Summary, Experience, Education, Certs...) THEN Skills & Languages!
      grid.appendChild(mainCol);
      grid.appendChild(sidebarNode);
    } else {
      grid.appendChild(sidebarNode);
      grid.appendChild(mainCol);
    }

    rootEl.replaceChildren(grid);
  };

  const renderStudioNav = (): void => {
    if (!studioNavEl) return;
    if (!studioUnlocked) {
      studioNavEl.hidden = true;
      studioNavEl.replaceChildren();
      return;
    }
    studioNavEl.hidden = false;
    const lang = getLang();
    const labels = workspacesMaster[lang].navLabels;
    const navInner = el('div', 'studio-nav-inner');
    const modes: DocMode[] = [
      'cv',
      'cover-letter',
      'youth',
      'grants',
      'tenders',
      'ai',
      'integrations',
    ];
    for (const m of modes) {
      const tab = el(
        'button',
        `studio-tab ${state.docMode === m ? 'active' : ''}`,
        labels[m]
      );
      tab.type = 'button';
      tab.setAttribute('data-nav-tab', m);
      tab.addEventListener('click', () => {
        state.docMode = m;
        persistState();
        renderAll();
      });
      navInner.appendChild(tab);
    }
    studioNavEl.replaceChildren(navInner);
  };

  const renderCanvasWorkspace = (
    kind: 'youth' | 'grants' | 'tenders',
    targetContainer: HTMLElement = rootEl
  ): void => {
    const lang = getLang();
    const ctrl = workspacesMaster[lang].canvasControls;
    const docData = state.workspaces[lang][kind];
    const ui = state.cvData[lang].ui;

    const sheet = el('article', 'card canvas-sheet');
    sheet.setAttribute('data-canvas-kind', kind);

    // Action bar (visible whenever Studio is unlocked so user can switch Blank/Template, Add Block, Export .doc/Drive easily)
    const bar = el('div', 'canvas-toolbar no-print');

    if (kind === 'grants' || kind === 'tenders') {
      const blankBtn = el('button', 'editor-btn', ctrl.loadBlank);
      blankBtn.type = 'button';
      blankBtn.setAttribute('data-canvas-blank', kind);
      blankBtn.addEventListener('click', () => {
        if (!window.confirm(ctrl.blankConfirm)) return;
        state.workspaces[lang][kind] = deepClone(
          kind === 'grants'
            ? workspacesMaster[lang].grantsBlank
            : workspacesMaster[lang].tendersBlank
        );
        editMode = true;
        persistState();
        renderAll();
      });
      bar.appendChild(blankBtn);

      const tplBtn = el('button', 'editor-btn', ctrl.loadTemplate);
      tplBtn.type = 'button';
      tplBtn.setAttribute('data-canvas-template', kind);
      tplBtn.addEventListener('click', () => {
        if (!window.confirm(ctrl.templateConfirm)) return;
        state.workspaces[lang][kind] = deepClone(
          kind === 'grants'
            ? workspacesMaster[lang].grantsTemplate
            : workspacesMaster[lang].tendersTemplate
        );
        persistState();
        renderAll();
      });
      bar.appendChild(tplBtn);
    }

    const addSecBtn = el('button', 'add-btn', ctrl.addSection);
    addSecBtn.type = 'button';
    addSecBtn.setAttribute('data-canvas-add-sec', '1');
    addSecBtn.addEventListener('click', () => {
      editMode = true;
      docData.sections.push({
        id: uid('csec'),
        heading: lang === 'ka' ? 'ახალი სექცია' : 'New Section',
        body: lang === 'ka' ? 'შეიყვანეთ ტექსტი…' : 'Enter content…',
      });
      persistState();
      renderAll();
    });
    bar.appendChild(addSecBtn);

    const tblToggleBtn = el(
      'button',
      'editor-btn',
      docData.showTable ? ctrl.toggleTableShow : ctrl.toggleTableHide
    );
    tblToggleBtn.type = 'button';
    tblToggleBtn.addEventListener('click', () => {
      docData.showTable = !docData.showTable;
      persistState();
      renderAll();
    });
    bar.appendChild(tblToggleBtn);

    const docBtn = el('button', 'editor-btn', ctrl.exportDocBtn);
    docBtn.type = 'button';
    docBtn.addEventListener('click', () => {
      exportElementAsWordDoc(rootEl, `Beka_Gelashvili_${kind}`);
    });
    bar.appendChild(docBtn);

    const savedWebhook = (() => {
      try {
        return localStorage.getItem(STORAGE_WEBHOOK_KEY) || '';
      } catch {
        return '';
      }
    })();
    if (savedWebhook) {
      const pushBtn = el('button', 'editor-btn editor-btn-accent', ctrl.sendGDocsBtn);
      pushBtn.type = 'button';
      pushBtn.addEventListener('click', async () => {
        const ok = await pushToGoogleDocsWebhook(savedWebhook, docData.title, rootEl);
        if (ok) pushBtn.textContent = workspacesMaster[lang].integrationsUI.webhookSentMsg;
      });
      bar.appendChild(pushBtn);
    }

    sheet.appendChild(bar);

    // Header
    const header = el('header', 'canvas-header');
    const badgeEl = el('p', 'hero-eyebrow');
    makeEditable(
      badgeEl,
      () => docData.badge,
      (v) => {
        docData.badge = v;
      }
    );
    header.appendChild(badgeEl);

    const titleH1 = el('h1', 'hero-name');
    makeEditable(
      titleH1,
      () => docData.title,
      (v) => {
        docData.title = v;
      }
    );
    header.appendChild(titleH1);

    const subP = el('p', 'hero-headline');
    makeRichEditable(
      subP,
      () => docData.subtitle,
      (v) => {
        docData.subtitle = v;
      }
    );
    header.appendChild(subP);

    const metaRow = el('div', 'canvas-meta-row');
    const mLeft = el('span');
    makeEditable(
      mLeft,
      () => docData.metaLeft,
      (v) => {
        docData.metaLeft = v;
      }
    );
    const mRight = el('span');
    makeEditable(
      mRight,
      () => docData.metaRight,
      (v) => {
        docData.metaRight = v;
      }
    );
    metaRow.appendChild(mLeft);
    metaRow.appendChild(mRight);
    header.appendChild(metaRow);
    sheet.appendChild(header);

    // Sections
    const secWrap = el('div', 'canvas-sections');
    docData.sections.forEach((sec, idx) => {
      const block = el('section', 'canvas-block');
      const headRow = el('div', 'entry-header');
      const h2 = el('h2', 'canvas-heading');
      makeEditable(
        h2,
        () => sec.heading,
        (v) => {
          sec.heading = v;
        }
      );
      headRow.appendChild(h2);

      if (editMode) {
        const ctrls = el('div', 'edit-controls no-print');
        const upB = el('button', 'ctrl-btn', '↑');
        upB.type = 'button';
        upB.disabled = idx === 0;
        upB.addEventListener('click', () => {
          if (moveItem(docData.sections, idx, -1)) {
            persistState();
            renderAll();
          }
        });
        const dnB = el('button', 'ctrl-btn', '↓');
        dnB.type = 'button';
        dnB.disabled = idx === docData.sections.length - 1;
        dnB.addEventListener('click', () => {
          if (moveItem(docData.sections, idx, 1)) {
            persistState();
            renderAll();
          }
        });
        const delB = el('button', 'ctrl-btn ctrl-btn-danger', '×');
        delB.type = 'button';
        delB.title = ui.deleteItem;
        delB.addEventListener('click', () => {
          docData.sections.splice(idx, 1);
          persistState();
          renderAll();
        });
        ctrls.appendChild(upB);
        ctrls.appendChild(dnB);
        ctrls.appendChild(delB);
        headRow.appendChild(ctrls);
      }
      block.appendChild(headRow);

      const bodyP = el('div', 'canvas-body');
      makeRichEditable(
        bodyP,
        () => sec.body,
        (v) => {
          sec.body = v;
        }
      );
      block.appendChild(bodyP);
      secWrap.appendChild(block);
    });
    sheet.appendChild(secWrap);

    // Optional Table (Budget / Pricing / Roles)
    if (docData.showTable) {
      const tblWrap = el('section', 'canvas-table-wrap');
      const tHeadRow = el('div', 'entry-header');
      const tTitle = el('h2', 'canvas-heading');
      makeEditable(
        tTitle,
        () => docData.tableTitle,
        (v) => {
          docData.tableTitle = v;
        }
      );
      tHeadRow.appendChild(tTitle);

      if (editMode) {
        const addRowBtn = el('button', 'add-btn no-print', ctrl.addRow);
        addRowBtn.type = 'button';
        addRowBtn.addEventListener('click', () => {
          docData.tableRows.push({
            id: uid('trow'),
            item: lang === 'ka' ? 'ახალი პუნქტი' : 'New Item',
            details: '—',
            amount: '0.00',
          });
          persistState();
          renderAll();
        });
        tHeadRow.appendChild(addRowBtn);
      }
      tblWrap.appendChild(tHeadRow);

      const table = el('table', 'canvas-table');
      const thead = el('thead');
      const trH = el('tr');
      docData.tableHeaders.forEach((hText, hIdx) => {
        const th = el('th');
        makeEditable(
          th,
          () => hText,
          (v) => {
            docData.tableHeaders[hIdx] = v;
          }
        );
        trH.appendChild(th);
      });
      if (editMode) {
        trH.appendChild(el('th', 'no-print', ''));
      }
      thead.appendChild(trH);
      table.appendChild(thead);

      const tbody = el('tbody');
      docData.tableRows.forEach((rItem, rIdx) => {
        const tr = el('tr');
        const td1 = el('td');
        makeEditable(
          td1,
          () => rItem.item,
          (v) => {
            rItem.item = v;
          }
        );
        const td2 = el('td');
        makeEditable(
          td2,
          () => rItem.details,
          (v) => {
            rItem.details = v;
          }
        );
        const td3 = el('td');
        makeEditable(
          td3,
          () => rItem.amount,
          (v) => {
            rItem.amount = v;
          }
        );
        tr.appendChild(td1);
        tr.appendChild(td2);
        tr.appendChild(td3);

        if (editMode) {
          const tdAct = el('td', 'no-print');
          const rmB = el('button', 'ctrl-btn ctrl-btn-danger', '×');
          rmB.type = 'button';
          rmB.addEventListener('click', () => {
            docData.tableRows.splice(rIdx, 1);
            persistState();
            renderAll();
          });
          tdAct.appendChild(rmB);
          tr.appendChild(tdAct);
        }
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);

      if (docData.autoSumTable) {
        const currSymbol =
          docData.currency === 'EUR' ? '€' : docData.currency === 'USD' ? '$' : '₾';
        const subtotal = docData.tableRows.reduce((acc, r) => {
          const parsed = parseFloat(String(r.amount || '').replace(/[^0-9.-]/g, ''));
          return acc + (Number.isFinite(parsed) ? parsed : 0);
        }, 0);
        const vatAmount = docData.includeVat ? subtotal * 0.18 : 0;
        const grandTotal = subtotal + vatAmount;
        const fmtMoney = (n: number): string =>
          `${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currSymbol}`;

        const tfoot = el('tfoot');
        if (docData.includeVat) {
          const trSub = el('tr', 'table-totals-row');
          trSub.appendChild(el('td', '', lang === 'ka' ? 'ჯამი (დღგ-ს გარეშე)' : 'Subtotal (excl. VAT)'));
          trSub.appendChild(el('td', '', ''));
          trSub.appendChild(el('td', '', fmtMoney(subtotal)));
          if (editMode) trSub.appendChild(el('td', 'no-print', ''));
          tfoot.appendChild(trSub);

          const trVat = el('tr', 'table-totals-row');
          trVat.appendChild(el('td', '', lang === 'ka' ? 'დღგ (18%)' : 'VAT (18%)'));
          trVat.appendChild(el('td', '', '18%'));
          trVat.appendChild(el('td', '', fmtMoney(vatAmount)));
          if (editMode) trVat.appendChild(el('td', 'no-print', ''));
          tfoot.appendChild(trVat);
        }

        const trTot = el('tr', 'table-totals-row table-grand-total');
        trTot.appendChild(el('td', '', lang === 'ka' ? 'სულ ჯამი' : 'Grand Total'));
        trTot.appendChild(el('td', '', docData.currency || 'GEL'));
        trTot.appendChild(el('td', '', fmtMoney(grandTotal)));
        if (editMode) trTot.appendChild(el('td', 'no-print', ''));
        tfoot.appendChild(trTot);
        table.appendChild(tfoot);

        if (studioUnlocked) {
          const calcBar = el('div', 'table-calc-bar no-print');
          for (const code of ['GEL', 'EUR', 'USD'] as const) {
            const cBtn = el(
              'button',
              `preset-chip ${(docData.currency || 'GEL') === code ? 'active' : ''}`,
              code === 'GEL' ? '₾ GEL' : code === 'EUR' ? '€ EUR' : '$ USD'
            );
            cBtn.type = 'button';
            cBtn.addEventListener('click', () => {
              docData.currency = code;
              persistState();
              renderAll();
            });
            calcBar.appendChild(cBtn);
          }
          const vatBtn = el(
            'button',
            `preset-chip ${docData.includeVat ? 'active' : ''}`,
            lang === 'ka' ? '+ დღგ 18%' : '+ 18% VAT'
          );
          vatBtn.type = 'button';
          vatBtn.addEventListener('click', () => {
            docData.includeVat = !docData.includeVat;
            persistState();
            renderAll();
          });
          calcBar.appendChild(vatBtn);
          tblWrap.appendChild(calcBar);
        }
      }

      tblWrap.appendChild(table);
      sheet.appendChild(tblWrap);
    }

    // Pre-Send Attachments Checklist (non-printing)
    if (docData.checklist && docData.checklist.length > 0) {
      const chkBox = el('section', 'checklist-box no-print');
      chkBox.appendChild(
        el(
          'h3',
          'canvas-heading',
          lang === 'ka' ? '☑️ გაგზავნამდე დანართების ჩეკლისტი' : '☑️ Pre-Send Attachments Checklist'
        )
      );
      const chkList = el('div', 'checklist-items');
      docData.checklist.forEach((item) => {
        const row = el('label', `checklist-item ${item.checked ? 'is-checked' : ''}`);
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = item.checked;
        cb.addEventListener('change', () => {
          item.checked = cb.checked;
          persistState();
          renderAll();
        });
        row.appendChild(cb);
        row.appendChild(el('span', '', item.label));
        chkList.appendChild(row);
      });
      chkBox.appendChild(chkList);
      sheet.appendChild(chkBox);
    }

    const foot = el('footer', 'cl-footer');
    const canvasSig = loadSignatureData();
    if (canvasSig) {
      const sigImg = document.createElement('img');
      sigImg.src = canvasSig;
      sigImg.alt = docData.footerSign;
      sigImg.className = 'signature-img';
      foot.appendChild(sigImg);
    }
    const signP = el('p', 'cl-signature');
    makeEditable(
      signP,
      () => docData.footerSign,
      (v) => {
        docData.footerSign = v;
      }
    );
    foot.appendChild(signP);
    sheet.appendChild(foot);

    targetContainer.replaceChildren(sheet);
  };

  const renderIntegrationsHub = (): void => {
    const lang = getLang();
    const hubUi = workspacesMaster[lang].integrationsUI;
    const ctrl = workspacesMaster[lang].canvasControls;
    const shell = el('div', 'hub-shell');

    // Intro Card
    const intro = el('section', 'card');
    intro.appendChild(el('h1', 'hero-name', hubUi.title));
    intro.appendChild(el('p', 'hero-headline', hubUi.subtitle));
    shell.appendChild(intro);

    // 1. Bookmarklet Card
    const bmCard = el('section', 'card');
    bmCard.appendChild(el('h2', 'canvas-heading', hubUi.bookmarkletTitle));
    bmCard.appendChild(el('p', 'summary-text', hubUi.bookmarkletDesc));
    const bmBox = el('div', 'bookmarklet-box');
    const bmLink = el('a', 'bookmarklet-pill', hubUi.bookmarkletBtnLabel);
    bmLink.href = buildJobImporterBookmarklet(window.location.origin);
    bmLink.addEventListener('click', (e) => {
      e.preventDefault();
    });
    bmBox.appendChild(bmLink);
    bmBox.appendChild(el('span', 'entry-period', hubUi.bookmarkletHowTo));
    bmCard.appendChild(bmBox);
    shell.appendChild(bmCard);

    // 2. Google Docs & Webhook API Card
    const gdCard = el('section', 'card');
    gdCard.appendChild(el('h2', 'canvas-heading', hubUi.gdocsTitle));
    gdCard.appendChild(el('p', 'summary-text', hubUi.gdocsDesc));

    const gdRow = el('div', 'matcher-inputs-row');
    gdRow.style.marginTop = '0.85rem';
    const whInput = document.createElement('input');
    whInput.type = 'url';
    whInput.name = 'gdocs-webhook-url';
    whInput.className = 'studio-input';
    whInput.placeholder = hubUi.webhookPlaceholder;
    try {
      whInput.value = localStorage.getItem(STORAGE_WEBHOOK_KEY) || '';
    } catch {}

    const saveWhBtn = el('button', 'btn', hubUi.webhookSaveBtn);
    saveWhBtn.type = 'button';
    saveWhBtn.addEventListener('click', () => {
      try {
        localStorage.setItem(STORAGE_WEBHOOK_KEY, whInput.value.trim());
        saveWhBtn.textContent = hubUi.webhookSavedMsg;
      } catch {}
    });

    const dlDocBtn = el('button', 'btn btn-primary', ctrl.exportDocBtn);
    dlDocBtn.type = 'button';
    dlDocBtn.addEventListener('click', () => {
      state.docMode = 'cv';
      renderAll();
      exportElementAsWordDoc(rootEl, 'Beka_Gelashvili_CV');
    });

    const syncSaveBtn = el(
      'button',
      'btn',
      lang === 'ka' ? '☁️ Drive Sync ↑ შენახვა' : '☁️ Drive Sync ↑ Save'
    );
    syncSaveBtn.type = 'button';
    syncSaveBtn.setAttribute('data-drive-sync-save', '1');
    syncSaveBtn.addEventListener('click', async () => {
      const url = whInput.value.trim();
      if (!url) return;
      try {
        localStorage.setItem(STORAGE_WEBHOOK_KEY, url);
      } catch {}
      syncSaveBtn.textContent = '⏳…';
      const ok = await syncSaveToDrive(url, {
        state,
        savedVersions,
        applications,
      });
      syncSaveBtn.textContent = ok
        ? lang === 'ka'
          ? '✓ Drive-ში შენახულია'
          : '✓ Synced to Drive'
        : '⚠️ Error';
    });

    const syncLoadBtn = el(
      'button',
      'btn',
      lang === 'ka' ? '☁️ Drive Sync ↓ ჩატვირთვა' : '☁️ Drive Sync ↓ Load'
    );
    syncLoadBtn.type = 'button';
    syncLoadBtn.setAttribute('data-drive-sync-load', '1');
    syncLoadBtn.addEventListener('click', async () => {
      const url = whInput.value.trim();
      if (!url) return;
      syncLoadBtn.textContent = '⏳…';
      const res = await syncLoadFromDrive(url);
      if (res.ok && res.state && typeof res.state === 'object') {
        const bundle = res.state as {
          state?: BuilderState;
          savedVersions?: SavedVersion[];
          applications?: ApplicationLogEntry[];
        };
        if (bundle.state) {
          state = refreshStateSchemas(bundle.state);
          persistState();
        }
        if (Array.isArray(bundle.savedVersions)) {
          savedVersions = bundle.savedVersions;
          persistVersions();
        }
        if (Array.isArray(bundle.applications)) {
          applications = bundle.applications;
          persistApplications();
        }
        syncLoadBtn.textContent =
          lang === 'ka' ? '✓ ჩაიტვირთა' : '✓ Loaded from Drive';
        renderAll();
      } else {
        syncLoadBtn.textContent =
          lang === 'ka' ? '⚠️ ფაილი ვერ მოიძებნა' : '⚠️ Not found';
      }
    });

    const showCodeBtn = el('button', 'btn', hubUi.showScriptBtn);
    showCodeBtn.type = 'button';

    gdRow.appendChild(whInput);
    gdRow.appendChild(saveWhBtn);
    gdRow.appendChild(syncSaveBtn);
    gdRow.appendChild(syncLoadBtn);
    gdRow.appendChild(dlDocBtn);
    gdRow.appendChild(showCodeBtn);
    gdCard.appendChild(gdRow);

    const scriptBox = el('div');
    scriptBox.hidden = true;
    const copyCodeBtn = el('button', 'add-btn', hubUi.copyScriptBtn);
    copyCodeBtn.type = 'button';
    copyCodeBtn.style.marginTop = '0.65rem';
    copyCodeBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(APPS_SCRIPT_WEBHOOK_CODE);
        copyCodeBtn.textContent = '✓ Copied';
      } catch {}
    });
    const pre = el('pre', 'script-pre', APPS_SCRIPT_WEBHOOK_CODE);
    scriptBox.appendChild(copyCodeBtn);
    scriptBox.appendChild(pre);
    gdCard.appendChild(scriptBox);

    showCodeBtn.addEventListener('click', () => {
      scriptBox.hidden = !scriptBox.hidden;
    });

    shell.appendChild(gdCard);

    // 3. API Feasibility Matrix
    const apiCard = el('section', 'card');
    apiCard.appendChild(el('h2', 'canvas-heading', hubUi.apiRealityTitle));
    const apiGrid = el('div', 'api-grid');
    for (const item of hubUi.apiRealityItems) {
      const box = el('div', 'cert-item');
      const top = el('div', 'cert-top');
      top.appendChild(el('h3', 'cert-title', item.platform));
      top.appendChild(el('span', 'cert-date', item.status));
      box.appendChild(top);
      box.appendChild(el('p', 'cert-issuer', item.detail));
      apiGrid.appendChild(box);
    }
    apiCard.appendChild(apiGrid);
    shell.appendChild(apiCard);

    // 4. Opportunity Navigation Network
    const portalCard = el('section', 'card');
    portalCard.appendChild(el('h2', 'canvas-heading', hubUi.portalTitle));
    const portalGrid = el('div', 'portal-grid');
    for (const grp of hubUi.portalGroups) {
      const col = el('div', 'portal-col');
      col.appendChild(el('h3', 'portal-col-title', grp.category));
      for (const lnk of grp.links) {
        const a = el('a', 'portal-link-card');
        a.href = lnk.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.appendChild(el('span', 'portal-link-name', `${lnk.name} ↗`));
        a.appendChild(el('span', 'portal-link-note', lnk.note));
        col.appendChild(a);
      }
      portalGrid.appendChild(col);
    }
    portalCard.appendChild(portalGrid);
    shell.appendChild(portalCard);

    rootEl.replaceChildren(shell);
  };

  const renderAll = (): void => {
    if (!studioUnlocked && state.docMode !== 'cv') {
      state.docMode = 'cv';
    }
    syncDocumentAttributes();
    renderStudioNav();
    renderEditorBar();
    if (state.docMode === 'cover-letter') {
      renderCoverLetter();
    } else if (state.docMode === 'youth' || state.docMode === 'grants') {
      renderCanvasWorkspace(state.docMode);
    } else if (state.docMode === 'tenders') {
      renderTenderRadarHub({
        rootEl,
        lang: getLang(),
        activeTab: activeTenderTab,
        radar: tenderRadarState,
        onChangeTab: (tab) => {
          activeTenderTab = tab;
          renderAll();
        },
        onRadarUpdated: () => {
          renderAll();
        },
        onPrepareProposal: (tender) => {
          const l = getLang();
          const tDoc = state.workspaces[l].tenders;
          tDoc.title = tender.title;
          tDoc.metaRight = `${tender.buyer} · ${tender.code}${tender.cpv ? ` (CPV ${tender.cpv})` : ''}`;
          if (tDoc.tableRows[0]) {
            tDoc.tableRows[0].item = tender.title;
            tDoc.tableRows[0].amount = String(tender.budgetGel || 0);
          }
          tDoc.showTable = true;
          tDoc.autoSumTable = true;
          tDoc.currency = 'GEL';
          activeTenderTab = 'proposal';
          persistState();
          renderAll();
        },
        renderProposalInto: (holder) => {
          renderCanvasWorkspace('tenders', holder);
        },
      });
    } else if (state.docMode === 'ai') {
      const l = getLang();
      const cv = state.cvData[l];
      renderAiWorkspace({
        rootEl,
        lang: l,
        currentTitle: cv.headline,
        currentSummary: cv.summary,
        initialBriefText: aiBriefText || matcherText,
        onBriefChange: (t) => {
          aiBriefText = t;
        },
        onApplyResult: (res) => {
          if (res.summary) cv.summary = res.summary;
          if (res.bullets && res.bullets.length && cv.experience[0]) {
            cv.experience[0].highlights = res.bullets;
          }
          if (res.coverLetterIntro && cv.coverLetter.paragraphs.length) {
            cv.coverLetter.paragraphs[0] = res.coverLetterIntro;
          }
          state.docMode = 'cv';
          persistState();
          renderAll();
        },
      });
    } else if (state.docMode === 'integrations') {
      renderIntegrationsHub();
    } else {
      renderCV();
    }
    requestAnimationFrame(updateA4Meter);
  };

  // Unlock gestures: Cmd/Ctrl + Shift + E OR triple-clicking "BG" monogram
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      studioUnlocked = true;
      editMode = !editMode;
      try {
        localStorage.setItem(STORAGE_UNLOCK_KEY, '1');
      } catch {}
      renderAll();
      return;
    }

    if (studioUnlocked && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      const active = document.activeElement;
      const inEditable =
        active instanceof HTMLElement &&
        (active.isContentEditable ||
          active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA');
      if (!inEditable) {
        e.preventDefault();
        if (e.shiftKey) {
          redoState();
        } else {
          undoState();
        }
      }
    }
  });

  let brandClicks = 0;
  let brandClickTimer: number | undefined;
  brandMarkEl?.addEventListener('click', (e) => {
    brandClicks += 1;
    window.clearTimeout(brandClickTimer);
    brandClickTimer = window.setTimeout(() => {
      brandClicks = 0;
    }, 650);
    if (brandClicks >= 3) {
      e.preventDefault();
      brandClicks = 0;
      studioUnlocked = true;
      editMode = true;
      try {
        localStorage.setItem(STORAGE_UNLOCK_KEY, '1');
      } catch {}
      renderAll();
    }
  });

  editToggleBtn?.addEventListener('click', () => {
    if (!studioUnlocked) return;
    editMode = !editMode;
    renderAll();
  });

  docModeBtn?.addEventListener('click', () => {
    if (!studioUnlocked) return;
    state.docMode = state.docMode === 'cv' ? 'cover-letter' : 'cv';
    persistState();
    renderAll();
  });

  topExportDocBtn?.addEventListener('click', () => {
    if (!studioUnlocked) return;
    exportElementAsWordDoc(rootEl, `Beka_Gelashvili_${state.docMode}`);
  });

  langToggleBtn?.addEventListener('click', () => {
    const next: Lang = getLang() === 'ka' ? 'en' : 'ka';
    docRoot.dataset.lang = next;
    docRoot.lang = next;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, next);
    } catch {}
    renderAll();
  });

  themeToggleBtn?.addEventListener('click', () => {
    const next = docRoot.dataset.theme === 'dark' ? 'light' : 'dark';
    docRoot.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_THEME_KEY, next);
    } catch {}
  });

  printBtn?.addEventListener('click', () => {
    const prevTitle = document.title;
    const lang = getLang();
    const cv = state.cvData[lang];
    if (state.docMode === 'cover-letter') {
      const compSlug = cv.coverLetter.company.replace(/[^a-zA-Z0-9\u10A0-\u10FF_-]+/g, '_');
      document.title = `Beka_Gelashvili_Cover_Letter_${compSlug}`;
    } else if (
      state.docMode === 'youth' ||
      state.docMode === 'grants' ||
      state.docMode === 'tenders'
    ) {
      const docSlug = state.workspaces[lang][state.docMode].title
        .slice(0, 36)
        .replace(/[^a-zA-Z0-9\u10A0-\u10FF_-]+/g, '_');
      document.title = `Beka_Gelashvili_${state.docMode}_${docSlug}`;
    } else {
      const savedVer = savedVersions.find((v) => v.id === state.activeVersionId);
      const suffix = savedVer
        ? `_${savedVer.name.replace(/[^a-zA-Z0-9\u10A0-\u10FF_-]+/g, '_')}`
        : state.activePreset !== 'full'
          ? `_${state.activePreset}`
          : '';
      document.title = `Beka_Gelashvili_CV${suffix}`;
    }
    window.print();
    document.title = prevTitle;
  });

  // Handle incoming 1-click Bookmarklet import (#jobimport=...)
  const importedJob = consumeIncomingJobImport();
  if (importedJob) {
    studioUnlocked = true;
    editMode = true;
    if (importedJob.kind === 'tender') {
      tenderRadarState.tenders.unshift({
        id: `td-imp-${Date.now().toString(36)}`,
        code: importedJob.cpv ? `CPV-${importedJob.cpv}` : `TND-${new Date().getFullYear()}`,
        title: importedJob.title || 'Imported Tender',
        buyer: importedJob.company || 'tenders.procurement.gov.ge',
        kind: importedJob.text.includes('კვლევ') ? 'market_research' : 'tender',
        category: 'tourism_agency',
        cpv: importedJob.cpv || '',
        publishedAt: new Date().toISOString().slice(0, 10),
        deadlineAt: '',
        budgetGel: Number(importedJob.budget) || 0,
        url: importedJob.url || 'https://tenders.procurement.gov.ge/',
        notes: importedJob.text.slice(0, 280),
        status: 'active',
        isDemo: false,
      });
      saveTenderRadarState(tenderRadarState);
      state.docMode = 'tenders';
      activeTenderTab = 'list';
      persistState();
    } else {
      state.docMode = 'cv';
      activeDrawer = 'matcher';
      matcherCompany = importedJob.company;
      matcherRole = importedJob.title;
      matcherText = importedJob.text;
      lastMatchResult = analyzeAndTailorVacancy({
        jobText: matcherText,
        company: matcherCompany,
        roleTitle: matcherRole,
        masterData: master.cvData,
        targetStateData: state.cvData,
        presets: master.vacancyPresets,
        clTemplates: master.coverLetterTemplates,
        activeLang: getLang(),
      });
      state.activePreset = lastMatchResult.presetUsed;
      persistState();
    }
  }

  renderAll();
}

initCVBuilder();
