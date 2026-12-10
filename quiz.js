{
    const Q = [
        { q: "Qual estágio de maturação do ovócito apresenta o 1º corpúsculo polar e está apto para fertilização ou vitrificação?",
          opts: ["Vesícula germinativa (GV)", "Metáfase I (MI)", "Metáfase II (MII)", "Prófase I"], ans: 2,
          exp: "O ovócito em metáfase II completou a primeira divisão meiótica e exibe o 1º corpúsculo polar." },
        { q: "Quanto tempo após a indução da maturação final é feita a aspiração folicular?",
          opts: ["Cerca de 12 horas", "Cerca de 24 horas", "Cerca de 34 a 36 horas", "Cerca de 72 horas"], ans: 2,
          exp: "A punção é programada para 34 a 36 horas após a indução, antes da ovulação espontânea." },
        { q: "Em quanto tempo após a FIV ou a ICSI se confirma a fertilização pela visualização de dois pronúcleos (2PN)?",
          opts: ["2 a 4 horas", "16 a 18 horas", "48 horas", "5 dias"], ans: 1,
          exp: "A checagem de fertilização (2PN) é feita entre 16 e 18 horas após o procedimento." },
        { q: "Qual é a principal função do CO₂ nas incubadoras de cultivo embrionário?",
          opts: ["Manter o pH dos meios tamponados com bicarbonato", "Congelar os gametas a −196 °C", "Substituir a filtragem do ar", "Esterilizar as placas de cultura"], ans: 0,
          exp: "O CO₂ regula o sistema tampão de bicarbonato, preservando o pH fisiológico do meio." },
        { q: "Por que as incubadoras usam concentração reduzida de O₂?",
          opts: ["Para acelerar a divisão celular artificialmente", "Para imitar as condições do trato reprodutivo", "Para economizar gás", "Para impedir a fertilização espontânea"], ans: 1,
          exp: "O O₂ reduzido reproduz o ambiente do trato reprodutivo, onde a tensão de oxigênio é mais baixa que a do ar." },
        { q: "Na FIV convencional, como é feito o desnudamento do ovócito?",
          opts: ["Total, para expor o citoplasma", "Não se faz nenhum preparo", "Parcial, mantendo células do cumulus", "Com laser, antes da coleta"], ans: 2,
          exp: "Na FIV convencional, as células do cumulus são mantidas para a interação natural com os espermatozoides. Na ICSI, o desnudamento é total." },
        { q: "Qual microscópio é usado na micromanipulação de precisão durante a ICSI e a biópsia?",
          opts: ["Estereoscópico", "Invertido", "Eletrônico de varredura", "De fluorescência portátil"], ans: 1,
          exp: "O microscópio invertido, com micromanipuladores, é usado na ICSI e na biópsia; o estereoscópico serve para a triagem de rotina." },
        { q: "Na vitrificação, para que servem as soluções crioprotetoras?",
          opts: ["Evitar a formação de cristais de gelo dentro das células", "Aquecer as células antes do congelamento", "Identificar a amostra no tanque", "Substituir o nitrogênio líquido"], ans: 0,
          exp: "Os crioprotetores impedem a formação de cristais de gelo, que romperiam as estruturas celulares." },
        { q: "Qual é o objetivo da dupla checagem no laboratório de embriologia?",
          opts: ["Reduzir o consumo de meios de cultura", "Acelerar a liberação dos laudos", "Evitar trocas de amostras e garantir a rastreabilidade", "Dispensar o registro eletrônico"], ans: 2,
          exp: "A conferência por dois profissionais (ou rastreamento eletrônico) em todas as etapas evita trocas e liga cada amostra ao paciente certo." },
        { q: "Qual resolução do Conselho Federal de Biomedicina reconhece a reprodução humana como área de atuação do biomédico?",
          opts: ["Resolução CFBM nº 78/2002", "Resolução RDC nº 771/2022", "Resolução CFBM nº 198/2011", "Lei nº 6.684/1979"], ans: 0,
          exp: "A Resolução CFBM nº 78/2002 trata do ato profissional biomédico e da habilitação em reprodução humana. A RDC 771/2022 é da ANVISA." }
    ];
    const N = Q.length;
    const L = ["A", "B", "C", "D"];

    const startView = document.getElementById("startView");
    const qView = document.getElementById("qView");
    const endView = document.getElementById("endView");
    const nameIn = document.getElementById("apelido");

    let i = 0, answers = [], t0 = 0, mine = null, myId = null, lastRows = [], mode = "shared";

    try { nameIn.value = localStorage.getItem("uva_embrio_nome") || ""; } catch (e) { }
    Store.getMine("quiz").then(m => { mine = m; if (m && m.nome && !nameIn.value) nameIn.value = m.nome; });
    Store.myId().then(id => { myId = id; renderDash(lastRows); });

    function show(v) { [startView, qView, endView].forEach(x => x.hidden = x !== v); }

    document.getElementById("startBtn").addEventListener("click", start);
    nameIn.addEventListener("keydown", e => { if (e.key === "Enter") start(); });

    function start() {
        const nome = nameIn.value.trim();
        const err = document.getElementById("startErr");
        if (!nome) { err.textContent = "Escreva um nome ou apelido para aparecer no ranking."; nameIn.focus(); return; }
        err.textContent = "";
        try { localStorage.setItem("uva_embrio_nome", nome); } catch (e) { }
        i = 0; answers = []; t0 = Date.now();
        show(qView); renderQ();
    }

    function renderQ() {
        const item = Q[i];
        qView.innerHTML = `
            <div class="progress"><span>Pergunta ${i + 1} de ${N}</span><span>${answers.filter(Boolean).length} acertos</span></div>
            <div class="ptrack"><div class="pfill" style="width:${(i / N) * 100}%"></div></div>
            <p class="qtext" id="qt">${item.q}</p>
            <div class="opts" role="group" aria-labelledby="qt">
                ${item.opts.map((o, k) => `<button type="button" class="opt" data-k="${k}"><span class="k">${L[k]}</span><span>${o}</span></button>`).join("")}
            </div>
            <div id="exp"></div>
            <div class="qfoot"></div>`;
        qView.querySelector(".opt").focus({ preventScroll: true });
    }

    qView.addEventListener("click", e => {
        const b = e.target.closest(".opt");
        if (b && !b.disabled) return answer(Number(b.dataset.k));
        if (e.target.closest("#nextBtn")) { i++; if (i < N) renderQ(); else finish(); }
    });

    function answer(k) {
        const item = Q[i], ok = k === item.ans;
        answers[i] = ok ? 1 : 0;
        qView.querySelectorAll(".opt").forEach((b, idx) => {
            b.disabled = true;
            if (idx === item.ans) b.classList.add("right");
            else if (idx === k) b.classList.add("wrong");
        });
        qView.querySelector("#exp").innerHTML = `<div class="explain ${ok ? "ok" : "bad"}"><strong>${ok ? "Resposta certa." : "Não é essa. A certa é a " + L[item.ans] + "."}</strong>${item.exp}</div>`;
        qView.querySelector(".progress span:last-child").textContent = `${answers.filter(Boolean).length} acertos`;
        qView.querySelector(".pfill").style.width = `${((i + 1) / N) * 100}%`;
        const nb = document.createElement("button");
        nb.type = "button"; nb.id = "nextBtn"; nb.className = "btn btn-main";
        nb.textContent = i === N - 1 ? "Ver meu resultado" : "Próxima pergunta";
        qView.querySelector(".qfoot").appendChild(nb);
        nb.focus({ preventScroll: true });
    }

    function dial(score) {
        const r = 54, c = 2 * Math.PI * r, f = c * (score / N);
        return `<svg class="dial" viewBox="0 0 132 132" role="img" aria-label="${score} de ${N} acertos">
            <circle cx="66" cy="66" r="${r}" fill="none" stroke="var(--lilac)" stroke-width="12"/>
            <circle cx="66" cy="66" r="${r}" fill="none" stroke="var(--orchid)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${f} ${c}" transform="rotate(-90 66 66)"/>
            <text x="66" y="66" text-anchor="middle" dominant-baseline="central" font-family="Lexend, sans-serif" font-size="30" font-weight="700" fill="var(--ink)">${score}/${N}</text></svg>`;
    }

    async function finish() {
        const score = answers.reduce((a, b) => a + b, 0);
        const secs = Math.round((Date.now() - t0) / 1000);
        const msg = score === N ? "Gabaritou!" : score >= 8 ? "Muito bem!" : score >= 5 ? "Bom caminho." : "Vale revisar o conteúdo.";
        endView.innerHTML = `
            <div class="score">${dial(score)}<div><h2>${msg}</h2><p style="color:var(--muted)">Você acertou ${score} de ${N} perguntas em ${fmtTime(secs)}.</p></div></div>
            <h3>Suas respostas</h3>
            <ol class="review">${Q.map((q, k) => `<li><span class="ic ${answers[k] ? "ok" : "bad"}" aria-label="${answers[k] ? "Acertou" : "Errou"}">${answers[k] ? "✓" : "✗"}</span><span>${q.q}</span></li>`).join("")}</ol>
            <p class="status" id="saveStatus" role="status">Salvando no ranking…</p>
            <div class="row-actions"><button type="button" class="btn btn-main" id="againBtn">Refazer o quiz</button><a class="btn btn-ghost" href="index.html#etapas">Revisar o conteúdo</a></div>`;
        show(endView);
        endView.querySelector("#againBtn").addEventListener("click", () => { show(startView); nameIn.focus(); });

        const prevBest = mine ? (mine.melhor || 0) : 0;
        const better = !mine || score > prevBest || (score === prevBest && secs < (mine.tempo || Infinity));
        const data = {
            nome: nameIn.value.trim().slice(0, 30),
            melhor: better ? score : prevBest,
            tempo: better ? secs : (mine.tempo || secs),
            ultima: score,
            respostas: answers.slice(),
            tentativas: (mine ? mine.tentativas || 0 : 0) + 1,
            ts: Date.now()
        };
        const st = endView.querySelector("#saveStatus");
        try {
            const where = await Store.saveMine("quiz", data);
            mine = data;
            st.className = "status ok";
            st.textContent = where === "shared"
                ? (better && prevBest ? "Novo recorde salvo no ranking." : "Resultado salvo no ranking.")
                : "Resultado salvo neste navegador.";
        } catch (e) {
            st.className = "status bad";
            st.textContent = "Não foi possível salvar no ranking. Verifique sua conexão e refaça o quiz para tentar de novo.";
        }
    }

    function fmtTime(s) { const m = Math.floor(s / 60); return m ? `${m} min ${s % 60} s` : `${s} s`; }

    function renderDash(rows) {
        lastRows = rows;
        rows = rows.filter(r => typeof r.melhor === "number");
        const part = rows.length;
        document.getElementById("kPart").textContent = part;
        document.getElementById("kAvg").textContent = part ? (rows.reduce((a, r) => a + (r.ultima ?? r.melhor), 0) / part).toFixed(1).replace(".", ",") + "/" + N : "–";
        document.getElementById("kFull").textContent = rows.filter(r => r.melhor === N).length;

        const box = document.getElementById("rankBox");
        if (!part) {
            box.innerHTML = `<p class="empty">Ninguém respondeu ainda. Faça o quiz e abra o ranking.</p>`;
        } else {
            const sorted = rows.slice().sort((a, b) => b.melhor - a.melhor || (a.tempo || 1e9) - (b.tempo || 1e9));
            let top = sorted.slice(0, 15);
            const myIdx = sorted.findIndex(r => r.id === myId);
            const extra = myIdx >= 15 ? `<tr class="me"><td class="pos">${myIdx + 1}º</td><td class="who">${esc(sorted[myIdx].nome || "Anônimo")} (você)</td><td class="n">${sorted[myIdx].melhor}/${N}</td><td class="n">${fmtTime(sorted[myIdx].tempo || 0)}</td></tr>` : "";
            box.innerHTML = `<table class="rank"><thead><tr><th>#</th><th>Participante</th><th class="n">Melhor nota</th><th class="n">Tempo</th></tr></thead><tbody>
                ${top.map((r, k) => `<tr class="${r.id === myId ? "me" : ""}"><td class="pos">${k + 1}º</td><td class="who">${esc(r.nome || "Anônimo")}${r.id === myId ? " (você)" : ""}</td><td class="n">${Number(r.melhor)}/${N}</td><td class="n">${fmtTime(Number(r.tempo) || 0)}</td></tr>`).join("")}
                ${extra}</tbody></table>`;
        }

        const withAns = rows.filter(r => Array.isArray(r.respostas) && r.respostas.length === N);
        document.getElementById("qBars").innerHTML = Q.map((q, k) => {
            const pct = withAns.length ? Math.round(withAns.reduce((a, r) => a + (r.respostas[k] ? 1 : 0), 0) / withAns.length * 100) : 0;
            return `<div class="bar-row" title="${q.q.replace(/"/g, "&quot;")}"><span>Q${k + 1}</span><div class="bar-track"><div class="bar-fill ${withAns.length && pct < 50 ? "low" : ""}" style="width:${pct}%"></div></div><span class="num">${withAns.length ? pct + "%" : "–"}</span></div>`;
        }).join("");

        if (mode === "local") document.getElementById("dashHint").textContent = "Nesta cópia do site, os resultados ficam guardados só neste navegador. Na versão publicada, o ranking reúne todos os participantes.";
    }

    Store.watch("quiz", (rows, m) => { mode = m; renderDash(rows); }, () => {
        document.getElementById("rankBox").innerHTML = `<p class="empty">Não foi possível carregar o ranking agora. Recarregue a página para tentar de novo.</p>`;
    });
}
