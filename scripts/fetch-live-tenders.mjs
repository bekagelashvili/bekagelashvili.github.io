#!/usr/bin/env node
/**
 * Automatic Live Tender & Market Research (MRS) Sync for Beka Gelashvili
 * Source: https://tenders.procurement.gov.ge/public/?lang=ge
 * Filters strictly by Beka's priority Tour, Hospitality, Event, Transport,
 * Drone/Media, Training, and Web Design sub-CPV codes and writes public/tenders-live.json
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../public/tenders-live.json');
const BASE_URL = 'https://tenders.procurement.gov.ge/public';

/**
 * Exact CPV categories selected by Beka:
 * 1. 63500000 — ტურისტული სააგენტოები, ტუროპერატორები და ტურისტების დახმარება
 * 2. 55200000 — ბუნების წიაღში დასვენება და სხვა ადგილები დაბინავებისთვის
 * 3. 92300000 — გასართობი მომსახურებები
 */
const CATEGORY_QUERIES = [
  {
    category: 'tourism_agency',
    basecodeId: '19031',
    priorityBoost: 15,
    cpvCodes: [
      '63500000',
      '63510000',
      '63511000',
      '63512000',
      '63514000',
      '63515000',
      '63516000',
    ],
  },
  {
    category: 'nature_camps',
    basecodeId: '19034',
    priorityBoost: 12,
    cpvCodes: ['55200000', '55210000', '55220000', '55240000', '55243000', '55250000', '55270000'],
  },
  {
    category: 'entertainment',
    basecodeId: '19123',
    priorityBoost: 10,
    cpvCodes: ['92300000', '92310000', '92320000', '92330000', '92340000', '92350000', '92360000'],
  },
];

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function geDateToISO(ddmmyyyy) {
  const m = String(ddmmyyyy || '').match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if (!m) return '';
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function parseGelAmount(raw) {
  if (!raw) return 0;
  const cleaned = String(raw).replace(/[`\s,]/g, '');
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

async function getSessionCookie() {
  const res = await fetch(`${BASE_URL}/?lang=ge`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; BekaTenderRadar/1.0)',
    },
  });
  const setCookies = res.headers.getSetCookie
    ? res.headers.getSetCookie()
    : [res.headers.get('set-cookie') || ''];
  return setCookies
    .filter(Boolean)
    .map((c) => c.split(';')[0])
    .join('; ');
}

async function fetchTenderDetail(appId, cookies) {
  try {
    const res = await fetch(
      `${BASE_URL}/library/controller.php?action=app_main&app_id=${appId}&key=`,
      {
        headers: {
          Cookie: cookies,
          'X-Requested-With': 'XMLHttpRequest',
        },
      }
    );
    const html = await res.text();
    const txt = stripTags(html);

    // Extract detailed sub-CPV lines (e.g. "79952100 - კულტურული ღონისძიებების ორგანიზება")
    const subCpvs = [...txt.matchAll(/(\d{8})\s*-\s*([^\d]{4,95})/g)]
      .map((m) => ({ code: m[1], desc: m[2].replace(/\s*(მოწოდების ვადა|შესყიდვის|კლასიფიკატორის).*$/i, '').trim() }))
      .filter((x) => !x.code.endsWith('00000'));

    const extraMatch = txt.match(/დამატებითი ინფორმაცია\s+(.{6,200})$/i);
    const deliveryMatch = txt.match(/მოწოდების ვადა\s+(.{4,120}?)(?:დამატებითი ინფორმაცია|$)/i);
    const vatIncluded = /დღგ-ს გათვალისწინებით/i.test(txt);

    return {
      subCpv: subCpvs[0] || null,
      allSubCpvs: subCpvs.slice(0, 3),
      extraInfo: extraMatch ? extraMatch[1].trim() : '',
      delivery: deliveryMatch ? deliveryMatch[1].trim() : '',
      vatIncluded,
    };
  } catch {
    return null;
  }
}

async function fetchMrsDetail(qepId, cookies) {
  try {
    const res = await fetch(
      `${BASE_URL}/library/qep/qep_controller.php?action=qep_main&qep_id=${qepId}`,
      {
        headers: {
          Cookie: cookies,
          'X-Requested-With': 'XMLHttpRequest',
        },
      }
    );
    const html = await res.text();
    const txt = stripTags(html);

    const descMatch = txt.match(
      /შესყიდვის ობიექტის აღწერა\s+([\s\S]{4,240}?)\s+(?:შესყიდვის ღირებულება|მოწოდების ვადა|საფინანსო წელი)/i
    );
    const cpvMatch = txt.match(/(\d{8})\s*-\s*([^\d]{4,90})/);
    const budMatch = txt.match(/შესყიდვის ღირებულება\s+([0-9`\s.,]+)\s*ლარი/i);

    return {
      subject: descMatch ? descMatch[1].replace(/-->/g, '').trim() : '',
      cpv: cpvMatch ? cpvMatch[1] : '',
      cpvDesc: cpvMatch ? cpvMatch[2].trim() : '',
      budget: budMatch ? parseGelAmount(budMatch[1]) : 0,
    };
  } catch {
    return null;
  }
}

