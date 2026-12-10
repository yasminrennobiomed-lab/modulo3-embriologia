// Função da Vercel: guarda e lista as avaliações e os resultados do quiz num Redis (Upstash).
// GET  /api/registros?colecao=quiz            -> lista todos os registros
// POST /api/registros {colecao,id,segredo,dados} -> cria ou atualiza o registro daquela pessoa

const COLECOES = ["quiz", "feedback"];
// A Vercel pode criar as variáveis com um prefixo (ex.: EMBRIOLOGIA_KV_REST_API_URL), então procuramos pelo final do nome.
function findEnv(suffixes) {
    for (const s of suffixes) if (process.env[s]) return process.env[s];
    const k = Object.keys(process.env).find(n => suffixes.some(s => n.endsWith("_" + s)));
    return k ? process.env[k] : undefined;
}
const URL_REDIS = findEnv(["KV_REST_API_URL", "UPSTASH_REDIS_REST_URL"]);
const TOKEN = findEnv(["KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN"]);
// Só os NOMES das variáveis ligadas a Redis/KV, para diagnóstico (nunca os valores).
const ENV_NOMES = Object.keys(process.env).filter(n => /KV|REDIS|UPSTASH/i.test(n));

async function redis(...cmd) {
    const r = await fetch(URL_REDIS, {
        method: "POST",
        headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(cmd)
    });
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j.result;
}

module.exports = async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!URL_REDIS || !TOKEN) return res.status(500).json({ erro: "Banco não configurado na Vercel.", variaveis_encontradas: ENV_NOMES });

    try {
        if (req.method === "GET") {
            const colecao = String(req.query.colecao || "");
            if (!COLECOES.includes(colecao)) return res.status(400).json({ erro: "Coleção inválida." });
            const flat = (await redis("HGETALL", `dados:${colecao}`)) || [];
            const lista = [];
            for (let i = 0; i < flat.length; i += 2) {
                try { lista.push({ id: flat[i], ...JSON.parse(flat[i + 1]) }); } catch (e) { /* ignora registro corrompido */ }
            }
            return res.status(200).json(lista);
        }

        if (req.method === "POST") {
            const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
            const { colecao, id, segredo, dados } = body;
            if (!COLECOES.includes(colecao)) return res.status(400).json({ erro: "Coleção inválida." });
            if (typeof id !== "string" || id.length < 8 || id.length > 64) return res.status(400).json({ erro: "Identificação inválida." });
            if (typeof segredo !== "string" || segredo.length < 20 || segredo.length > 64) return res.status(400).json({ erro: "Identificação inválida." });
            if (!dados || typeof dados !== "object" || Array.isArray(dados)) return res.status(400).json({ erro: "Dados inválidos." });
            const json = JSON.stringify(dados);
            if (json.length > 4000) return res.status(413).json({ erro: "Dados grandes demais." });

            // Só quem criou o registro (tem o segredo) pode atualizá-lo.
            const atual = await redis("HGET", `segredos:${colecao}`, id);
            if (atual && atual !== segredo) return res.status(403).json({ erro: "Este registro pertence a outra pessoa." });
            if (!atual) await redis("HSET", `segredos:${colecao}`, id, segredo);
            await redis("HSET", `dados:${colecao}`, id, json);
            return res.status(200).json({ ok: true });
        }

        res.setHeader("Allow", "GET, POST");
        return res.status(405).json({ erro: "Método não permitido." });
    } catch (e) {
        return res.status(500).json({ erro: "Falha ao acessar o banco.", detalhe: String(e && e.message || e).slice(0, 200) });
    }
};
