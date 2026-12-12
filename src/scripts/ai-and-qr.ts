import QRCode from 'qrcode';
import type { Lang } from '../data/cv';
import type { WorkspaceDocMode } from '../data/workspaces';

export const STORAGE_GEMINI_KEY = 'beka-studio-gemini-key';
const STORAGE_AI_PROVIDER_PREFIX = 'beka-studio-ai-cfg-';
const STORAGE_ACTIVE_AI_PROVIDER = 'beka-studio-ai-active-provider';

export type AiProviderKey = 'gemini' | 'openai' | 'claude' | 'grok' | 'amazon';

export interface AiProviderMeta {
  key: AiProviderKey;
  label: string;
  shortLabel: string;
  defaultModel: string;
  suggestedModels: string[];
  keyPlaceholder: string;
  docsUrl: string;
  needsRegionOrEndpoint?: boolean;
}

export const AI_PROVIDERS: AiProviderMeta[] = [
  {
    key: 'gemini',
    label: 'Google Gemini',
    shortLabel: 'Gemini',
    defaultModel: 'gemini-2.5-flash',
    suggestedModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    keyPlaceholder: 'AIzaSy...',
    docsUrl: 'https://aistudio.google.com/apikey',
  },
  {
    key: 'openai',
    label: 'OpenAI / Codex',
    shortLabel: 'OpenAI / Codex',
    defaultModel: 'gpt-4.1-mini',
    suggestedModels: ['gpt-4.1-mini', 'codex-mini-latest', 'gpt-4o-mini', 'o4-mini'],
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.openai.com/api-keys',
  },
  {
    key: 'claude',
    label: 'Anthropic Claude',
    shortLabel: 'Claude',
    defaultModel: 'claude-sonnet-4-5-20250929',
    suggestedModels: ['claude-sonnet-4-5-20250929', 'claude-3-5-haiku-latest'],
    keyPlaceholder: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
  },
  {
    key: 'grok',
    label: 'xAI Grok',
    shortLabel: 'Grok',
    defaultModel: 'grok-3-mini',
    suggestedModels: ['grok-3-mini', 'grok-3-latest'],
    keyPlaceholder: 'xai-...',
    docsUrl: 'https://console.x.ai/',
  },
  {
    key: 'amazon',
    label: 'Amazon Bedrock (Nova)',
    shortLabel: 'Amazon',
    defaultModel: 'amazon.nova-lite-v1:0',
    suggestedModels: ['amazon.nova-lite-v1:0', 'amazon.nova-pro-v1:0', 'amazon.nova-micro-v1:0'],
    keyPlaceholder: 'ABSK... (Bedrock API Key)',
    docsUrl: 'https://console.aws.amazon.com/bedrock/',
    needsRegionOrEndpoint: true,
  },
];

export interface AiProviderStoredConfig {
  apiKey: string;
  model: string;
  endpointOrRegion?: string;
}

export function getActiveAiProvider(): AiProviderKey {
  try {
    const v = localStorage.getItem(STORAGE_ACTIVE_AI_PROVIDER);
    if (v && AI_PROVIDERS.some((p) => p.key === v)) {
      return v as AiProviderKey;
    }
  } catch {}
  return 'gemini';
}

export function setActiveAiProvider(provider: AiProviderKey): void {
  try {
    localStorage.setItem(STORAGE_ACTIVE_AI_PROVIDER, provider);
  } catch {}
}