async function scrapeStateTenders(cookies, todayIso) {
  const map = new Map();

  for (const group of CATEGORY_QUERIES) {
    for (const status of ['20', '10']) {
      const fd = new URLSearchParams({
        action: 'search_app',
        app_t: '0',
        search: '1',
        app_basecode: group.basecodeId,
        app_status: status,
      });

      const res = await fetch(`${BASE_URL}/library/controller.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          Cookie: cookies,
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: fd.toString(),
      });
      const html = await res.text();
      const trMatches = [
        ...html.matchAll(/<tr[^>]*onclick="[^"]*ShowApp\((\d+)[^"]*"[^>]*>([\s\S]*?)<\/tr>/gi),
      ];

      for (const m of trMatches.slice(0, 8)) {
        const appId = m[1];
        if (map.has(appId)) continue;
        const rowTxt = stripTags(m[2]);

        const codeM = rowTxt.match(/განცხადების ნომერი:\s*([A-Z0-9-]+)/);
        const pubM = rowTxt.match(/გამოცხადების თარიღი:\s*(\d{2}\.\d{2}\.\d{4})/);
        const deadM = rowTxt.match(/მიღების ვადა:\s*(\d{2}\.\d{2}\.\d{4})/);
        const buyerM = rowTxt.match(/შემსყიდველი:\s*(.+?)\s*შესყიდვის კატეგორია:/);
        const catM = rowTxt.match(/შესყიდვის კატეგორია:\s*(\d{8})\s*-\s*(.+?)(?:\s*შესყიდვის სავარაუდო|$)/);
        const budM = rowTxt.match(/სავარაუდო ღირებულება:\s*([0-9`\s.,]+)\s*ლარი/);

        const deadlineAt = deadM ? geDateToISO(deadM[1]) : '';
        if (deadlineAt && deadlineAt < todayIso) continue;

        map.set(appId, {
          appId,
          code: codeM ? codeM[1] : `APP-${appId}`,
          buyer: buyerM ? buyerM[1].trim() : 'სახელმწიფო შემსყიდველი',
          category: group.category,
          rootCpv: catM ? catM[1] : group.cpvCodes[0],
          rootCpvDesc: catM ? catM[2].trim() : '',
          publishedAt: pubM ? geDateToISO(pubM[1]) : todayIso,
          deadlineAt,
          budgetGel: budM ? parseGelAmount(budM[1]) : 0,
          statusLabel: status === '20' ? 'წინადადებების მიღება დაწყებულია' : 'გამოცხადებულია',
        });
      }
    }
  }

  const results = [];
  for (const item of map.values()) {
    const detail = await fetchTenderDetail(item.appId, cookies);
    const bestCpv = detail?.subCpv?.code || item.rootCpv;
    const subTitle =
      detail?.subCpv?.desc ||
      item.rootCpvDesc ||
      'სახელმწიფო შესყიდვა';
    const extraSnippet =
      detail?.extraInfo && detail.extraInfo.length > 8 && detail.extraInfo.length < 130
        ? ` — ${detail.extraInfo}`
        : '';

    const notesParts = [item.statusLabel];
    if (detail?.vatIncluded) notesParts.push('დღგ-ს ჩათვლით');
    if (detail?.delivery) notesParts.push(`ვადა: ${detail.delivery.slice(0, 80)}`);

    results.push({
      id: `live-app-${item.appId}`,
      code: item.code,
      title: `${subTitle}${extraSnippet} (CPV ${bestCpv})`,
      buyer: item.buyer,
      kind: 'tender',
      category: item.category,
      cpv: bestCpv,
      publishedAt: item.publishedAt,
      deadlineAt: item.deadlineAt,
      budgetGel: item.budgetGel,
      url: `${BASE_URL}/?go=${item.appId}&lang=ge`,
      notes: notesParts.join(' · '),
      status: 'active',
      isDemo: false,
    });
  }

  return results;
}

