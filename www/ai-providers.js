// Orice cheie AI: Claude, OpenAI, Gemini, OpenRouter, Groq, xAI, Mistral, DeepSeek.
// Furnizorul se recunoaște singur după cheie (sau îl alegi tu în Meniu → Claude AI).
// Claude merge pe drumul original al aplicației; restul trec printr-un API compatibil OpenAI.
(function () {
  'use strict';
  const P = {
    anthropic: { name: 'Claude (Anthropic)' },
    openai: { name: 'OpenAI (ChatGPT)', base: 'https://api.openai.com/v1', prefer: [/^gpt-[\d.]+-mini$/, /^gpt-[\d.]+o?-mini/, /^gpt-4o-mini$/, /^gpt-/], fallback: 'gpt-4.1-mini', maxTok: 16000, newTokens: true },
    gemini: { name: 'Google Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai', prefer: [/gemini-[\d.]+-flash$/, /gemini-[\d.]+-flash(?!.*(image|tts|live|thinking))/, /gemini.*flash/], fallback: 'gemini-2.5-flash', maxTok: 16000 },
    openrouter: { name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', prefer: [/^google\/gemini-[\d.]+-flash$/, /^openai\/gpt-[\d.]+-mini$/], fallback: 'google/gemini-2.5-flash', maxTok: 16000 },
    groq: { name: 'Groq', base: 'https://api.groq.com/openai/v1', prefer: [/llama-4-scout/, /llama-4/, /vision/], fallback: 'meta-llama/llama-4-scout-17b-16e-instruct', maxTok: 8000 },
    xai: { name: 'xAI (Grok)', base: 'https://api.x.ai/v1', prefer: [/grok-[\d.]+-fast/, /grok.*vision/, /^grok-[\d.]+$/], fallback: 'grok-4', maxTok: 16000 },
    mistral: { name: 'Mistral', base: 'https://api.mistral.ai/v1', prefer: [/^mistral-small-latest$/, /^mistral-medium-latest$/, /pixtral/], fallback: 'mistral-small-latest', maxTok: 16000 },
    xkiro: { name: 'xKiro', base: 'https://api.xkiro.com/v1', prefer: [/^qwen\/qwen3-vl-plus:free$/, /^qwen\/qwen3\.\d+-plus:free$/, /^qwen\/qwen3\.\d+-flash:free$/, /^qwen\/.*:free$/, /:free$/], skip: /^(openai|anthropic)\//, fallback: 'qwen/qwen3-vl-plus:free', maxTok: 16000 },
    custom: { name: 'Alt furnizor (adresă API proprie)', base: '', prefer: [/gemini[^/]*flash(?!.*(image|tts|live))/, /gemini/, /gpt-[\d.]+o?-mini/, /qwen.*vl/i, /claude.*(haiku|sonnet)/, /gpt-4o/], fallback: 'gpt-4o-mini', maxTok: 16000 },
    deepseek: { name: 'DeepSeek (fără poze)', base: 'https://api.deepseek.com/v1', prefer: [/^deepseek-chat$/], fallback: 'deepseek-chat', maxTok: 8000, noImages: true },
  };
  function detect(key) {
    const k = String(key || '').trim();
    if (/^sk-ant-/.test(k)) return 'anthropic';
    if (/^sk-xt-/.test(k)) return 'xkiro';
    if (/^sk-or-/.test(k)) return 'openrouter';
    if (/^AIza/.test(k)) return 'gemini';
    if (/^gsk_/.test(k)) return 'groq';
    if (/^xai-/.test(k)) return 'xai';
    if (/^sk-/.test(k)) return 'openai';
    if (/^[A-Za-z0-9]{32}$/.test(k)) return 'mistral';
    return k ? 'openai' : 'anthropic';
  }
  const providerOf = (cfg) => (cfg.aiProvider && cfg.aiProvider !== 'auto' && P[cfg.aiProvider]) ? cfg.aiProvider : (cfg.aiBaseUrl && String(cfg.aiBaseUrl).trim() ? 'custom' : detect(cfg.apiKey));
  const baseOf = (cfg, prov) => { const u = String(cfg.aiBaseUrl || '').trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, ''); return u && (prov === 'custom' || prov === 'openai') ? (/\/v\d/.test(u) ? u : u + '/v1') : P[prov].base; };
  const handles = (cfg) => cfg && cfg.mode !== 'proxy' && !!cfg.apiKey && providerOf(cfg) !== 'anthropic';

  async function http(url, method, headers, body) {
    const ch = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
    if (ch) { // pe telefon: cerere nativă, fără blocaje CORS
      const r = await ch.request({ url, method, headers, data: body, connectTimeout: 60000, readTimeout: 180000 });
      let data = r.data; if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { /* text */ } }
      return { ok: r.status >= 200 && r.status < 300, status: r.status, data };
    }
    const r = await fetch(url, { method, headers, body: body == null ? undefined : JSON.stringify(body) });
    let data = {}; try { data = await r.json(); } catch (e) { /* gol */ }
    return { ok: r.ok, status: r.status, data };
  }
  const MODEL_CACHE = 'accountable-ai-models-v2';
  async function modelFor(cfg, prov) {
    if (cfg.aiModel && String(cfg.aiModel).trim()) return String(cfg.aiModel).trim();
    let cache = {}; try { cache = JSON.parse(localStorage.getItem(MODEL_CACHE) || '{}'); } catch (e) { cache = {}; }
    const ck = prov + ':' + String(cfg.apiKey).slice(-6);
    if (cache[ck]) return cache[ck];
    const p = P[prov]; let pick = p.fallback;
    if (prov === 'custom' && !baseOf(cfg, prov)) throw new Error('Scrie la „Adresă API” adresa furnizorului tău (o găsești pe site-ul de unde ai cheia).');
    try { // alege singur un model ieftin care există acum la furnizor
      const r = await http(baseOf(cfg, prov) + '/models', 'GET', { authorization: 'Bearer ' + cfg.apiKey }, null);
      let objs = ((r.data && (r.data.data || r.data.models)) || []).filter((m) => m && !m.discontinued && !m.deprecated && !/discontinued|deprecated|retired/i.test(String(m.status || '') + ' ' + String(m.name || '')));
      // unde lista spune ce e gratuit și ce citește poze (ex. xKiro): aleg întâi gratuit + poze
      if (objs.some((m) => 'access_tier' in m || 'vision' in m)) {
        const free = objs.filter((m) => !('access_tier' in m) || m.access_tier === 'free'), vis = free.filter((m) => m.vision === true);
        objs = vis.length ? vis : free.length ? free : objs;
      }
      const ids = objs.map((m) => String(m.id || m.name || '').replace(/^models\//, '')).filter(Boolean).filter((id) => !(p.skip && p.skip.test(id))).sort().reverse();
      if (ids.length) pick = ids[0];
      for (const re of p.prefer) { const hit = ids.find((id) => re.test(id)); if (hit) { pick = hit; break; } }
    } catch (e) { /* rămâne modelul implicit */ }
    cache[ck] = pick; try { localStorage.setItem(MODEL_CACHE, JSON.stringify(cache)); } catch (e) { /* ignor */ }
    return pick;
  }
  const textOf = (c) => typeof c === 'string' ? c : (c || []).filter((x) => x.type === 'text').map((x) => x.text).join('\n');
  function toOpenAI(messages, noImages) {
    return messages.map((m) => {
      if (typeof m.content === 'string' || m.role === 'system') return { role: m.role, content: textOf(m.content) };
      const parts = (m.content || []).map((x) => x.type === 'text' ? { type: 'text', text: x.text } : x.type === 'image_url' ? (noImages ? null : { type: 'image_url', image_url: { url: (x.image_url && x.image_url.url) || '' } }) : null).filter(Boolean);
      return { role: m.role, content: parts.length ? parts : '' };
    });
  }
  function parseJson(s) {
    const t = String(s || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    try { return JSON.parse(t); } catch (e) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1)); throw e; }
  }
  const SCHEMA = { type: 'object', properties: { records: { type: 'array', items: { type: 'object' } } }, required: ['records'] };

  async function ln(args, cfg) {
    const prov = providerOf(cfg), p = P[prov];
    const model = await modelFor(cfg, prov);
    const wantJson = !!(args.json || args.schema), schema = args.schema || SCHEMA;
    const max = Math.min(args.maxTokens || 16000, p.maxTok);
    const headers = { 'content-type': 'application/json', authorization: 'Bearer ' + cfg.apiKey };
    if (prov === 'openrouter') { headers['HTTP-Referer'] = 'https://accountable.app'; headers['X-Title'] = 'Accountable Net'; }
    const msgs = toOpenAI(args.messages || [], p.noImages);
    const base = { model, messages: msgs };
    base[p.newTokens ? 'max_completion_tokens' : 'max_tokens'] = max;
    const send = async (body) => {
      let r;
      try { r = await http(baseOf(cfg, prov) + '/chat/completions', 'POST', headers, body); }
      catch (e) { throw new Error('Nu mă pot conecta la ' + p.name + ' (' + (e.message || 'rețea indisponibilă') + ').'); }
      if (!r.ok) {
        const msg = (r.data && (r.data.error && (r.data.error.message || r.data.error))) || (r.data && r.data.message) || ('HTTP ' + r.status);
        if (/premium|paid plan|balance|top up|insufficient|quota/i.test(String(msg))) { try { localStorage.removeItem(MODEL_CACHE); } catch (e) { /* ignor */ } const er = new Error('Modelul „' + model + '” cere plan plătit la ' + p.name + '. Lasă câmpul Model gol (aleg singur unul gratuit) sau scrie un model gratuit, de ex. qwen/qwen3-vl-plus:free.'); er.status = r.status; throw er; }
        const err = new Error(r.status === 401 || r.status === 403 ? 'Cheia ' + p.name + ' e invalidă sau n-are acces (' + msg + ').' : r.status === 429 ? 'Limită ' + p.name + ' atinsă sau credit epuizat. Încearcă mai târziu.' : 'Eroare ' + p.name + ' (' + model + '): ' + msg);
        err.status = r.status; throw err;
      }
      return r.data || {};
    };
    if (!wantJson) {
      const d = await send(base);
      const c = d.choices && d.choices[0] && d.choices[0].message;
      return { content: String((c && textOf(c.content)) || '').trim() };
    }
    // 1) cu „tool” (rezultat structurat), 2) dacă furnizorul nu acceptă, cer JSON simplu
    try {
      const d = await send({ ...base, tools: [{ type: 'function', function: { name: 'return_result', description: 'Return the extracted result as structured JSON.', parameters: schema } }], tool_choice: { type: 'function', function: { name: 'return_result' } } });
      const m = d.choices && d.choices[0] && d.choices[0].message;
      const tc = m && m.tool_calls && m.tool_calls[0];
      if (tc && tc.function) { const a = tc.function.arguments; return { content: JSON.stringify(typeof a === 'string' ? parseJson(a) : a) }; }
      if (m && m.content) return { content: JSON.stringify(parseJson(textOf(m.content))) };
    } catch (e) { if (e.status && e.status !== 400 && e.status !== 422) throw e; }
    const hint = { role: 'system', content: 'Return ONLY one JSON object, no other text, matching this JSON schema: ' + JSON.stringify(schema) };
    const d = await send({ ...base, messages: [hint, ...msgs], response_format: { type: 'json_object' } }).catch(async (e) => { if (e.status === 400) return send({ ...base, messages: [hint, ...msgs] }); throw e; });
    const m = d.choices && d.choices[0] && d.choices[0].message;
    return { content: JSON.stringify(parseJson(textOf(m && m.content))) };
  }
  window.__accAI = { detect, providerOf, baseOf, handles, ln, providers: P };
})();