export function loadAiProviderConfig(provider: AiProviderKey): AiProviderStoredConfig {
  const meta = AI_PROVIDERS.find((p) => p.key === provider) || AI_PROVIDERS[0];
  try {
    const raw = localStorage.getItem(`${STORAGE_AI_PROVIDER_PREFIX}${provider}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AiProviderStoredConfig>;
      return {
        apiKey: String(parsed.apiKey || ''),
        model: String(parsed.model || meta.defaultModel),
        endpointOrRegion: String(parsed.endpointOrRegion || (provider === 'amazon' ? 'us-east-1' : '')),
      };
    }
    if (provider === 'gemini') {
      const legacy = localStorage.getItem(STORAGE_GEMINI_KEY) || '';
      return { apiKey: legacy, model: meta.defaultModel, endpointOrRegion: '' };
    }
  } catch {}
  return {
    apiKey: '',
    model: meta.defaultModel,
    endpointOrRegion: provider === 'amazon' ? 'us-east-1' : '',
  };
}

export function saveAiProviderConfig(
  provider: AiProviderKey,
  cfg: AiProviderStoredConfig
): void {
  try {
    localStorage.setItem(`${STORAGE_AI_PROVIDER_PREFIX}${provider}`, JSON.stringify(cfg));
    if (provider === 'gemini') {
      localStorage.setItem(STORAGE_GEMINI_KEY, cfg.apiKey.trim());
    }
  } catch {}
}

const qrCache = new Map<string, string>();

export async function generateQrSvg(url: string): Promise<string> {
  const normalized = url.trim();
  if (!normalized) return '';
  const cached = qrCache.get(normalized);
  if (cached) return cached;
  try {
    const svg = await QRCode.toString(normalized, {
      type: 'svg',
      margin: 1,
      width: 74,
      color: {
        dark: '#161614',
        light: '#ffffff',
      },
    });
    qrCache.set(normalized, svg);
    return svg;
  } catch {
    return '';
  }
}

export function buildTailoredAiPrompt(params: {
  lang: Lang;
  docMode: WorkspaceDocMode;
  targetText: string;
  currentTitle: string;
  currentSummary: string;
}): string {
  const { lang, docMode, targetText, currentTitle, currentSummary } = params;
  const trimmedTarget = targetText.trim() || '(no vacancy/RFP text pasted yet)';

  if (lang === 'ka') {
    return [
      `შენ ხარ პროფესიონალი კარიერული კონსულტანტი და საგრანტო/სატენდერო რედაქტორი.`,
      `კანდიდატი: ბექა გელაშვილი — ილიაუნის ბიზნესის ადმინისტრირების ბაკალავრი, ბსუ-ს ვებ-დიზაინის დიპლომი, საქართველოს ბანკის ყოფილი მენეჯერი (8+ წელი, რეკომენდაცია #28/1347), მსოფლიო საჭადრაკო ოლიმპიადის მოხალისეთა მენეჯერი (100–200 მოხალისე), UNDP პროგრამის კოორდინატორი, „AI vs Sapiens“ (2023) დირექტორი, Erasmus+ (2025) გამარჯვებული, EBRD Going Digital კურსდამთავრებული, სერტიფიცირებული გიდი (GMGA) და დრონის ოპერატორი.`,
      `აქტიური სამუშაო გვერდი: ${docMode} | ამჟამინდელი სათაური: ${currentTitle}`,
      `ამჟამინდელი შეჯამება: ${currentSummary}`,
      ``,
      `სამიზნე ვაკანსია / გრანტი / ტენდერი:`,
      trimmedTarget,
      ``,
      `დამიბრუნე ზუსტად JSON ფორმატში (ქართულ ენაზე, ბუნებრივი და საქმიანი ტონით, გაზვიადების გარეშე):`,
      `{`,
      `  "summary": "3-4 წინადადებიანი მორგებული პროფესიული შეჯამება",`,
      `  "bullets": ["3 კონკრეტული, გაზომვადი მიღწევის პუნქტი CV-სთვის"],`,
      `  "coverLetterIntro": "1 ძლიერი შესავალი აბზაცი სამოტივაციო წერილისთვის"`,
      `}`,
    ].join('\n');
  }

  return [
    `You are an executive career strategist and grant/tender proposal editor.`,
    `Candidate: Beka Gelashvili — BBA in Business Administration (Ilia State Univ), Diploma in Web Interface Design (BSU), former Bank of Georgia Manager (8+ yrs, Ref #28/1347), World Chess Olympiad Volunteer Manager (100–200 volunteers), UNDP Program Coordinator, Director of municipality-funded "AI vs Sapiens" (2023), Erasmus+ Best Business Plan Winner (2025), EBRD Going Digital graduate, GMGA Certified Guide & UAV Operator.`,
    `Active workspace: ${docMode} | Current headline: ${currentTitle}`,
    `Current summary: ${currentSummary}`,
    ``,
    `Target vacancy / grant / tender brief:`,
    trimmedTarget,
    ``,
    `Return ONLY valid JSON in English (concise, evidence-based, no fluff):`,
    `{`,
    `  "summary": "3-4 sentence tailored professional summary",`,
    `  "bullets": ["3 concise achievement bullets tailored to the brief"],`,
    `  "coverLetterIntro": "1 strong opening paragraph for the cover letter or proposal"`,
    `}`,
  ].join('\n');
}

export interface AiRewriteResult {
  ok: boolean;
  provider?: AiProviderKey;
  summary?: string;
  bullets?: string[];
  coverLetterIntro?: string;
  error?: string;
}

function parseAiJsonResponse(rawText: string, provider: AiProviderKey): AiRewriteResult {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  const jsonSliceMatch = cleaned.match(/\{[\s\S]*\}/);
  const parsed = JSON.parse(jsonSliceMatch ? jsonSliceMatch[0] : cleaned) as Partial<AiRewriteResult>;
  return {
    ok: true,
    provider,
    summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : undefined,
    bullets: Array.isArray(parsed.bullets)
      ? parsed.bullets.map((b) => String(b).trim()).filter(Boolean)
      : undefined,
    coverLetterIntro:
      typeof parsed.coverLetterIntro === 'string'
        ? parsed.coverLetterIntro.trim()
        : undefined,
  };
}

async function callOpenAiCompatible(
  url: string,
  apiKey: string,
  model: string,
  prompt: string,
  provider: AiProviderKey
): Promise<AiRewriteResult> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'Return ONLY valid JSON with summary, bullets, coverLetterIntro.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
    }),
  });
  if (!res.ok) {
    return { ok: false, error: `HTTP ${res.status}` };
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = data.choices?.[0]?.message?.content || '';
  return parseAiJsonResponse(raw, provider);
}

