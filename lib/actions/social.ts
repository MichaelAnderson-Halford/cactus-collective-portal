'use server'

import sql from '@/lib/db'

export async function toggleSocialTick(
  slug: string,
  itemType: 'post' | 'reel',
  itemId: string,
  done: boolean
) {
  await sql`
    INSERT INTO social_ticks (client_slug, item_type, item_id, done, updated_at)
    VALUES (${slug}, ${itemType}, ${itemId}, ${done}, now())
    ON CONFLICT (client_slug, item_type, item_id)
    DO UPDATE SET done = ${done}, updated_at = now()
  `
}
