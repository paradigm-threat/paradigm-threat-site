import Link from 'next/link'

/** Chat is a fullscreen overlay feature — not a standalone lobby page. */
export default function ChatPage () {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 prose prose-slate dark:prose-invert">
      <h1>Chat is fullscreen now</h1>
      <p>
        Paradigm Threat chat opens from the <strong>Chat</strong> button in the bottom overlay
        on any article (next to return-to-top, AI, play, and settings). There is no separate chat lobby.
      </p>
      <p>
        Everyone joins one IRC channel <code>#pt</code>. Topic pages attribute messages with an indexed
        tag (never the page URL). If you have the Clevertree Chat extension installed, the same button
        opens the side panel instead.
      </p>
      <p>
        <Link href="/">Back to the site</Link>
      </p>
    </main>
  )
}