export async function runAiRewrite(
  provider: AiProviderKey,
  prompt: string,
  overrideCfg?: AiProviderStoredConfig
): Promise<AiRewriteResult> {
  const cfg = overrideCfg || loadAiProviderConfig(provider);
  const key = cfg.apiKey.trim();
  const model = (cfg.model || AI_PROVIDERS.find((p) => p.key === provider)?.defaultModel || '').trim();

  if (!key) {
    return { ok: false, error: 'missing_key' };
  }

  try {
    if (provider === 'gemini') {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.4,
            },
          }),
        }
      );
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      return parseAiJsonResponse(data.candidates?.[0]?.content?.parts?.[0]?.text || '', provider);
    }

    if (provider === 'openai') {
      return await callOpenAiCompatible(
        'https://api.openai.com/v1/chat/completions',
        key,
        model,
        prompt,
        provider
      );
    }

    if (provider === 'grok') {
      return await callOpenAiCompatible(
        'https://api.x.ai/v1/chat/completions',
        key,
        model,
        prompt,
        provider
      );
    }

    if (provider === 'claude') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      const data = (await res.json()) as {
        content?: Array<{ text?: string }>;
      };
      return parseAiJsonResponse(data.content?.[0]?.text || '', provider);
    }

    // Amazon Bedrock (Nova Converse API with Bedrock Bearer Key, or custom OpenAI-compatible gateway URL)
    const ep = (cfg.endpointOrRegion || 'us-east-1').trim();
    if (ep.startsWith('http://') || ep.startsWith('https://')) {
      return await callOpenAiCompatible(ep, key, model, prompt, provider);
    }
    const bedrockUrl = `https://bedrock-runtime.${encodeURIComponent(ep)}.amazonaws.com/model/${encodeURIComponent(model)}/converse`;
    const res = await fetch(bedrockUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: [{ text: prompt }] }],
        inferenceConfig: { temperature: 0.4, maxTokens: 1024 },
      }),
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const data = (await res.json()) as {
      output?: { message?: { content?: Array<{ text?: string }> } };
    };
    return parseAiJsonResponse(data.output?.message?.content?.[0]?.text || '', provider);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_or_parse_error',
    };
  }
}

export async function runGeminiRewrite(
  apiKey: string,
  prompt: string
): Promise<AiRewriteResult> {
  return runAiRewrite('gemini', prompt, {
    apiKey,
    model: 'gemini-2.5-flash',
  });
}
