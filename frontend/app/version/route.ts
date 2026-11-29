/** The build that is live now. The installed app compares it with its own to offer the update. */
export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json({ build: process.env.NEXT_PUBLIC_BUILD_ID ?? '' }, { headers: { 'Cache-Control': 'no-store' } })
}