async function scrapeMarketResearch(cookies, todayIso) {
  const map = new Map();

  for (const group of CATEGORY_QUERIES) {
    for (const status of ['20', '10']) {
      const fd = new URLSearchParams({
        action: 'search_qep',
        search: 'yez',
        qep_shems_id: '0',
        qep_status: status,
        qep_codes: group.cpvCodes.join(','),
      });

      const res = await fetch(`${BASE_URL}/library/qep/qep_controller.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          Cookie: cookies,
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: fd.toString(),
      });
      const html = await res.text();
      const trMatches = [
        ...html.matchAll(/<tr[^>]*onclick="[^"]*ShowQep\((\d+)[^"]*"[^>]*>([\s\S]*?)<\/tr>/gi),
      ];

      for (const m of trMatches.slice(0, 6)) {
        const qepId = m[1];
        if (map.has(qepId)) continue;
        const rowTxt = stripTags(m[2]);

        const codeM = rowTxt.match(/განცხადების ნომერი:\s*([A-Z0-9-]+)/);
        const pubM = rowTxt.match(/გამოცხადების თარიღი:\s*(\d{2}\.\d{2}\.\d{4})/);
        const deadM = rowTxt.match(/მიღების ვადა:\s*(\d{2}\.\d{2}\.\d{4})/);
        const buyerM = rowTxt.match(/შემსყიდველი:\s*(.+?)\s*შესყიდვის კატეგორია:/);
        const catM = rowTxt.match(/შესყიდვის კატეგორია:\s*(\d{8})\s*-\s*([^->]+)/);
        const budM = rowTxt.match(/სავარაუდო ღირებულება:\s*([0-9`\s.,]+)\s*ლარი/);

        const deadlineAt = deadM ? geDateToISO(deadM[1]) : '';
        if (deadlineAt && deadlineAt < todayIso) continue;

        map.set(qepId, {
          qepId,
          code: codeM ? codeM[1] : `MRS-${qepId}`,
          buyer: buyerM ? buyerM[1].trim() : 'სახელმწიფო შემსყიდველი',
          category: group.category,
          rootCpv: catM ? catM[1] : group.cpvCodes[0],
          rootCpvDesc: catM ? catM[2].trim() : 'ბაზრის კვლევა',
          publishedAt: pubM ? geDateToISO(pubM[1]) : todayIso,
          deadlineAt,
          budgetGel: budM ? parseGelAmount(budM[1]) : 0,
        });
      }
    }
  }

  const results = [];
  for (const item of map.values()) {
    const detail = await fetchMrsDetail(item.qepId, cookies);
    const cpv = detail?.cpv || item.rootCpv;
    const titleCore =
      detail?.subject && detail.subject.length > 4
        ? detail.subject
        : detail?.cpvDesc || item.rootCpvDesc;

    results.push({
      id: `live-mrs-${item.qepId}`,
      code: item.code,
      title: `ბაზრის კვლევა: ${titleCore}`,
      buyer: item.buyer,
      kind: 'market_research',
      category: item.category,
      cpv,
      publishedAt: item.publishedAt,
      deadlineAt: item.deadlineAt,
      budgetGel: detail?.budget || item.budgetGel,
      url: `${BASE_URL}/?qep=${item.qepId}&lang=ge`,
      notes: `ბაზრის კვლევა (MRS) · CPV ${cpv}`,
      status: 'active',
      isDemo: false,
    });
  }

  return results;
}

async function main() {
  const todayIso = new Date().toISOString().slice(0, 10);
  console.log(`[TenderSync] Connecting to ${BASE_URL} (today=${todayIso})...`);
  const cookies = await getSessionCookie();
  if (!cookies) {
    throw new Error('Could not obtain session cookie from procurement.gov.ge');
  }

  const [tenders, mrs] = await Promise.all([
    scrapeStateTenders(cookies, todayIso),
    scrapeMarketResearch(cookies, todayIso),
  ]);

  // Combine & sort: Tours & Events first, then Adjara/Batumi regional matches, then deadline
  const combined = [...tenders, ...mrs];
  const priorityOrder = {
    tourism_agency: 1,
    nature_camps: 2,
    entertainment: 3,
  };
  const adjaraRegex = /ბათუმ|აჭარ|ქობულეთ|ხელვაჩაურ|ქედა|შუახევ|ხულო|ტურიზმ/i;

  combined.sort((a, b) => {
    const pDiff = (priorityOrder[a.category] || 9) - (priorityOrder[b.category] || 9);
    if (pDiff !== 0) return pDiff;

    const aAdj = adjaraRegex.test(`${a.title} ${a.buyer}`) ? 1 : 0;
    const bAdj = adjaraRegex.test(`${b.title} ${b.buyer}`) ? 1 : 0;
    if (aAdj !== bAdj) return bAdj - aAdj;

    return (a.deadlineAt || '9999').localeCompare(b.deadlineAt || '9999');
  });

  const payload = {
    updatedAt: new Date().toISOString(),
    source: 'https://tenders.procurement.gov.ge/public/?lang=ge',
    totalCount: combined.length,
    tendersCount: tenders.length,
    marketResearchCount: mrs.length,
    tenders: combined,
  };

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(payload, null, 2), 'utf8');
  console.log(
    `[TenderSync] Saved ${combined.length} live opportunities (${tenders.length} tenders + ${mrs.length} MRS) -> ${OUT_PATH}`
  );
}

main().catch((err) => {
  console.error('[TenderSync] Failed:', err.message || err);
  process.exit(1);
});
