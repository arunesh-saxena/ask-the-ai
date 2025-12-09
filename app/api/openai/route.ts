// Server API route that proxies the request to OpenAI. Requires OPENAI_API_KEY in env.
import { NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

type Message = { role: 'user' | 'system' | 'assistant'; content: string };


export async function POST(req: Request) {
    try {
        const body = await req.json();
        const prompt: Message[] = body?.prompt as Message[] || undefined
        if (!prompt) return NextResponse.json({
            error: 'Missing prompt'
        }, { status: 400 })

        if (!process.env.OPENAI_API_KEY) return NextResponse.json({
            error: 'Missing OPENAI_API_KEY'
        }, { status: 500 })

        // Truncate history to avoid token overflow (keep last 10 messages)
        const MAX_TURNS = 12;
        const prunedMessages = prompt.slice(-MAX_TURNS);

        // add sytem prompt (server-side for security   )
        const systemMessage: Message = { role: 'system', content: 'You are a helpful assistant.' }
        const messages = [systemMessage, ...prunedMessages];

        // call OpenAI chat completions API
        const completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini', // or any model you have access to
            temperature: 0.7,
            messages: [systemMessage, ...messages],
            max_tokens: 500,
        })

        const assistantReply = completion.choices?.[0]?.message?.content ?? 'No response received.'
        return NextResponse.json({ result: assistantReply })
    } catch (err) {
        // Keep server-side error details out of the response, but log for debugging.
        console.error(err)
        return NextResponse.json({ error: 'Server error' }, { status: 500 })
    }
}