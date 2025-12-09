"use client";

import { useState } from 'react'

type Message = { role: 'user' | 'assistant'; content: string };

export default function Home() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])

  const askTheAi = async (e: React.FormEvent) => {
    e.preventDefault()
    setResult(null)
    setError(null)

    const prompt = input.trim()
    if (!prompt) {
      setError('Please enter a prompt.')
      return
    }

    // create the new user message
    const userMessage: Message = { role: 'user', content: prompt }

    // prepare payload containing only user messages (existing + new)
    // const userMessages = [...messages.filter(m => m.role === 'user'), userMessage]
    const userMessages = [...messages, userMessage]

    setLoading(true)
    try {
      const res = await fetch('/api/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMessages }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Unknown error' }))
        setError(err?.error || 'Request failed')
      } else {
        const data = await res.json()
        const assistantContent = data.result ?? ''

        // append user and assistant messages to full message history (do NOT slice)
        setMessages(prev => [...prev, userMessage, {
          role: 'assistant', content: assistantContent
        }])

        setResult(assistantContent)
        setInput('')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  // derive user/assistant pairs from messages for the history UI
  const pairs: { user: string; assistant: string }[] = []
  {
    let pendingUser: string | null = null
    for (const m of messages) {
      if (m.role === 'user') pendingUser = m.content
      else if (m.role === 'assistant' && pendingUser !== null) {
        pairs.push({ user: pendingUser, assistant: m.content })
        pendingUser = null
      }
    }
    // newest last (keep chronological)
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-center w-full">Ask the AI</h1>
        </div>

        <form
          onSubmit={askTheAi}
          className="bg-white rounded-lg shadow-md p-6 flex flex-col gap-4"
          aria-label="Centered input form"
        >
          {/* History */}
          {pairs.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-gray-700">History</h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setMessages([]); setResult(null); }}
                    className="text-xs px-2 py-1 bg-gray-100 rounded hover:bg-gray-200"
                  >
                    Clear history
                  </button>
                </div>
              </div>

              <div className="max-h-48 overflow-auto divide-y">
                {pairs.map((p, i) => (
                  <div
                    key={i}
                    className="w-full text-left p-2 hover:bg-gray-50"
                    title="Click to load this prompt and response"
                  >
                    <div className="text-xs text-gray-500 mb-1">User: {p.user}</div>
                    <div className="text-sm bg-cyan-50 text-cyan-800 p-2 rounded">{p.assistant}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <label className="sr-only" htmlFor="prompt">Prompt</label>
          <input
            id="prompt"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter your question..."
            className="border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />

          <div className="flex items-center justify-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50"
            >
              {loading ? 'Thinking…' : 'Submit'}
            </button>
            <button
              type="button"
              onClick={() => { setInput(''); setResult(null); setError(null); }}
              className="bg-gray-200 text-gray-800 px-4 py-2 rounded hover:bg-gray-300 focus:outline-none"
            >
              Clear
            </button>
          </div>

          {error && (
            <div className="text-sm text-red-600 text-center">{error}</div>
          )}

          {result && (
            <div className="mt-2 w-full">
              <div className="text-xs text-gray-500 mb-1">Assistant:</div>
              <div className="p-4 bg-cyan-50 text-cyan-800 rounded text-sm whitespace-pre-wrap">
                {result}
              </div>
            </div>
          )}
        </form>
      </div>
    </main>
  )
}