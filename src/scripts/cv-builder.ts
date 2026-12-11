import type {
  CertificateCategory,
  Lang,
  LocalizedCV,
  PresetKey,
  SectionKey,
  VacancyPresetConfig,
} from '../data/cv';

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
}

interface MasterPayload {
  cvData: Record<Lang, LocalizedCV>;
  profileMeta: ProfileMeta;
  vacancyPresets: Record<PresetKey, Record<Lang, VacancyPresetConfig>>;
}

interface BuilderState {
  profileMeta: ProfileMeta;
  cvData: Record<Lang, LocalizedCV>;
  activePreset: PresetKey;
  activeVersionId: string;
}

interface SavedVersion {
  id: string;
  name: string;
  updatedAt: string;
  data: BuilderState;
}

const STORAGE_STATE_KEY = 'beka-cv-builder-v1';
const STORAGE_VERSIONS_KEY = 'beka-cv-saved-versions-v1';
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

function loadMaster(): MasterPayload | null {
  const script = document.getElementById('cv-master-data');
  if (!script?.textContent) return null;
  try {
    return JSON.parse(script.textContent) as MasterPayload;
  } catch {
    return null;
  }
}

export function initCVBuilder(): void {
  const master = loadMaster();
  const rootEl = document.getElementById('cv-root');
  const editorBarEl = document.getElementById('editor-bar');
  const editToggleBtn = document.getElementById('edit-toggle');
  const langToggleBtn = document.getElementById('lang-toggle');
  const themeToggleBtn = document.getElementById('theme-toggle');
  const printBtn = document.getElementById('print-btn');

  if (!master || !rootEl || !editorBarEl) return;

  const docRoot = document.documentElement;
  let editMode = false;
  let activeCertFilter: 'all' | CertificateCategory = 'all';
  let saveTimer: number | undefined;

  const createDefaultState = (): BuilderState => ({
    profileMeta: deepClone(master.profileMeta),
    cvData: deepClone(master.cvData),
    activePreset: 'full',
    activeVersionId: '',
  });

  const loadState = (): BuilderState => {
    try {
      const raw = localStorage.getItem(STORAGE_STATE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw) as Partial<BuilderState>;
      if (!parsed.cvData?.ka || !parsed.cvData?.en || !parsed.profileMeta) {
        return createDefaultState();
      }
      // Keep UI labels fresh from master in case new labels were added
      parsed.cvData.ka.ui = deepClone(master.cvData.ka.ui);
      parsed.cvData.en.ui = deepClone(master.cvData.en.ui);
      return {
        profileMeta: parsed.profileMeta,
        cvData: parsed.cvData as Record<Lang, LocalizedCV>,
        activePreset: parsed.activePreset || 'full',
        activeVersionId: parsed.activeVersionId || '',
      };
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

  let state: BuilderState = loadState();
  let savedVersions: SavedVersion[] = loadVersions();

  const getLang = (): Lang => (docRoot.dataset.lang === 'en' ? 'en' : 'ka');

  const persistState = (): void => {
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state));
    } catch {}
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

  const syncTopbarLabels = (): void => {
    const lang = getLang();
    const cv = state.cvData[lang];
    document.title = cv.pageTitle;
    if (editToggleBtn) {
      editToggleBtn.textContent = editMode ? cv.ui.doneButton : cv.ui.editButton;
      editToggleBtn.classList.toggle('btn-editing', editMode);
      editToggleBtn.setAttribute('aria-pressed', String(editMode));
    }
    docRoot.classList.toggle('edit-mode-active', editMode);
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
    }
  ): HTMLElement => {
    const bar = el('div', 'edit-controls no-print');

    const hideBtn = el(
      'button',
      'ctrl-btn',
      opts.isHidden ? `👁 ${ui.showItem}` : `🚫 ${ui.hideItem}`
    );
    hideBtn.type = 'button';
    hideBtn.title = opts.isHidden ? ui.showItem : ui.hideItem;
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
    const heading = el('h2', 'section-label', titleText);
    row.appendChild(heading);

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
    const langs: Lang[] = ['ka', 'en'];
    for (const lang of langs) {
      const masterCv = deepClone(master.cvData[lang]);
      const preset = master.vacancyPresets[presetKey][lang];
      const currentCv = state.cvData[lang];

      // Preserve user edits? No — preset cleanly re-tailors visibility, order, headline & summary from master
      // while keeping any custom-added items intact if not in master
      const hiddenSet = new Set(preset.hiddenIds || []);

      currentCv.headline = preset.headline;
      currentCv.summary = preset.summary;
      currentCv.hiddenSections = deepClone(preset.hiddenSections || {});
      currentCv.hidePhone = false;

      currentCv.experience = reorderByIds(
        deepClone(masterCv.experience),
        preset.experienceOrder
      ).map((item) => ({ ...item, hidden: hiddenSet.has(item.id) }));

      currentCv.certificates = deepClone(masterCv.certificates).map((item) => ({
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

  const renderEditorBar = (): void => {
    if (!editMode) {
      editorBarEl.hidden = true;
      editorBarEl.replaceChildren();
      return;
    }

    editorBarEl.hidden = false;
    const lang = getLang();
    const cv = state.cvData[lang];
    const ui = cv.ui;

    const inner = el('div', 'editor-bar-inner');

    // Hint banner
    const hint = el('p', 'editor-hint', ui.editHint);
    inner.appendChild(hint);

    const controlsRow = el('div', 'editor-controls-row');

    // 1. Vacancy Presets
    const presetGroup = el('div', 'editor-group');
    presetGroup.appendChild(el('span', 'editor-label', ui.presetsLabel));
    const presetKeys: PresetKey[] = ['full', 'operations', 'digital', 'tourism'];
    for (const key of presetKeys) {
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
    controlsRow.appendChild(presetGroup);

    // 2. Saved Versions + Actions
    const versionGroup = el('div', 'editor-group');
    versionGroup.appendChild(el('span', 'editor-label', ui.savedVersionsLabel));

    const select = el('select', 'version-select');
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
      state = deepClone(picked.data);
      state.cvData.ka.ui = deepClone(master.cvData.ka.ui);
      state.cvData.en.ui = deepClone(master.cvData.en.ui);
      state.activeVersionId = picked.id;
      persistState();
      renderAll();
    });
    versionGroup.appendChild(select);

    const saveBtn = el('button', 'editor-btn editor-btn-accent', ui.saveVersionButton);
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => {
      const name = window.prompt(ui.savePrompt);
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

    // Export JSON
    const exportBtn = el('button', 'editor-btn', ui.exportJsonButton);
    exportBtn.type = 'button';
    exportBtn.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `beka-gelashvili-cv-${state.activePreset || 'custom'}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    versionGroup.appendChild(exportBtn);

    // Import JSON
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'application/json,.json';
    fileInput.hidden = true;
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Partial<BuilderState>;
        if (!parsed.cvData?.ka || !parsed.cvData?.en || !parsed.profileMeta) return;
        parsed.cvData.ka.ui = deepClone(master.cvData.ka.ui);
        parsed.cvData.en.ui = deepClone(master.cvData.en.ui);
        state = {
          profileMeta: parsed.profileMeta,
          cvData: parsed.cvData as Record<Lang, LocalizedCV>,
          activePreset: parsed.activePreset || 'full',
          activeVersionId: '',
        };
        persistState();
        renderAll();
      } catch {}
    });

    const importBtn = el('button', 'editor-btn', ui.importJsonButton);
    importBtn.type = 'button';
    importBtn.addEventListener('click', () => fileInput.click());
    versionGroup.appendChild(importBtn);
    versionGroup.appendChild(fileInput);

    // Reset
    const resetBtn = el('button', 'editor-btn editor-btn-danger', ui.resetButton);
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      if (!window.confirm(ui.resetConfirm)) return;
      state = createDefaultState();
      activeCertFilter = 'all';
      persistState();
      renderAll();
    });
    versionGroup.appendChild(resetBtn);

    controlsRow.appendChild(versionGroup);
    inner.appendChild(controlsRow);

    editorBarEl.replaceChildren(inner);
  };

  const renderCV = (): void => {
    const lang = getLang();
    const cv = state.cvData[lang];
    const meta = state.profileMeta;

    const grid = el('div', 'cv-grid');
    grid.setAttribute('data-active-lang', lang);

    // =========================================================================
    // LEFT SIDEBAR
    // =========================================================================
    const sidebar = el('aside', 'sidebar');

    // 1. Identity Card
    const identityCard = el('section', 'card identity-card');
    const avatarRow = el('div', 'avatar-row');
    const avatar = document.createElement('img');
    avatar.className = 'avatar';
    avatar.src = meta.avatarUrl;
    avatar.alt = cv.name;
    avatar.width = 68;
    avatar.height = 68;
    avatarRow.appendChild(avatar);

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

    // 2. Contact Card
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
          cv.hidePhone ? `👁 ${cv.ui.togglePhoneHide}` : `🚫 ${cv.ui.hideItem}`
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
    const emailLi = el('li', 'contact-item');
    emailLi.appendChild(el('span', 'contact-label', cv.emailLabel));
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

    // LinkedIn, GitHub, Website
    const externalLinks: Array<{ label: string; text: string; url: string }> = [
      { label: cv.linkedinLabel, text: `${meta.linkedinHandle} ↗`, url: meta.linkedinUrl },
      { label: cv.githubLabel, text: `${meta.githubHandle} ↗`, url: meta.githubUrl },
      { label: cv.websiteLabel, text: 'bekagelashvili.github.io ↗', url: meta.siteUrl },
    ];
    for (const item of externalLinks) {
      const li = el('li', 'contact-item');
      li.appendChild(el('span', 'contact-label', item.label));
      const a = el('a', 'contact-link', item.text);
      a.href = item.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      li.appendChild(a);
      contactList.appendChild(li);
    }
    contactCard.appendChild(contactList);
    sidebar.appendChild(contactCard);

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

    grid.appendChild(sidebar);

    // =========================================================================
    // RIGHT MAIN COLUMN
    // =========================================================================
    const mainCol = el('div', 'main-col');

    // 1. Hero + Summary Card
    const heroCard = el('section', 'card hero-card');
    heroCard.appendChild(
      el('p', 'hero-eyebrow', `CURRICULUM VITAE · ${cv.location.toUpperCase()}`)
    );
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
    makeEditable(
      heroHeadline,
      () => cv.headline,
      (v) => {
        cv.headline = v;
      }
    );
    heroCard.appendChild(heroHeadline);

    const summaryBlock = el('div', 'summary-block');
    summaryBlock.appendChild(el('h2', 'section-label', cv.summaryTitle));
    const summaryText = el('p', 'summary-text');
    makeEditable(
      summaryText,
      () => cv.summary,
      (v) => {
        cv.summary = v;
      }
    );
    summaryBlock.appendChild(summaryText);
    heroCard.appendChild(summaryBlock);
    mainCol.appendChild(heroCard);

    // 2. Experience Card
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
            makeEditable(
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
            li.textContent = bullet;
          }
          bulletsUl.appendChild(li);
        });
        item.appendChild(bulletsUl);

        if (editMode) {
          const addB = el('button', 'add-btn no-print', cv.ui.addBullet);
          addB.type = 'button';
          addB.style.marginTop = '0.45rem';
          addB.addEventListener('click', () => {
            job.highlights.push(cv.ui.newExperience.highlights[0] || '');
            persistState();
            renderAll();
          });
          item.appendChild(addB);
        }

        timeline.appendChild(item);
      });

      expCard.appendChild(timeline);
      mainCol.appendChild(expCard);
    }

    // 3. Certificates Card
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

        if (editMode) {
          item.appendChild(
            createControlCluster(cv.ui, {
              isHidden: Boolean(cert.hidden),
              canMoveUp: idx > 0,
              canMoveDown: idx < cv.certificates.length - 1,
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

    // 4. Education Card
    if (!cv.hiddenSections?.education || editMode) {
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
      mainCol.appendChild(eduCard);
    }

    // 5. Volunteer & Civic Leadership Card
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

    // 6. Projects Card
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

    grid.appendChild(mainCol);
    rootEl.replaceChildren(grid);
  };

  const renderAll = (): void => {
    syncTopbarLabels();
    renderEditorBar();
    renderCV();
  };

  editToggleBtn?.addEventListener('click', () => {
    editMode = !editMode;
    renderAll();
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
    const savedVer = savedVersions.find((v) => v.id === state.activeVersionId);
    const suffix = savedVer
      ? `_${savedVer.name.replace(/[^a-zA-Z0-9\u10A0-\u10FF_-]+/g, '_')}`
      : state.activePreset !== 'full'
        ? `_${state.activePreset}`
        : '';
    document.title = `Beka_Gelashvili_CV${suffix}`;
    window.print();
    document.title = prevTitle;
  });

  renderAll();
}

initCVBuilder();
