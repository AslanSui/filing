/** Server-only OpenAI Responses API client; no credentials are sent to the browser. */
export async function openaiText(instructions: string, input: string, jsonSchema?: Record<string, unknown>): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_NOT_CONFIGURED');
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini', instructions, input, store: false,
      max_output_tokens: 1800,
      ...(jsonSchema ? {text: {format: {type: 'json_schema', name: 'idea_map', strict: true, schema: jsonSchema}}} : {}),
    }),
  });
  if (!response.ok) throw new Error(`OPENAI_HTTP_${response.status}`);
  const payload = await response.json() as { output?: Array<{content?: Array<{type: string; text?: string}>}> };
  const text = payload.output?.flatMap((item) => item.content ?? []).filter((item) => item.type === 'output_text').map((item) => item.text ?? '').join('').trim();
  if (!text) throw new Error('OPENAI_EMPTY_RESPONSE');
  return text;
}
