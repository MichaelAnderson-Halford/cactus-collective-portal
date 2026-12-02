import { NextRequest, NextResponse } from 'next/server'
import { SESSION_COOKIE } from './lib/auth'

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Protect /admin routes except login
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const session = req.cookies.get(SESSION_COOKIE)
    if (!session?.value) {
      return NextResponse.redirect(new URL('/admin/login', req.url))
    }
    // Session validity checked in page/API — cookie presence is enough for middleware
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
