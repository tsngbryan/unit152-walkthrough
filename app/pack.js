// packs models beside the server, so nobody's request waits while it works
import fs from 'node:fs';
import { parentPort, workerData } from 'node:worker_threads';
import { brotli, tight } from './tight.js';
for (const [url, file] of workerData) { let b = null; try { const t = tight(fs.readFileSync(file)); b = t && new Uint8Array(brotli(t)); } catch (e) { console.error(e); } parentPort.postMessage([url, b], b ? [b.buffer] : []); }
