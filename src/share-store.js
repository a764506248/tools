import { sharesTable, usageSchema } from "./sharing.js";

// Legacy links are 10 characters and images are 20. Only new overflow
// links have an 11th character, so a lookup needs just one database.
export function shareDatabase(env, code) {
  return /^[2-5][\w-]{10}$/.test(code) ? env["LINKS_" + code[0]] : env.DB;
}

function isFull(e) {
  return /\bSQLITE_FULL\b|database or disk is full|exceeded maximum DB size/i.test(
    [e.message, e.cause?.message].join(" "),
  );
}

const ipCount =
  "(SELECT count(*) FROM share_usage WHERE day=?1 AND kind=?2 AND network=?3)";
const browserCount =
  "(SELECT count(*) FROM share_usage WHERE day=?1 AND kind=?2 AND browser=?4)";
const used = `MAX(?5 + ${ipCount}, ?6 + ${browserCount})`;

async function storeLink(env, firstSize, record) {
  const limit = Number(env.LINK_DB_LIMIT_BYTES);
  for (let i = 1; i <= 5; i++) {
    const code = i === 1 ? record.code : i + record.code;
    const db = shareDatabase(env, code);
    try {
      const size =
        i === 1
          ? firstSize
          : (await db.prepare("SELECT 1").all()).meta?.size_after;
      if (size >= limit) continue;
      const insert = db
        .prepare(
          "INSERT INTO shares (code,kind,destination,bytes,created,owner) VALUES (?,'links',?,?,?,?)",
        )
        .bind(code, record.dest, record.bytes, record.now, record.owner);
      try {
        await insert.run();
      } catch (e) {
        if (i === 1 || !e.message.includes("no such table: shares")) throw e;
        await db.batch([db.prepare(sharesTable), insert]);
      }
      return code;
    } catch (e) {
      // Never retry ambiguous failures or account-wide limits on another DB.
      if (!isFull(e)) throw e;
    }
  }
  throw Error("No short link storage available");
}

export async function saveShare(env, keys, limit, record) {
  const [day, kind] = keys;
  const sharded = kind === "links" && !!env.LINKS_5;
  // Keep all new reservations together even when the first DB cannot write.
  // Include pre-deployment claims until the daily cleanup removes them.
  const db = sharded ? env.LINKS_5 : env.DB;
  const legacy = sharded
    ? await env.DB.prepare(`SELECT ${ipCount} AS ip, ${browserCount} AS fp`)
        .bind(...keys)
        .all()
    : null;
  const { ip, fp } = legacy?.results[0] ?? { ip: 0, fp: 0 };
  const counts = [...keys, ip, fp];
  const { code, dest, mime, bytes, now, owner } = record;
  const reserve = () =>
    db.batch([
      db
        .prepare(
          `INSERT INTO share_usage (code,day,kind,network,browser)
      SELECT ?7,?1,?2,?3,?4 WHERE ${used} < ?8 RETURNING code`,
        )
        .bind(...counts, code, limit),
      db.prepare(`SELECT ${used} AS used`).bind(...counts),
      ...(sharded
        ? []
        : [
            db
              .prepare(
                `INSERT INTO shares (code,kind,destination,mime,bytes,created,owner)
        SELECT code,kind,?2,?3,?4,?5,?6 FROM share_usage WHERE code=?1 AND day=?7 AND kind=?8`,
              )
              .bind(code, dest, mime, bytes, now, owner, day, kind),
          ]),
    ]);
  let result;
  try {
    result = await reserve();
  } catch (e) {
    if (!sharded || !e.message.includes("no such table: share_usage")) throw e;
    await db.batch(usageSchema.map((sql) => db.prepare(sql)));
    result = await reserve();
  }
  const [claim, usage] = result;
  if (!claim.results.length) return null;
  const remaining = limit - usage.results[0].used;
  if (!sharded) return { code, remaining };
  try {
    return {
      code: await storeLink(env, legacy.meta?.size_after, record),
      remaining,
    };
  } catch (e) {
    await db.prepare("DELETE FROM share_usage WHERE code=?").bind(code).run();
    throw e;
  }
}

export async function cleanUsage(env, day) {
  for (const db of [env.DB, env.LINKS_5]) {
    if (!db) continue;
    try {
      await db.prepare("DELETE FROM share_usage WHERE day < ?").bind(day).run();
    } catch (e) {
      if (!e.message.includes("no such table: share_usage")) throw e;
    }
  }
}
