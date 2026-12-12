import type { Lang } from '../data/cv';
import {
  AI_PROVIDERS,
  buildTailoredAiPrompt,
  getActiveAiProvider,
  loadAiProviderConfig,
  runAiRewrite,
  saveAiProviderConfig,
  setActiveAiProvider,
  type AiProviderKey,
  type AiRewriteResult,
} from './ai-and-qr';

export interface AiWorkspaceOptions {
  rootEl: HTMLElement;
  lang: Lang;
  currentTitle: string;
  currentSummary: string;
  initialBriefText: string;
  onBriefChange: (text: string) => void;
  onApplyResult: (res: AiRewriteResult) => void;
}

let aiBusy = false;
let aiStatusMsg = '';
let lastAiResult: AiRewriteResult | null = null;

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

export function renderAiWorkspace(opts: AiWorkspaceOptions): void {
  const {
    rootEl,
    lang,
    currentTitle,
    currentSummary,
    initialBriefText,
    onBriefChange,
    onApplyResult,
  } = opts;
  const isKa = lang === 'ka';
  const activeProvider = getActiveAiProvider();
  const activeMeta = AI_PROVIDERS.find((p) => p.key === activeProvider) || AI_PROVIDERS[0];
  const cfg = loadAiProviderConfig(activeProvider);

  const shell = el('div', 'hub-shell');

  // 1. Provider Selection & Key Card
  const card = el('section', 'card');
  card.appendChild(
    el('h1', 'hero-name', isKa ? 'AI API სტუდია' : 'AI API Studio')
  );
  card.appendChild(
    el(
      'p',
      'hero-headline',
      isKa
        ? 'Gemini · OpenAI / Codex · Claude · Grok · Amazon — გასაღებები ინახება მხოლოდ ამ ბრაუზერში (localStorage)'
        : 'Gemini · OpenAI / Codex · Claude · Grok · Amazon — keys stay strictly in your browser (localStorage)'
    )
  );

  // Provider pills
  const pillsRow = el('div', 'inspector-nav');
  pillsRow.style.marginTop = '1rem';
  for (const p of AI_PROVIDERS) {
    const pCfg = loadAiProviderConfig(p.key);
    const hasKey = Boolean(pCfg.apiKey.trim());
    const pill = el(
      'button',
      `inspector-tab ${activeProvider === p.key ? 'active' : ''}`,
      hasKey ? `${p.shortLabel} ●` : p.shortLabel
    );
    pill.type = 'button';
    pill.setAttribute('data-ai-provider', p.key);
    pill.addEventListener('click', () => {
      setActiveAiProvider(p.key);
      aiStatusMsg = '';
      renderAiWorkspace(opts);
    });
    pillsRow.appendChild(pill);
  }
  card.appendChild(pillsRow);

  // Credentials + Model Config Grid
  const cfgGrid = el('div', 'tender-add-form');
  cfgGrid.style.borderStyle = 'solid';
  cfgGrid.style.borderColor = 'var(--border)';

  const keyInput = document.createElement('input');
  keyInput.type = 'password';
  keyInput.name = `ai-key-${activeProvider}`;
  keyInput.className = 'studio-input';
  keyInput.placeholder = `${activeMeta.label} API Key (${activeMeta.keyPlaceholder})`;
  keyInput.value = cfg.apiKey;
  keyInput.addEventListener('input', () => {
    cfg.apiKey = keyInput.value;
    saveAiProviderConfig(activeProvider, cfg);
  });

  const modelListId = `ai-models-${activeProvider}`;
  const modelList = document.createElement('datalist');
  modelList.id = modelListId;
  for (const m of activeMeta.suggestedModels) {
    const opt = document.createElement('option');
    opt.value = m;
    modelList.appendChild(opt);
  }

  const modelInput = document.createElement('input');
  modelInput.type = 'text';
  modelInput.name = `ai-model-${activeProvider}`;
  modelInput.className = 'studio-input';
  modelInput.setAttribute('list', modelListId);
  modelInput.placeholder = isKa ? 'მოდელი (მაგ: gpt-4.1-mini)' : 'Model ID';
  modelInput.value = cfg.model || activeMeta.defaultModel;
  modelInput.addEventListener('input', () => {
    cfg.model = modelInput.value;
    saveAiProviderConfig(activeProvider, cfg);
  });

  cfgGrid.appendChild(keyInput);
  cfgGrid.appendChild(modelInput);
  cfgGrid.appendChild(modelList);

  if (activeMeta.needsRegionOrEndpoint) {
    const epInput = document.createElement('input');
    epInput.type = 'text';
    epInput.name = 'ai-endpoint-amazon';
    epInput.className = 'studio-input';
    epInput.placeholder = 'AWS Region (us-east-1) or Gateway URL';
    epInput.value = cfg.endpointOrRegion || 'us-east-1';
    epInput.addEventListener('input', () => {
      cfg.endpointOrRegion = epInput.value;
      saveAiProviderConfig(activeProvider, cfg);
    });
    cfgGrid.appendChild(epInput);
  }

  const docsLink = el(
    'a',
    'btn btn-ghost',
    isKa ? `${activeMeta.shortLabel} Key-ს აღება ↗` : `Get ${activeMeta.shortLabel} Key ↗`
  );
  docsLink.href = activeMeta.docsUrl;
  docsLink.target = '_blank';
  docsLink.rel = 'noopener noreferrer';
  docsLink.style.textDecoration = 'none';
  cfgGrid.appendChild(docsLink);

  card.appendChild(cfgGrid);
  shell.appendChild(card);

  // 2. Prompt / Rewrite Workspace Card
  const workCard = el('section', 'card');
  workCard.appendChild(
    el(
      'h2',
      'canvas-heading',
      isKa
        ? 'ვაკანსიის / გრანტის / ტენდერის ტექსტით გადაწერა'
        : 'Tailor CV & Cover Letter from Brief'
    )
  );

  const briefArea = document.createElement('textarea');
  briefArea.name = 'ai-workspace-brief';
  briefArea.className = 'studio-textarea';
  briefArea.rows = 5;
  briefArea.placeholder = isKa
    ? 'ჩასვით ვაკანსიის, საგრანტო კონკურსის ან ტენდერის მოთხოვნები…'
    : 'Paste target vacancy, grant, or tender requirements…';
  briefArea.value = initialBriefText;
  briefArea.addEventListener('input', () => {
    onBriefChange(briefArea.value);
  });
  workCard.appendChild(briefArea);

  const actRow = el('div', 'radar-actions-row');
  const runBtn = el(
    'button',
    'btn btn-primary',
    aiBusy
      ? isKa
        ? 'მუშავდება…'
        : 'Generating…'
      : isKa
        ? `${activeMeta.shortLabel}-ით გადაწერა`
        : `Rewrite with ${activeMeta.shortLabel}`
  );
  runBtn.type = 'button';
  runBtn.disabled = aiBusy;
  runBtn.setAttribute('data-ai-ws-run', '1');

  const copyPromptBtn = el(
    'button',
    'btn',
    isKa ? 'პრომპტის კოპირება (უფასო)' : 'Copy AI Prompt (Free)'
  );
  copyPromptBtn.type = 'button';
  copyPromptBtn.setAttribute('data-ai-ws-copy', '1');

  copyPromptBtn.addEventListener('click', async () => {
    const prompt = buildTailoredAiPrompt({
      lang,
      docMode: 'cv',
      targetText: briefArea.value,
      currentTitle,
      currentSummary,
    });
    try {
      await navigator.clipboard.writeText(prompt);
      copyPromptBtn.textContent = isKa ? '✓ დაკოპირდა' : '✓ Copied';
    } catch {}
  });

  runBtn.addEventListener('click', async () => {
    saveAiProviderConfig(activeProvider, {
      apiKey: keyInput.value.trim(),
      model: modelInput.value.trim() || activeMeta.defaultModel,
      endpointOrRegion: cfg.endpointOrRegion,
    });
    const prompt = buildTailoredAiPrompt({
      lang,
      docMode: 'cv',
      targetText: briefArea.value,
      currentTitle,
      currentSummary,
    });
    aiBusy = true;
    aiStatusMsg = '';
    renderAiWorkspace(opts);

    const res = await runAiRewrite(activeProvider, prompt);
    aiBusy = false;
    if (res.ok) {
      lastAiResult = res;
      aiStatusMsg = '';
    } else {
      aiStatusMsg =
        res.error === 'missing_key'
          ? isKa
            ? `ჩასვით ${activeMeta.shortLabel} API Key ან გამოიყენეთ „პრომპტის კოპირება“.`
            : `Enter a ${activeMeta.shortLabel} API Key or use "Copy AI Prompt".`
          : `${activeMeta.shortLabel}: ${res.error}`;
    }
    renderAiWorkspace(opts);
  });

  actRow.appendChild(runBtn);
  actRow.appendChild(copyPromptBtn);
  workCard.appendChild(actRow);

  if (aiStatusMsg) {
    const errP = el('p', 'editor-hint', aiStatusMsg);
    errP.style.marginTop = '0.7rem';
    workCard.appendChild(errP);
  }

  if (lastAiResult && lastAiResult.ok) {
    const prevBox = el('div', 'matcher-result-box');
    prevBox.style.marginTop = '0.9rem';
    if (lastAiResult.summary) {
      prevBox.appendChild(el('p', 'summary-text', `Summary: ${lastAiResult.summary}`));
    }
    if (lastAiResult.bullets && lastAiResult.bullets.length) {
      const ul = el('ul', 'highlights');
      for (const b of lastAiResult.bullets) {
        ul.appendChild(el('li', '', b));
      }
      prevBox.appendChild(ul);
    }
    if (lastAiResult.coverLetterIntro) {
      prevBox.appendChild(
        el('p', 'summary-text', `Cover Letter: ${lastAiResult.coverLetterIntro}`)
      );
    }
    const applyBtn = el(
      'button',
      'btn btn-primary',
      isKa ? '✓ ჩასმა CV-სა და სამოტივაციოში' : '✓ Apply to CV & Cover Letter'
    );
    applyBtn.type = 'button';
    applyBtn.addEventListener('click', () => {
      if (lastAiResult) onApplyResult(lastAiResult);
    });
    prevBox.appendChild(applyBtn);
    workCard.appendChild(prevBox);
  }

  shell.appendChild(workCard);
  rootEl.replaceChildren(shell);
}
