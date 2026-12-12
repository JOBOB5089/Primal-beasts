/**
 * Seeds the database from the verified source data.
 *   DATABASE_URL=... npm run db:seed
 * - Catalog (elements, cards, items, rules) is UPSERTED: the workbook is the source of truth.
 * - Business data the founder edits in /admin (facts, features, settings, agent configs) is only inserted if missing,
 *   so re-running the seed never overwrites the founder's changes.
 */
import pg from "pg";
import { CARDS, ITEMS, ELEMENT_FAMILIES, familyOf } from "../src/data/catalog";
import { QUICK_START, RULES, CLARIFICATIONS } from "../src/data/rules";
import { DEFAULT_FACTS, DEFAULT_FEATURES, DEFAULT_SETTINGS } from "../src/data/knowledge";
import { DEFAULT_AGENT_CONFIGS } from "../src/lib/agents/defaults";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const db = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });

async function main() {
  await db.connect();
  await db.query("begin");
  const elements = new Set(CARDS.map((c) => c.element));
  for (const f of ELEMENT_FAMILIES) for (const m of f.members) elements.add(m);
  for (const e of elements) await db.query("insert into elements(name, family) values ($1,$2) on conflict (name) do update set family = excluded.family", [e, familyOf(e).name]);

  for (const c of CARDS) {
    await db.query(
      `insert into cards(number, slug, name, subspecies, card_class, element, power, hp, signature_attack, attack1, attack2, clarification, corrections, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, now())
       on conflict (number) do update set slug=excluded.slug, name=excluded.name, subspecies=excluded.subspecies, card_class=excluded.card_class,
         element=excluded.element, power=excluded.power, hp=excluded.hp, signature_attack=excluded.signature_attack, attack1=excluded.attack1,
         attack2=excluded.attack2, clarification=excluded.clarification, corrections=excluded.corrections, updated_at=now()`,
      [c.number, c.slug, c.name, c.subspecies, c.cardClass, c.element, c.power, c.hp, JSON.stringify(c.signatureAttack), JSON.stringify(c.attack1), JSON.stringify(c.attack2), c.clarification, JSON.stringify(c.corrections)],
    );
  }
  for (const i of ITEMS) {
    await db.query(
      `insert into items(number, slug, name, rarity, ability) values ($1,$2,$3,$4,$5)
       on conflict (number) do update set slug=excluded.slug, name=excluded.name, rarity=excluded.rarity, ability=excluded.ability, updated_at=now()`,
      [i.number, i.slug, i.name, i.rarity, i.ability],
    );
  }
  // remove items omitted on founder instruction
  await db.query("delete from items where not (number = any($1::int[]))", [ITEMS.map((i) => i.number)]);

  for (const s of QUICK_START) await db.query("insert into gameplay_rules(id, kind, position, printed, text) values ($1,'quick_start',$2,$3,$4) on conflict (id) do update set printed=excluded.printed, text=excluded.text", [`quick-${s.step}`, s.step, s.printed, s.text]);
  for (const r of RULES) await db.query("insert into gameplay_rules(id, kind, position, printed, text) values ($1,'rule',$2,$3,$4) on conflict (id) do update set printed=excluded.printed, text=excluded.text", [`rule-${r.number}`, r.number, r.printed, r.text]);
  for (const [i, c] of CLARIFICATIONS.entries()) await db.query("insert into gameplay_rules(id, kind, position, printed, text) values ($1,'clarification',$2,null,$3) on conflict (id) do update set text=excluded.text", [`clar-${c.id}`, i + 1, c.text]);

  for (const f of DEFAULT_FACTS)
    await db.query("insert into product_facts(key, label, value, status, is_public, question, topics) values ($1,$2,$3,$4,$5,$6,$7) on conflict (key) do nothing", [f.key, f.label, f.value, f.status, f.isPublic, f.question ?? null, f.topics]);
  for (const f of DEFAULT_FEATURES)
    await db.query("insert into feature_statuses(key, name, status, customer_facing, keywords, note) values ($1,$2,$3,$4,$5,$6) on conflict (key) do nothing", [f.key, f.name, f.status, f.customerFacing, f.keywords, f.note]);
  for (const [k, v] of Object.entries({ ...DEFAULT_SETTINGS, whatsapp_number: process.env.WHATSAPP_NUMBER ?? "" }))
    await db.query("insert into settings(key, value) values ($1, $2::jsonb) on conflict (key) do nothing", [k, JSON.stringify(v)]);
  for (const a of Object.values(DEFAULT_AGENT_CONFIGS))
    await db.query("insert into agent_configs(agent, display_name, role, instructions, model, enabled) values ($1,$2,$3,$4,$5,$6) on conflict (agent) do nothing", [a.agent, a.displayName, a.role, a.instructions, a.model, a.enabled]);

  await db.query("insert into audit_log(actor, action, details) values ('system','db.seed',$1)", [{ cards: CARDS.length, items: ITEMS.length }]);
  await db.query("commit");
  console.log(`Seeded ${CARDS.length} cards, ${ITEMS.length} items, ${RULES.length} rules, ${DEFAULT_FACTS.length} facts, ${DEFAULT_FEATURES.length} features.`);
  await db.end();
}

main().catch(async (e) => {
  console.error(e);
  try {
    await db.query("rollback");
  } catch {}
  process.exit(1);
});
