"use client";

import { useState } from 'react'

type HistoryItem = { prompt: string; response: string }

export default function Home() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])

  const askTheAi = async (e: React.FormEvent) => {
    e.preventDefault()
    setResult(null)
    setError(null)

    const prompt = value.trim()
    if (!prompt) {
      setError('Please enter a prompt.')
      return
    }

    // Build a conversation string from history so the model can "remember"
    const historyText = history
      .slice(-10) // keep last 10 entries for context
      .map((h) => `User: ${h.prompt}\nAI: ${h.response}`)
      .join('\n\n')

    const fullPrompt = historyText ? `${historyText}\n\nUser: ${prompt}` : `User: ${prompt}`

    setLoading(true)
    try {
      const res = await fetch('/api/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: fullPrompt }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Unknown error' }))
        setError(err?.error || 'Request failed')
      } else {
        const data = await res.json()
        const text = data.result ?? ''
        setResult(text)
        // add to history
        setHistory((prev) => [{ prompt, response: text }, ...prev].slice(0, 50))
        setValue('')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setLoading(false)
    }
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
          {history.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-gray-700">History</h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setHistory([]); setResult(null); }}
                    className="text-xs px-2 py-1 bg-gray-100 rounded hover:bg-gray-200"
                  >
                    Clear history
                  </button>
                </div>
              </div>

              <div className="max-h-48 overflow-auto divide-y">
                {history.map((h, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => { setValue(h.prompt); setResult(h.response); }}
                    className="w-full text-left p-2 hover:bg-gray-50"
                    title="Click to load this prompt and response"
                  >
                    <div className="text-xs text-gray-500">Q: {h.prompt}</div>
                    <div className="text-sm text-gray-700 truncate">A: {h.response}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="sr-only" htmlFor="prompt">Prompt</label>
          <input
            id="prompt"
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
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
              onClick={() => { setValue(''); setResult(null); setError(null); }}
              className="bg-gray-200 text-gray-800 px-4 py-2 rounded hover:bg-gray-300 focus:outline-none"
            >
              Clear
            </button>
          </div>

          {error && (
            <div className="text-sm text-red-600 text-center">{error}</div>
          )}

          {result && (
            <div className="mt-2 p-4 bg-gray-100 rounded text-sm whitespace-pre-wrap">
              {result}
            </div>
          )}
        </form>
      </div>
    </main>
  )
}