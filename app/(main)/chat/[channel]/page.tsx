import Link from 'next/link'

/** Legacy /chat/:channel — chat is the bottom-overlay fullscreen feature now. */
export default async function ChatChannelPage ({
  params,
}: {
  params: Promise<{ channel?: string }>
}) {
  const p = await params
  const raw = String(p?.channel || 'general')
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 prose prose-slate dark:prose-invert">
      <h1>Chat is fullscreen now</h1>
      <p>
        The old <code>/chat/{raw}</code> lobby is retired. Use the <strong>Chat</strong> button in the
        bottom overlay on any article. Everyone shares IRC channel <code>#pt</code>; topic attribution
        uses the human index (not page paths).
      </p>
      <p>
        <Link href="/">Back to the site</Link>
      </p>
    </main>
  )
}
