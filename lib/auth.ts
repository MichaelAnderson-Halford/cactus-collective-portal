import { auth, currentUser } from '@clerk/nextjs/server'

export const ADMIN_EMAILS = [
  'ben@anderson-halford.co.uk',
  'michael@anderson-halford.co.uk',
  'surj@cactus-collective.co.uk',
]

export async function getAuthUser() {
  const user = await currentUser()
  return user
}

export async function isAdmin(email?: string | null): Promise<boolean> {
  return ADMIN_EMAILS.includes(email || '')
}
