#!/usr/bin/env node
/**
 * Compares the previous and the freshly fetched tenders-live.json and
 * reports only NEW opportunities (no AI, plain diff by tender code).
 *
 * Usage: node scripts/notify-new-tenders.mjs <previous.json> <current.json>
 * Outputs:
 *   - new-tenders.md            (GitHub Issue body)
 *   - GITHUB_OUTPUT: new_count, changed
 *   - Optional Telegram message if TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID are set
 */

import fs from 'node:fs/promises';

const [prevPath, currPath] = process.argv.slice(2);

async function readJson(p) {
  try {
    return JSON.parse(await fs.readFile(p, 'utf8'));
  } catch {
    return { tenders: [] };
  }
}

const CATEGORY_LABELS = {
  tourism_events: '⭐ ტურები / გიდები / სასტუმროები / ღონისძიებები',
  logistics_supply: '🚐 ტრანსპორტი / კვება',
  media_drone: '🎬 დრონი / ვიდეო / ფოტო / მარკეტინგი',
  training_consulting: '🎓 ტრენინგები / კონსალტინგი',
  web_digital: '💻 ვებ / ციფრული',
};

const prev = await readJson(prevPath);
const curr = await readJson(currPath);

const prevCodes = new Set((prev.tenders || []).map((t) => t.code));
const fresh = (curr.tenders || []).filter((t) => !prevCodes.has(t.code));
const changed = JSON.stringify(prev.tenders || []) !== JSON.stringify(curr.tenders || []);

const fmtBudget = (n) => (n > 0 ? `${Number(n).toLocaleString('en-US')} ₾` : 'ბიუჯეტი მითითებული არ არის');

let md = '';
if (fresh.length > 0) {
  md += `@bekagelashvili — ნაპოვნია **${fresh.length} ახალი** შესაბამისი ტენდერი / ბაზრის კვლევა.\n\n`;
  const groups = new Map();
  for (const t of fresh) {
    const key = t.category || 'other';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  for (const [cat, items] of groups) {
    md += `### ${CATEGORY_LABELS[cat] || cat}\n\n`;
    for (const t of items) {
      const kind = t.kind === 'market_research' ? 'ბაზრის კვლევა' : 'ტენდერი';
      md += `- **[${t.code}](${t.url})** · ${kind} · ${t.buyer}\n`;
      md += `  - ${t.title}\n`;
      md += `  - 💰 ${fmtBudget(t.budgetGel)} · ⏰ ვადა: ${t.deadlineAt || '—'} · CPV ${t.cpv}\n`;
    }
    md += '\n';
  }
  md += `---\nსრული სია: https://bekagelashvili.github.io/?studio=1 → 🏛️ ტენდერები\n`;
  await fs.writeFile('new-tenders.md', md, 'utf8');
}

console.log(`[Notify] previous=${prevCodes.size} current=${(curr.tenders || []).length} new=${fresh.length}`);

if (process.env.GITHUB_OUTPUT) {
  await fs.appendFile(
    process.env.GITHUB_OUTPUT,
    `new_count=${fresh.length}\nchanged=${changed ? 'true' : 'false'}\n`
  );
}

// Optional Telegram push (free, no AI). Set repo secrets TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID.
const tgToken = process.env.TELEGRAM_BOT_TOKEN;
const tgChat = process.env.TELEGRAM_CHAT_ID;
if (fresh.length > 0 && tgToken && tgChat) {
  const lines = fresh.slice(0, 15).map((t) => {
    const kind = t.kind === 'market_research' ? 'MRS' : 'ტენდერი';
    return `• ${t.code} (${kind}) — ${t.buyer}\n${t.title.slice(0, 140)}\n💰 ${fmtBudget(t.budgetGel)} · ⏰ ${t.deadlineAt || '—'}\n${t.url}`;
  });
  const text = `🏛️ ${fresh.length} ახალი ტენდერი\n\n${lines.join('\n\n')}`.slice(0, 4000);
  try {
    const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: tgChat, text, disable_web_page_preview: true }),
    });
    console.log(`[Notify] Telegram status: ${res.status}`);
  } catch (err) {
    console.log(`[Notify] Telegram failed: ${err.message}`);
  }
}
