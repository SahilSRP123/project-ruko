export async function connect() {
  const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } else if (d.method) listeners.forEach(l => l(d)); };
  await new Promise(r => ws.onopen = r);
  ws.onclose = (e) => console.log('WS CLOSED', e.code, e.reason);
  ws.onerror = (e) => console.log('WS ERROR', e.message);
  setInterval(() => {}, 1000);
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params }));
    setTimeout(() => { if (pending.has(i)) { console.log('TIMEOUT', method, JSON.stringify(params).slice(0, 80)); pending.delete(i); r({}); } }, 20000); });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; };
  return { ws, send, ev, on: (fn) => listeners.push(fn) };
}
