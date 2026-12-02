'use server'

import sql from '@/lib/db'
import { revalidatePath } from 'next/cache'

export async function toggleTaskStatus(slug: string, taskId: string, status: string) {
  // Try client_tasks first (new format), fall back to roadmap_tasks
  const updated = await sql`UPDATE client_tasks SET status = ${status} WHERE task_id = ${taskId} AND client_slug = ${slug} RETURNING task_id`
  if (!updated.length) {
    await sql`UPDATE roadmap_tasks SET status = ${status} WHERE id = ${taskId} AND client_slug = ${slug}`
  }
  revalidatePath(`/roadmaps/${slug}`)
}

export async function submitWeeklyCheckin(
  slug: string,
  weekStart: string,
  data: { rating: number; wins: string; challenges: string; numbers: Record<string, number> }
) {
  await sql`
    INSERT INTO checkins (client_slug, week_start, rating, wins, challenges, numbers)
    VALUES (${slug}, ${weekStart}, ${data.rating}, ${data.wins}, ${data.challenges}, ${JSON.stringify(data.numbers)}::jsonb)
    ON CONFLICT DO NOTHING
  `
  revalidatePath(`/roadmaps/${slug}`)
}
