'use server'

import sql from './db'
import { auth, currentUser } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { ADMIN_EMAILS } from './auth'

// ── Roadmap ────────────────────────────────────────────────────────────────

export async function getRoadmap(slug: string) {
  const rows = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  return rows[0]?.data || null
}

export async function updateRoadmapSection(slug: string, section: string, value: any) {
  await sql`
    UPDATE roadmaps
    SET data = jsonb_set(data, ${`{${section}}`}, ${JSON.stringify(value)}::jsonb)
    WHERE client_slug = ${slug}
  `
  revalidatePath(`/roadmaps/${slug}`)
  revalidatePath('/admin')
}

export async function uploadClientJSON(slug: string, json: any) {
  const rows = await sql`SELECT data FROM roadmaps WHERE client_slug = ${slug}`
  const current = rows[0]?.data || {}

  // Unwrap Ben's intake format
  let normalised = { ...json }
  if (json.roadmap && typeof json.roadmap === 'object') {
    normalised = { ...json.roadmap }
  }
  if (json.social) normalised.social = json.social
  if (json.metrics) normalised.metrics = json.metrics

  // Don't overwrite the portal meta array with Ben's generation metadata object
  if (typeof normalised.meta === 'object' && !Array.isArray(normalised.meta)) {
    delete normalised.meta
  }

  const merged = { ...current, ...normalised }

  await sql`UPDATE roadmaps SET data = ${JSON.stringify(merged)}::jsonb WHERE client_slug = ${slug}`

  // Auto-insert tasks if present
  if (Array.isArray(normalised.tasks) && normalised.tasks.length > 0) {
    await sql`DELETE FROM roadmap_tasks WHERE client_slug = ${slug}`
    for (const t of normalised.tasks) {
      await sql`
        INSERT INTO roadmap_tasks (client_slug, project, owner, type, title, detail, week, due, milestone, source, status)
        VALUES (${slug}, ${t.project}, ${t.owner}, ${t.type}, ${t.title}, ${t.detail}, ${t.week}, ${t.due}, ${t.milestone}, ${t.source || 'confirmed'}, ${t.status || 'pending'})
      `
    }
  }

  revalidatePath(`/roadmaps/${slug}`)
  revalidatePath('/admin')
}

// ── Tasks ──────────────────────────────────────────────────────────────────

export async function getTasks(slug: string) {
  return await sql`SELECT * FROM roadmap_tasks WHERE client_slug = ${slug} ORDER BY due ASC`
}

export async function updateTaskStatus(id: string, status: string) {
  await sql`UPDATE roadmap_tasks SET status = ${status} WHERE id = ${id}`
}

// ── Clients ────────────────────────────────────────────────────────────────

export async function getAllClients() {
  return await sql`SELECT * FROM client_profiles ORDER BY name ASC`
}

export async function createClient(data: {
  name: string; business: string; email: string; slug: string
}): Promise<{ error?: string }> {
  try {
    await sql`
      INSERT INTO client_profiles (name, business, email, slug, has_roadmap)
      VALUES (${data.name}, ${data.business}, ${data.email}, ${data.slug}, false)
    `
    await sql`
      INSERT INTO roadmaps (client_slug, data)
      VALUES (${data.slug}, ${JSON.stringify({ client: { name: data.name, first: data.name.split(' ')[0], business: data.business } })}::jsonb)
    `
    revalidatePath('/admin')
    return {}
  } catch (e: any) {
    if (e.message?.includes('unique') || e.code === '23505') {
      return { error: 'A client with that email or slug already exists.' }
    }
    return { error: e.message }
  }
}

// ── Checkins ───────────────────────────────────────────────────────────────

export async function getCheckins(slug: string) {
  return await sql`SELECT * FROM checkins WHERE client_slug = ${slug} ORDER BY created_at DESC`
}

export async function submitCheckin(slug: string, data: any) {
  await sql`
    INSERT INTO checkins (client_slug, data) VALUES (${slug}, ${JSON.stringify(data)}::jsonb)
  `
  revalidatePath(`/roadmaps/${slug}`)
}
