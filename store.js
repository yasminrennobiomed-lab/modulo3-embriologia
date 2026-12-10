/* Armazenamento compartilhado do quiz e das avaliações.
   - Na versão publicada no Claude, usa o banco compartilhado (todos veem os resultados).
   - Aberto como arquivo comum, cai para o localStorage (só este navegador). */
const Store = (() => {
    const LOCAL_ID = "este-navegador";
    let ctxP = null;

    function timeout(ms) { return new Promise(r => setTimeout(() => r(null), ms)); }

    async function connect() {
        const use = window.claude && window.claude.use;
        if (!use) return null;
        try {
            const db = await Promise.race([window.claude.use("db"), timeout(20000)]);
            if (!db) return null;
            const user = await Promise.race([window.claude.use("user"), timeout(10000)]);
            const uid = user ? await user.id() : null;
            if (!uid) return null;
            return { db, uid };
        } catch (e) { return null; }
    }

    function ctx() { if (!ctxP) ctxP = connect(); return ctxP; }

    function readLocal(coll) {
        try { return JSON.parse(localStorage.getItem("uva_embrio_" + coll) || "{}"); } catch (e) { return {}; }
    }
    function writeLocal(coll, map) {
        try { localStorage.setItem("uva_embrio_" + coll, JSON.stringify(map)); } catch (e) { /* sem armazenamento */ }
    }
    const localListeners = {};

    /* Observa uma coleção. cb(rows, mode) com rows = [{id, ...dados}] e mode = "shared" | "local" */
    async function watch(coll, cb, onError) {
        const c = await ctx();
        if (!c) {
            const emit = () => { const m = readLocal(coll); cb(Object.keys(m).map(id => ({ id, ...m[id] })), "local"); };
            (localListeners[coll] = localListeners[coll] || []).push(emit);
            emit();
            return;
        }
        let answered = false;
        const timer = setTimeout(() => { if (!answered && onError) onError("timeout"); }, 10000);
        c.db.collection(coll).onSnapshot(snap => {
            answered = true; clearTimeout(timer);
            cb(snap.docs.map(d => ({ id: d.id, ...d.data() })), "shared");
        }, err => { answered = true; clearTimeout(timer); if (onError) onError(err); });
    }

    async function getMine(coll) {
        const c = await ctx();
        if (!c) return readLocal(coll)[LOCAL_ID] || null;
        try { const s = await c.db.collection(coll).doc(c.uid).get(); return s.exists ? { ...s.data() } : null; }
        catch (e) { return null; }
    }

    async function saveMine(coll, data) {
        const c = await ctx();
        if (!c) {
            const m = readLocal(coll); m[LOCAL_ID] = data; writeLocal(coll, m);
            (localListeners[coll] || []).forEach(f => f());
            return "local";
        }
        await c.db.collection(coll).doc(c.uid).set(data);
        return "shared";
    }

    async function myId() { const c = await ctx(); return c ? c.uid : LOCAL_ID; }

    return { watch, getMine, saveMine, myId };
})();

function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
