import { withPayload } from '@payloadcms/next/withPayload'

export default withPayload({
  output: 'standalone',
  // The Windows sharp binary loads these sidecar libraries at runtime.
  outputFileTracingIncludes: process.platform === 'win32' ? {
    '/*': ['node_modules/.pnpm/@img+sharp-win32-*@*/node_modules/@img/sharp-win32-*/lib/*.dll'],
  } : undefined,
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }]
  },
})
