{
    /* ---------- Régua graduada do campo do microscópio ---------- */
    const ring = document.getElementById("ring");
    if (ring) {
        let t = "";
        for (let i = 0; i < 72; i++) {
            const a = (i / 72) * Math.PI * 2, long = i % 6 === 0;
            const r1 = 98, r2 = long ? 90 : 94;
            t += `<line x1="${100 + r1 * Math.cos(a)}" y1="${100 + r1 * Math.sin(a)}" x2="${100 + r2 * Math.cos(a)}" y2="${100 + r2 * Math.sin(a)}" stroke="#f7a8d3" stroke-width="${long ? 1.4 : 0.7}" stroke-linecap="round"/>`;
        }
        ring.innerHTML = t;
    }

    /* ---------- Fluxo operacional em 8 etapas ---------- */
    const steps = [
        { title: "Estimulação ovariana", desc: "Uso controlado de gonadotrofinas para estimular o crescimento sincronizado de vários folículos ovarianos, de acordo com a reserva da paciente." },
        { title: "Maturidade folicular", desc: "Quando os folículos atingem o diâmetro adequado no acompanhamento por ultrassom, faz-se a indução da maturação ovocitária final." },
        { title: "Aspiração folicular", desc: "Cerca de 34 a 36 horas após a indução, os ovócitos são recuperados por punção folicular guiada por ultrassom e levados imediatamente ao laboratório ao lado." },
        { title: "Triagem laboratorial", desc: "Sob microscópio estereoscópico e superfície aquecida a 37 °C, o embriologista identifica os complexos cumulus-ovócito (COC) no líquido folicular." },
        { title: "Avaliação da maturidade", desc: "Classificação morfológica em GV (imaturo, núcleo visível), MI (imaturo, sem corpúsculo polar) ou MII (maduro, com 1º corpúsculo polar e apto ao procedimento)." },
        { title: "Vitrificação ultrarrápida", desc: "Ovócitos maduros (MII) ou embriões são expostos a soluções crioprotetoras que evitam a formação de cristais de gelo e preservam a integridade celular." },
        { title: "Armazenamento a −196 °C", desc: "Estocagem identificada e rastreada em tanques de nitrogênio líquido a aproximadamente −196 °C, garantindo viabilidade celular por longos períodos." },
        { title: "Transporte em dry shipper", desc: "Quando é preciso levar o material entre unidades, usam-se recipientes térmicos dry shipper com monitoramento contínuo de temperatura e dupla checagem." }
    ];
    const bar = document.getElementById("stepsBar");
    const detail = document.getElementById("stepDetail");
    let current = 0;

    bar.innerHTML = steps.map((s, i) =>
        `<button class="step" role="tab" id="st${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><small>Etapa ${i + 1}</small>${s.title}</button>`
    ).join("");

    function selectStep(i, focus) {
        current = (i + steps.length) % steps.length;
        bar.querySelectorAll(".step").forEach((b, k) => {
            b.setAttribute("aria-selected", k === current);
            b.tabIndex = k === current ? 0 : -1;
        });
        if (focus) bar.children[current].focus();
        const s = steps[current];
        detail.setAttribute("aria-labelledby", "st" + current);
        detail.innerHTML = `<div class="big">${current + 1}</div><div><h4>${s.title}</h4><p>${s.desc}</p>
            <div class="step-nav"><button type="button" data-d="-1" ${current === 0 ? "disabled" : ""}>Etapa anterior</button><button type="button" data-d="1" ${current === steps.length - 1 ? "disabled" : ""}>Próxima etapa</button></div></div>`;
    }
    bar.addEventListener("click", e => { const b = e.target.closest(".step"); if (b) selectStep([...bar.children].indexOf(b)); });
    bar.addEventListener("keydown", e => {
        if (e.key === "ArrowRight") { e.preventDefault(); selectStep(current + 1, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); selectStep(current - 1, true); }
    });
    detail.addEventListener("click", e => { const b = e.target.closest("button[data-d]"); if (b) selectStep(current + Number(b.dataset.d)); });
    selectStep(0);

    /* ---------- Abas ---------- */
    const tabs = [...document.querySelectorAll(".tabs .tab")];
    function openTab(t, focus) {
        tabs.forEach(x => {
            const on = x === t;
            x.setAttribute("aria-selected", on);
            x.tabIndex = on ? 0 : -1;
            document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
        });
        if (focus) t.focus();
    }
    tabs.forEach((t, i) => {
        t.addEventListener("click", () => openTab(t));
        t.addEventListener("keydown", e => {
            if (e.key === "ArrowRight") openTab(tabs[(i + 1) % tabs.length], true);
            if (e.key === "ArrowLeft") openTab(tabs[(i - 1 + tabs.length) % tabs.length], true);
        });
    });

    /* ---------- Avaliações ---------- */
    const form = document.getElementById("feedbackForm");
    const statusEl = document.getElementById("fbStatus");
    const sendBtn = document.getElementById("fbSend");
    const notas = ["Excelente", "Bom", "Regular"];

    function when(ts) {
        if (!ts) return "";
        const d = new Date(ts);
        return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
    }

    function render(rows, mode) {
        rows = rows.filter(r => notas.includes(r.nota)).sort((a, b) => (b.ts || 0) - (a.ts || 0));
        document.getElementById("fbCount").innerHTML = `${rows.length}<small>${rows.length === 1 ? "avaliação" : "avaliações"}</small>`;
        const total = rows.length || 1;
        document.getElementById("fbBars").innerHTML = notas.map(n => {
            const c = rows.filter(r => r.nota === n).length;
            const pct = Math.round((c / total) * 100);
            return `<div class="bar-row"><span>${n}</span><div class="bar-track"><div class="bar-fill" style="width:${rows.length ? pct : 0}%"></div></div><span class="num">${c}</span></div>`;
        }).join("");

        const withText = rows.filter(r => (r.comentario || "").trim());
        const wall = document.getElementById("fbWall");
        if (!rows.length) {
            wall.innerHTML = `<p class="empty">Ainda não há avaliações. Seja a primeira pessoa a deixar a sua.</p>`;
        } else if (!withText.length) {
            wall.innerHTML = `<p class="empty">As avaliações enviadas ainda não têm comentários escritos.</p>`;
        } else {
            wall.innerHTML = withText.slice(0, 30).map(r => `
                <article class="quote">
                    <p>${esc(r.comentario)}</p>
                    <div class="meta"><span class="pill ${esc(r.nota)}">${esc(r.nota)}</span><span>${esc(r.nome || "Anônimo")}</span><span>${esc(r.perfil || "")}</span><span>${when(r.ts)}</span></div>
                </article>`).join("");
        }
        if (mode === "local") {
            document.getElementById("fbNote").textContent = "Nesta cópia do site, as avaliações ficam guardadas só neste navegador. Na versão publicada, elas aparecem para todos.";
        }
    }

    Store.watch("feedback", render, () => {
        document.getElementById("fbWall").innerHTML = `<p class="empty">Não foi possível carregar as avaliações agora. Recarregue a página para tentar de novo.</p>`;
    });

    Store.getMine("feedback").then(mine => {
        if (!mine) return;
        form.nome.value = mine.nome || "";
        form.perfil.value = mine.perfil || form.perfil.value;
        const r = form.querySelector(`input[name=nota][value="${mine.nota}"]`); if (r) r.checked = true;
        form.comentario.value = mine.comentario || "";
        sendBtn.textContent = "Atualizar avaliação";
    });

    form.addEventListener("submit", async e => {
        e.preventDefault();
        sendBtn.disabled = true;
        statusEl.className = "status"; statusEl.textContent = "Enviando…";
        const data = {
            nome: form.nome.value.trim().slice(0, 40),
            perfil: form.perfil.value,
            nota: form.querySelector("input[name=nota]:checked").value,
            comentario: form.comentario.value.trim().slice(0, 500),
            ts: Date.now()
        };
        try {
            await Store.saveMine("feedback", data);
            statusEl.className = "status ok"; statusEl.textContent = "Avaliação enviada. Obrigado!";
            sendBtn.textContent = "Atualizar avaliação";
        } catch (err) {
            statusEl.className = "status bad"; statusEl.textContent = "A avaliação não foi enviada. Verifique se você está conectado e tente de novo.";
        }
        sendBtn.disabled = false;
    });
}
