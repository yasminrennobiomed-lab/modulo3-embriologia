/* Armazenamento compartilhado do quiz e das avaliações. Tenta, nesta ordem:
   1. o banco do Claude (versão publicada no Claude);
   2. a API do próprio site (/api/registros, na Vercel com Redis);
   3. o localStorage (só este navegador), quando nenhum dos dois existe. */
const Store = (() => {
    const LOCAL_ID = "este-navegador";
    const POLL_MS = 15000;
    let ctxP = null;

    function timeout(ms) { return new Promise(r => setTimeout(() => r(null), ms)); }

    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
    function rand() {
        if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
        return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
    }
    /* Identidade deste navegador para a API: um id público e um segredo que só ele conhece. */
    function apiIdentity() {
        let id = lsGet("uva_embrio_id"), seg = lsGet("uva_embrio_segredo");
        if (!id || !seg) { id = rand(); seg = rand() + rand().slice(0, 8); lsSet("uva_embrio_id", id); lsSet("uva_embrio_segredo", seg); }
        return { id, seg };
    }

    async function tryClaude() {
        if (!(window.claude && window.claude.use)) return null;
        try {
            const db = await Promise.race([window.claude.use("db"), timeout(20000)]);
            if (!db) return null;
            const user = await Promise.race([window.claude.use("user"), timeout(10000)]);
            const uid = user ? await user.id() : null;
            return uid ? { kind: "claude", db, uid } : null;
        } catch (e) { return null; }
    }

    async function tryApi() {
        if (location.protocol === "file:") return null;
        try {
            const r = await Promise.race([fetch("api/registros?colecao=feedback", { cache: "no-store" }), timeout(8000)]);
            if (!r || !r.ok) return null;
            const j = await r.json();
            if (!Array.isArray(j)) return null;
            const me = apiIdentity();
            return { kind: "api", uid: me.id, seg: me.seg };
        } catch (e) { return null; }
    }

    function ctx() {
        if (!ctxP) ctxP = (async () => (await tryClaude()) || (await tryApi()) || { kind: "local", uid: LOCAL_ID })();
        return ctxP;
    }

    async function apiList(coll) {
        const r = await fetch("api/registros?colecao=" + encodeURIComponent(coll), { cache: "no-store" });
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
    }

    function readLocal(coll) { try { return JSON.parse(lsGet("uva_embrio_" + coll) || "{}"); } catch (e) { return {}; } }
    const listeners = {};
    function notify(coll) { (listeners[coll] || []).forEach(f => f()); }

    /* Observa uma coleção. cb(rows, mode): rows = [{id, ...dados}], mode = "shared" | "local" */
    async function watch(coll, cb, onError) {
        const c = await ctx();
        if (c.kind === "claude") {
            let answered = false;
            const timer = setTimeout(() => { if (!answered && onError) onError("timeout"); }, 10000);
            c.db.collection(coll).onSnapshot(snap => {
                answered = true; clearTimeout(timer);
                cb(snap.docs.map(d => ({ id: d.id, ...d.data() })), "shared");
            }, err => { answered = true; clearTimeout(timer); if (onError) onError(err); });
            return;
        }
        if (c.kind === "api") {
            let ok = false;
            const load = async () => {
                try { cb(await apiList(coll), "shared"); ok = true; }
                catch (e) { if (!ok && onError) onError(e); }
            };
            (listeners[coll] = listeners[coll] || []).push(load);
            await load();
            setInterval(() => { if (!document.hidden) load(); }, POLL_MS);
            return;
        }
        const emit = () => { const m = readLocal(coll); cb(Object.keys(m).map(id => ({ id, ...m[id] })), "local"); };
        (listeners[coll] = listeners[coll] || []).push(emit);
        emit();
    }

    async function getMine(coll) {
        const c = await ctx();
        try {
            if (c.kind === "claude") { const s = await c.db.collection(coll).doc(c.uid).get(); return s.exists ? { ...s.data() } : null; }
            if (c.kind === "api") { const rows = await apiList(coll); const m = rows.find(r => r.id === c.uid); return m ? { ...m } : null; }
        } catch (e) { return null; }
        return readLocal(coll)[LOCAL_ID] || null;
    }

    async function saveMine(coll, data) {
        const c = await ctx();
        if (c.kind === "claude") { await c.db.collection(coll).doc(c.uid).set(data); return "shared"; }
        if (c.kind === "api") {
            const r = await fetch("api/registros", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ colecao: coll, id: c.uid, segredo: c.seg, dados: data })
            });
            if (!r.ok) throw new Error("HTTP " + r.status);
            notify(coll);
            return "shared";
        }
        const m = readLocal(coll); m[LOCAL_ID] = data; lsSet("uva_embrio_" + coll, JSON.stringify(m));
        notify(coll);
        return "local";
    }

    async function myId() { return (await ctx()).uid; }

    return { watch, getMine, saveMine, myId };
})();

function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
