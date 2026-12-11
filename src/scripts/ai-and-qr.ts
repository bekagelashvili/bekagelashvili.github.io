import QRCode from 'qrcode';
import type { Lang } from '../data/cv';
import type { WorkspaceDocMode } from '../data/workspaces';

export const STORAGE_GEMINI_KEY = 'beka-studio-gemini-key';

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
  summary?: string;
  bullets?: string[];
  coverLetterIntro?: string;
  error?: string;
}

export async function runGeminiRewrite(
  apiKey: string,
  prompt: string
): Promise<AiRewriteResult> {
  const key = apiKey.trim();
  if (!key) {
    return { ok: false, error: 'missing_key' };
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`,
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

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as Partial<AiRewriteResult>;
    return {
      ok: true,
      summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : undefined,
      bullets: Array.isArray(parsed.bullets)
        ? parsed.bullets.map((b) => String(b).trim()).filter(Boolean)
        : undefined,
      coverLetterIntro:
        typeof parsed.coverLetterIntro === 'string'
          ? parsed.coverLetterIntro.trim()
          : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_or_parse_error',
    };
  }
}
