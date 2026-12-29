import { NextRequest,NextResponse } from 'next/server'
export function proxy(request: NextRequest) {
 const dev=process.env.NODE_ENV==='development'
 const nonce=Buffer.from(crypto.randomUUID()).toString('base64')
 const csp=[
  "default-src 'self'",
  "script-src 'self' 'nonce-"+nonce+"' 'strict-dynamic'"+(dev?" 'unsafe-eval'":""),
  "style-src 'self' 'unsafe-inline'","font-src 'self'",
  "img-src 'self' data: blob: https:","media-src 'self' https: blob:",
  "connect-src 'self' data: blob: https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebaseinstallations.googleapis.com https://firebasestorage.googleapis.com"+(dev?" ws: http://127.0.0.1:9099":""),
  "object-src 'none'","base-uri 'none'","form-action 'self'","frame-ancestors 'none'"
 ].join('; ')
 const headers=new Headers(request.headers)
 headers.set('x-nonce',nonce)
 headers.set('Content-Security-Policy',csp)
 const response=NextResponse.next({request:{headers}})
 response.headers.set('Content-Security-Policy',csp)
 return response
}
export const config={matcher:['/','/work/:path*','/admin/:path*']}
