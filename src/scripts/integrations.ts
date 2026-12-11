export interface ImportedJobPayload {
  title: string;
  company: string;
  url: string;
  text: string;
  kind?: 'job' | 'tender';
  cpv?: string;
  budget?: string;
}

export const STORAGE_WEBHOOK_KEY = 'beka-gdocs-webhook-url';

export function buildJobImporterBookmarklet(originUrl: string): string {
  const base = originUrl.replace(/\/$/, '');
  const code = `(function(){
    var sel = window.getSelection ? String(window.getSelection()) : '';
    var host = location.hostname;
    var title = document.title.replace(/^(ჯობს\\.გე|Jobs\\.GE)\\s*-\\s*/i,'').trim();
    var company = '';
    var kind = 'job';
    var cpv = '';
    var budget = '';
    if (host.indexOf('procurement.gov.ge') >= 0) {
      kind = 'tender';
      var tH = document.querySelector('#tender_title, .tender-title, h1, h2');
      if (tH) title = tH.innerText.trim();
      var fullTxt = document.body ? document.body.innerText : '';
      var cpvM = fullTxt.match(/\\b(\\d{8})\\b/);
      if (cpvM) cpv = cpvM[1];
      var budM = fullTxt.match(/([0-9][0-9\\s.,]{2,})\\s*(GEL|ლარი|₾)/i);
      if (budM) budget = budM[1].replace(/[\\s,]/g, '');
    } else if (host.indexOf('linkedin.com') >= 0) {
      var h = document.querySelector('.job-details-jobs-unified-top-card__job-title, h1');
      if (h) title = h.innerText.trim();
      var c = document.querySelector('.job-details-jobs-unified-top-card__company-name, .topcard__org-name-link');
      if (c) company = c.innerText.trim();
    } else if (host.indexOf('jobs.ge') >= 0) {
      var parts = title.split(' - ');
      if (parts.length > 1) { title = parts[0].trim(); company = parts.slice(1).join(' - ').trim(); }
    }
    var bodyNode = document.querySelector('.jobs-description__content, main, article') || document.body;
    var text = (sel && sel.length > 40 ? sel : (bodyNode ? bodyNode.innerText : '')).slice(0, 3200);
    var payload = btoa(encodeURIComponent(JSON.stringify({ title: title, company: company, url: location.href, text: text, kind: kind, cpv: cpv, budget: budget })));
    window.open('${base}/?studio=1#jobimport=' + payload, '_blank');
  })();`
    .replace(/\s+/g, ' ')
    .trim();

  return `javascript:${code}`;
}

export function consumeIncomingJobImport(): ImportedJobPayload | null {
  const hash = window.location.hash || '';
  const prefix = '#jobimport=';
  if (!hash.startsWith(prefix)) return null;
  const encoded = hash.slice(prefix.length);
  try {
    const json = decodeURIComponent(atob(encoded));
    const parsed = JSON.parse(json) as Partial<ImportedJobPayload>;
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${window.location.search}`
    );
    return {
      title: String(parsed.title || '').trim(),
      company: String(parsed.company || '').trim(),
      url: String(parsed.url || '').trim(),
      text: String(parsed.text || '').trim(),
      kind: parsed.kind === 'tender' ? 'tender' : 'job',
      cpv: String(parsed.cpv || '').trim(),
      budget: String(parsed.budget || '').trim(),
    };
  } catch {
    return null;
  }
}

function getCleanPrintableClone(rootEl: HTMLElement): HTMLElement {
  const clone = rootEl.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll(
      '.no-print, .edit-controls, .section-ctrl-row, .add-btn, .tag-remove, .item-is-hidden, .section-is-hidden, .bullet-bank-tray, [hidden]'
    )
    .forEach((n) => n.remove());
  clone.querySelectorAll('[contenteditable]').forEach((n) => {
    n.removeAttribute('contenteditable');
  });
  return clone;
}

export function exportElementAsWordDoc(rootEl: HTMLElement, filenameBase: string): void {
  const cleanClone = getCleanPrintableClone(rootEl);
  const htmlDoc = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${filenameBase}</title>
  <style>
    body { font-family: 'Sylfaen', 'Noto Sans Georgian', Arial, sans-serif; color: #161614; line-height: 1.5; font-size: 11pt; }
    h1 { font-size: 20pt; margin-bottom: 4pt; color: #161614; }
    h2 { font-size: 11pt; text-transform: uppercase; color: #1d4e3f; border-bottom: 1px solid #dcdcdc; padding-bottom: 3pt; margin-top: 14pt; }
    h3 { font-size: 11.5pt; margin-bottom: 2pt; color: #161614; }
    p, li { font-size: 10.5pt; margin-top: 2pt; margin-bottom: 4pt; }
    table { width: 100%; border-collapse: collapse; margin-top: 8pt; }
    th, td { border: 1px solid #cccccc; padding: 6pt 8pt; text-align: left; font-size: 10pt; }
    th { background: #f3f1ec; font-weight: bold; }
    a { color: #1d4e3f; text-decoration: underline; }
  </style>
</head>
<body>
  ${cleanClone.innerHTML}
</body>
</html>`;

  const blob = new Blob(['\ufeff', htmlDoc], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenameBase}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function pushToGoogleDocsWebhook(
  webhookUrl: string,
  title: string,
  rootEl: HTMLElement
): Promise<boolean> {
  const cleanClone = getCleanPrintableClone(rootEl);
  const plainText = cleanClone.innerText.replace(/\n{3,}/g, '\n\n').trim();
  try {
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'create_doc',
        title,
        plainText,
        timestamp: new Date().toISOString(),
      }),
    });
    return true;
  } catch {
    return false;
  }
}

export async function syncSaveToDrive(
  webhookUrl: string,
  stateBundle: unknown
): Promise<boolean> {
  try {
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'sync_save',
        state: stateBundle,
        timestamp: new Date().toISOString(),
      }),
    });
    return true;
  } catch {
    return false;
  }
}

export async function syncLoadFromDrive(
  webhookUrl: string
): Promise<{ ok: boolean; state?: unknown; savedAt?: string; error?: string }> {
  try {
    const res = await fetch(webhookUrl.trim(), { method: 'GET' });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const json = (await res.json()) as {
      ok?: boolean;
      state?: unknown;
      savedAt?: string;
      error?: string;
    };
    if (!json || !json.ok || !json.state) {
      return { ok: false, error: json?.error || 'empty_sync_file' };
    }
    return { ok: true, state: json.state, savedAt: json.savedAt };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'cors_or_network_error',
    };
  }
}
