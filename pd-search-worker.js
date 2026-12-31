/* Runs the open-source embedding model (all-MiniLM-L6-v2, Apache 2.0) on the visitor's own device.
   No API, no key, and search words never leave the browser. */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2';
env.allowLocalModels = false;
let model;
async function embed(texts) {
  const out = await model(texts, { pooling: 'mean', normalize: true });
  return out.tolist();
}
let queue = Promise.resolve();
self.onmessage = e => {
  const { id, type, texts } = e.data;
  queue = queue.then(async () => {
    model = model || await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    if (type === 'query') return self.postMessage({ id, vectors: await embed(texts) });
    // remember what was already worked out, so later visits are quick
    let store, saved = {};
    try {
      store = await caches.open('pd-search-v1');
      const hit = await store.match('/pd-search-vectors');
      if (hit) saved = await hit.json();
    } catch (err) { /* private window: just work without it */ }
    const keep = {};
    for (let i = 0; i < texts.length; i += 16) {
      const batch = texts.slice(i, i + 16), missing = batch.filter(t => !saved[t]);
      if (missing.length) (await embed(missing)).forEach((v, k) => { saved[missing[k]] = v.map(x => Math.round(x * 1e4) / 1e4); });
      batch.forEach(t => { keep[t] = saved[t]; });
      self.postMessage({ id, from: i, part: batch.map(t => saved[t]), done: i + 16 >= texts.length });
    }
    try { await store.put('/pd-search-vectors', new Response(JSON.stringify(keep))); } catch (err) { }
  }).catch(err => self.postMessage({ id, error: String(err) }));
};
