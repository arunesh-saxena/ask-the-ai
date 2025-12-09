// Server API route that proxies the request to OpenAI. Requires OPENAI_API_KEY in env.
import { NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })



export async function POST(req: Request) {
    try {
        const { prompt } = await req.json()
        if (!prompt) return NextResponse.json({ error: 'Missing prompt' }, { status: 400 })
        if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'Missing OPENAI_API_KEY' }, { status: 500 })

        const completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 500,
        })

        const text = completion.choices?.[0]?.message?.content ?? ''
        return NextResponse.json({ result: text })
    } catch (err) {
        // Keep server-side error details out of the response, but log for debugging.
        console.error(err)
        return NextResponse.json({ error: 'Server error' }, { status: 500 })
    }
}