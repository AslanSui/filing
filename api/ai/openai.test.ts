import { afterEach, describe, expect, it, vi } from 'vitest';
import { openaiText } from './openai';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
describe('OpenAI Responses integration', () => {
  it('sends the key only in the server authorization header and extracts output text', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'test-key');
    const fetchMock = vi.fn().mockResolvedValue({ok:true,json:async()=>({output:[{content:[{type:'output_text',text:'A question?'}]}]})});
    vi.stubGlobal('fetch',fetchMock);
    await expect(openaiText('Instructions','An idea')).resolves.toBe('A question?');
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.openai.com/v1/responses');
    expect(options.headers.Authorization).toBe('Bearer test-key');
    expect(options.body).not.toContain('test-key');
    expect(JSON.parse(options.body).input).toBe('An idea');
  });
  it('reports a missing key before making a network request', async () => {
    vi.stubEnv('OPENAI_API_KEY','');
    const fetchMock=vi.fn(); vi.stubGlobal('fetch',fetchMock);
    await expect(openaiText('Instructions','An idea')).rejects.toThrow('OPENAI_NOT_CONFIGURED');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
