import crypto from 'node:crypto';

function toPoi(row) {
  const content = JSON.parse(row.content);
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    category: row.category,
    era: row.era,
    lat: row.lat,
    lng: row.lng,
    radius: row.radius,
    points: row.points,
    story: content.story,
    funFact: content.funFact,
    quiz: content.quiz,
    badge: content.badge,
  };
}

export function listPois(db) {
  return db.prepare('SELECT * FROM pois ORDER BY position, id').all().map(toPoi);
}

export function getPoi(db, id) {
  const row = db.prepare('SELECT * FROM pois WHERE id = ?').get(id);
  return row ? toPoi(row) : null;
}

// Short hash of the POI list; the client re-downloads content only when it changes.
export function contentVersion(pois) {
  return crypto.createHash('sha1').update(JSON.stringify(pois)).digest('hex').slice(0, 12);
}

export function upsertPois(db, pois, now = new Date().toISOString()) {
  const stmt = db.prepare(`
    INSERT INTO pois (id, position, name, short_name, category, era, lat, lng, radius, points, badge_id, content, updated_at)
    VALUES (@id, @position, @name, @shortName, @category, @era, @lat, @lng, @radius, @points, @badgeId, @content, @now)
    ON CONFLICT(id) DO UPDATE SET
      position = excluded.position,
      name = excluded.name,
      short_name = excluded.short_name,
      category = excluded.category,
      era = excluded.era,
      lat = excluded.lat,
      lng = excluded.lng,
      radius = excluded.radius,
      points = excluded.points,
      badge_id = excluded.badge_id,
      content = excluded.content,
      updated_at = excluded.updated_at
  `);

  db.transaction(() => {
    pois.forEach((poi, index) => {
      stmt.run({
        id: poi.id,
        position: poi.position ?? index + 1,
        name: poi.name,
        shortName: poi.shortName,
        category: poi.category ?? null,
        era: poi.era ?? null,
        lat: poi.lat,
        lng: poi.lng,
        radius: poi.radius,
        points: poi.points,
        badgeId: poi.badge.id,
        content: JSON.stringify({
          story: poi.story,
          funFact: poi.funFact,
          quiz: poi.quiz,
          badge: poi.badge,
        }),
        now,
      });
    });
  })();
  return pois.length;
}
