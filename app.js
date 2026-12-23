(function () {
  "use strict";
  const L = window.HattrickLogic;
  const KEY = "mi-hattrick-v1";
  const empty = () => ({ snapshot: null, clubStatus: null, scouts: [], plans: [], routes: [], deals: [], rivals: [], steps: [], matches: [] });
  let state = read();
  let routeDraft = [];
  const $ = id => document.getElementById(id);
  const number = value => new Intl.NumberFormat("es").format(Number(value) || 0);
  const dateLabel = value => value && L.dateOnly(value) ? new Intl.DateTimeFormat("es", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(L.dateOnly(value)) : "Sin fecha";
  const localToday = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };

  function read() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "null");
      if (parsed && typeof parsed === "object") return { ...empty(), ...parsed, scouts: Array.isArray(parsed.scouts) ? parsed.scouts : [], plans: Array.isArray(parsed.plans) ? parsed.plans : [], routes: Array.isArray(parsed.routes) ? parsed.routes : [], deals: Array.isArray(parsed.deals) ? parsed.deals : [], rivals: Array.isArray(parsed.rivals) ? parsed.rivals : [], steps: Array.isArray(parsed.steps) ? parsed.steps : [], matches: Array.isArray(parsed.matches) ? parsed.matches : [] };
    } catch (_) {}
    return empty();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (_) { show("backup-status", "No se pudo guardar. Descarga una copia y revisa el espacio del navegador.", true); return false; }
  }
  function show(id, message, error = false) { const target = $(id); target.textContent = message; target.classList.toggle("error", error); }
  function node(tag, className, content) { const element = document.createElement(tag); if (className) element.className = className; if (content !== undefined) element.textContent = String(content); return element; }
  function clear(target, message) { target.replaceChildren(); if (message) target.append(node("p", "empty", message)); }
  function field(form, name) { return form.elements.namedItem(name).value.trim(); }
  function uid() { return crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random(); }
  function removeButton(collection, id) {
    const button = node("button", "danger", "Eliminar");
    button.type = "button";
    button.addEventListener("click", () => {
      if (!confirm("¿Eliminar este registro?")) return;
      state[collection] = state[collection].filter(item => item.id !== id);
      save(); render();
    });
    return button;
  }
  function pair(card, label, value) { const dl = card.querySelector("dl") || card.appendChild(node("dl")); dl.append(node("dt", "", label), node("dd", "", value)); }
  function view(name) {
    document.querySelectorAll(".view").forEach(item => item.classList.toggle("active", item.id === name));
    document.querySelectorAll(".nav button").forEach(item => item.classList.toggle("active", item.dataset.view === name));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => view(button.dataset.view)));
  document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => view(button.dataset.go)));

  function renderHome() {
    const snapshot = state.snapshot;
    $("metric-date").textContent = snapshot ? dateLabel(snapshot.date) : "Sin datos";
    $("metric-team").textContent = snapshot?.team || "Importa un HRF para comenzar";
    $("metric-players").textContent = number(snapshot?.players?.length);
    $("metric-youth").textContent = number(snapshot?.youth?.length);
    $("metric-profit").textContent = number(state.deals.reduce((sum, item) => sum + L.netResult(item.buy, item.sell, item.fees, item.other), 0));
    const youthBox = $("home-youth"); clear(youthBox, snapshot?.youth?.length ? "" : "Importa un respaldo para ver la academia.");
    (snapshot?.youth || []).slice().sort((a, b) => (a.canBePromotedIn ?? Infinity) - (b.canBePromotedIn ?? Infinity)).slice(0, 4).forEach(item => {
      const row = node("div", "mini-row"); row.append(node("strong", "", item.name), node("span", "", Number.isFinite(item.canBePromotedIn) ? dateLabel(L.addDays(snapshot.date, item.canBePromotedIn)) : "Sin fecha")); youthBox.append(row);
    });
    const plansBox = $("home-training"); clear(plansBox, state.plans.length ? "" : "Añade un plan para ver su avance estimado.");
    state.plans.slice(-4).reverse().forEach(item => { const row = node("div", "mini-row"); row.append(node("strong", "", item.name), node("span", "", item.estimate === null ? "Sin minutos" : item.estimate + " semanas")); plansBox.append(row); });
  }
  function renderClub() {
    const snapshot = state.snapshot;
    const status = state.clubStatus;
    $("club-hrf-date").textContent = snapshot ? dateLabel(snapshot.date) : "Sin datos";
    $("club-hrf-players").textContent = number(snapshot?.players?.length);
    $("club-hrf-youth").textContent = number(snapshot?.youth?.length);
    $("club-manual-date").textContent = status?.date ? dateLabel(status.date) : "Sin datos";
    const box = $("club-status"); clear(box, status ? "" : "Todavía no has anotado el estado actual.");
    if (!status) return;
    const rows = [
      ["Fecha", dateLabel(status.date)], ["Posición en liga", status.position],
      ["Jugadores", status.players], ["Juveniles", status.youth],
      ["Espíritu", status.spirit], ["Confianza", status.confidence],
      ["Entrenamiento", status.training], ["Entreno principal", status.trainingPercent === null ? null : status.trainingPercent + " %"],
      ["Condición", status.staminaPercent === null ? null : status.staminaPercent + " %"],
      ["Intensidad", status.intensityPercent === null ? null : status.intensityPercent + " %"]
    ];
    rows.filter(([, value]) => value !== null && value !== "" && value !== undefined).forEach(([label, value]) => {
      const row = node("div", "mini-row"); row.append(node("strong", "", label), node("span", "", value)); box.append(row);
    });
  }
  function renderPlayers() {
    const snapshot = state.snapshot;
    $("roster-source").textContent = snapshot ? "Respaldo: " + dateLabel(snapshot.date) : "Sin respaldo";
    const target = $("player-list");
    const query = $("player-search").value.toLocaleLowerCase();
    const list = (snapshot?.players || []).filter(item => (item.name + " " + item.specialty).toLocaleLowerCase().includes(query)).sort((a, b) => a.name.localeCompare(b.name));
    clear(target, snapshot ? "No hay jugadores que coincidan." : "Importa un HRF para ver tu plantilla.");
    if (list.length) target.replaceChildren();
    list.forEach(item => {
      const card = node("article", "data-card"); card.append(node("h3", "", item.name), node("p", "muted", item.specialty || "Sin especialidad registrada"));
      pair(card, "Edad en el respaldo", Number.isFinite(item.age) ? item.age + " años " + item.ageDays + " días" : "Sin dato");
      pair(card, "Salario", number(item.salary));
      pair(card, "Forma", Number.isFinite(item.form) ? item.form : "—");
      pair(card, "Condición", Number.isFinite(item.stamina) ? item.stamina : "—");
      if (item.skills?.length) card.append(node("p", "note", item.skills.map(skill => skill.name + " " + skill.level).join(" · ")));
      target.append(card);
    });
    const datalist = $("roster-names"); datalist.replaceChildren();
    (snapshot?.players || []).forEach(item => { const option = document.createElement("option"); option.value = item.name; datalist.append(option); });
  }
  function renderYouth() {
    const snapshot = state.snapshot;
    $("youth-source").textContent = snapshot ? "Respaldo: " + dateLabel(snapshot.date) : "Sin respaldo";
    const target = $("youth-list"); clear(target, snapshot ? "Este respaldo no contiene juveniles." : "Importa un HRF para ver juveniles.");
    if (snapshot?.youth?.length) target.replaceChildren();
    (snapshot?.youth || []).slice().sort((a, b) => (a.canBePromotedIn ?? Infinity) - (b.canBePromotedIn ?? Infinity)).forEach(item => {
      const card = node("article", "data-card"); card.append(node("h3", "", item.name), node("p", "muted", item.age + " años " + item.ageDays + " días al " + dateLabel(snapshot.date)));
      pair(card, "Promoción desde", Number.isFinite(item.canBePromotedIn) ? dateLabel(L.addDays(snapshot.date, item.canBePromotedIn)) : "Sin dato");
      const skills = item.skills.map(skill => skill.name + " " + (skill.current || "?") + (skill.max ? "/" + skill.max : "")).join(" · ");
      if (skills) card.append(node("p", "note", skills)); target.append(card);
    });
    const scouts = $("scout-list"); clear(scouts, state.scouts.length ? "" : "Todavía no has anotado candidatos.");
    state.scouts.slice().reverse().forEach(item => {
      const card = node("article", "data-card"); card.append(node("h3", "", item.name), node("p", "muted", item.age + " años " + item.ageDays + " días"));
      pair(card, "Estrellas", item.stars || "—"); pair(card, "Especialidad", item.specialty || "—");
      if (item.note) card.append(node("p", "note", item.note));
      card.append(removeButton("scouts", item.id)); scouts.append(card);
    });
  }
  function renderTraining() {
    const target = $("training-list"); clear(target, state.plans.length ? "" : "Todavía no hay planes de entrenamiento.");
    state.plans.slice().reverse().forEach(item => {
      const card = node("article", "data-card"); card.append(node("h3", "", item.name), node("p", "muted", item.skill + " · " + item.current + " → " + item.target));
      pair(card, "Minutos efectivos", item.effective + "/90");
      pair(card, "Plazo estimado", item.estimate === null ? "Sin minutos" : item.estimate + " semanas");
      if (item.excess) card.append(node("p", "note", item.excess + " minutos superan el máximo semanal."));
      card.append(removeButton("plans", item.id)); target.append(card);
    });
  }
  function renderRouteDraft() {
    const target = $("route-draft"); clear(target, routeDraft.length ? "" : "Añade una etapa para ver la ruta.");
    const start = $("route-meta").querySelector('[name="start"]').value;
    const result = L.trainingRoute(start, routeDraft);
    routeDraft.forEach((phase, index) => {
      const row = node("div", "mini-row");
      const metric = L.trainingPhase(phase.weeks, phase.minutes, phase.weeksPerLevel, phase.slots);
      row.append(node("strong", "", (index + 1) + ". " + phase.skill + " · " + phase.weeks + " semanas"), node("span", "", "+" + metric.levelGain.toFixed(2) + " niveles · " + phase.slots + " cupos"));
      const remove = node("button", "danger", "Quitar"); remove.type = "button";
      remove.addEventListener("click", () => { routeDraft.splice(index, 1); renderRouteDraft(); });
      const wrapper = node("div"); wrapper.append(row);
      if (phase.note) wrapper.append(node("p", "note", phase.note));
      wrapper.append(remove); target.append(wrapper);
    });
    if (result) target.append(node("p", "note", "Total: " + result.totalWeeks + " semanas · " + result.slotWeeks + " cupos-semana · termina el " + dateLabel(result.endDate) + "."));
  }
  function renderRoutes() {
    const target = $("route-list"); clear(target, state.routes.length ? "" : "Todavía no hay rutas guardadas.");
    state.routes.slice().reverse().forEach(item => {
      const result = L.trainingRoute(item.start, item.phases);
      if (!result) return;
      const card = node("article", "data-card"); card.append(node("h3", "", item.name), node("p", "muted", dateLabel(item.start) + " → " + dateLabel(result.endDate)));
      pair(card, "Duración", result.totalWeeks + " semanas"); pair(card, "Cupos-semana", result.slotWeeks);
      item.phases.forEach((phase, index) => card.append(node("p", "note", (index + 1) + ". " + phase.skill + ": " + phase.weeks + " sem · " + phase.minutes + "/90 min · " + phase.slots + " cupos · +" + result.steps[index].levelGain.toFixed(2) + " niveles teóricos")));
      card.append(removeButton("routes", item.id)); target.append(card);
    });
  }
  function renderDeals() {
    const sum = name => state.deals.reduce((total, item) => total + Number(item[name] || 0), 0);
    $("sum-buy").textContent = number(sum("buy")); $("sum-sell").textContent = number(sum("sell"));
    $("sum-costs").textContent = number(sum("fees") + sum("other"));
    $("sum-net").textContent = number(sum("sell") - sum("buy") - sum("fees") - sum("other"));
    const target = $("deal-list"); clear(target, state.deals.length ? "" : "Todavía no hay operaciones.");
    state.deals.slice().reverse().forEach(item => {
      const card = node("article", "data-card"); card.append(node("h3", "", item.name));
      pair(card, "Compra", number(item.buy)); pair(card, "Venta", number(item.sell));
      pair(card, "Costos", number(item.fees + item.other)); pair(card, "Resultado", number(L.netResult(item.buy, item.sell, item.fees, item.other)));
      card.append(removeButton("deals", item.id)); target.append(card);
    });
  }
  function renderSteps() {
    const target = $("step-list"); clear(target, state.steps.length ? "" : "Todavía no hay evaluaciones de step trading.");
    state.steps.slice().reverse().forEach(item => {
      const result = L.stepTrade(item.buy, item.sell, item.fees, item.salary, item.weeks, item.budget);
      if (!result) return;
      const card = node("article", "data-card"); card.append(node("h3", "", item.name || "Perfil sin nombre"));
      pair(card, "Coste estimado", number(result.cost)); pair(card, "Beneficio neto", number(result.net));
      pair(card, "Rentabilidad", result.roi === null ? "—" : result.roi.toFixed(1) + " %");
      pair(card, "Presupuesto", result.withinBudget ? "Dentro del límite" : "Supera el límite");
      card.append(removeButton("steps", item.id)); target.append(card);
    });
  }
  function renderMatches() {
    const target = $("match-list"); clear(target, state.matches.length ? "" : "Todavía no hay escenarios guardados.");
    state.matches.slice().reverse().forEach(item => {
      const result = item.result;
      const card = node("article", "data-card"); card.append(node("h3", "", item.name || "Escenario de partido"));
      pair(card, "Victoria local", result.homePct.toFixed(1) + " %"); pair(card, "Empate", result.drawPct.toFixed(1) + " %");
      pair(card, "Victoria visitante", result.awayPct.toFixed(1) + " %");
      pair(card, "Goles medios", result.homeMean.toFixed(2) + " – " + result.awayMean.toFixed(2));
      pair(card, "Simulaciones", number(result.runs)); card.append(removeButton("matches", item.id)); target.append(card);
    });
  }
  function renderRivals() {
    const target = $("rival-list"); clear(target, state.rivals.length ? "" : "Todavía no hay rivales analizados.");
    state.rivals.slice().reverse().forEach(item => {
      const card = node("article", "data-card");
      card.append(node("h3", "", item.name), node("p", "muted", dateLabel(item.date) + (item.formation ? " · " + item.formation : "")));
      const diff = L.compareSectors(item.own, item.rival);
      if (diff) {
        const signed = value => (value > 0 ? "+" : "") + new Intl.NumberFormat("es", { maximumFractionDigits: 2 }).format(value);
        pair(card, "Medio campo", signed(diff.midfield));
        ["Izquierda", "Centro", "Derecha"].forEach((lane, index) => pair(card, "Nuestro ataque " + lane.toLowerCase(), signed(diff.attacks[index])));
        ["Derecha", "Centro", "Izquierda"].forEach((lane, index) => pair(card, "Nuestra defensa " + lane.toLowerCase(), signed(diff.defenses[index])));
      }
      if (item.note) card.append(node("p", "note", item.note));
      card.append(removeButton("rivals", item.id)); target.append(card);
    });
  }
  function render() { renderHome(); renderClub(); renderPlayers(); renderYouth(); renderTraining(); renderRouteDraft(); renderRoutes(); renderRivals(); renderDeals(); renderSteps(); renderMatches(); }

  $("player-search").addEventListener("input", renderPlayers);
  $("promotion-form").elements.namedItem("asof").value = localToday();
  $("club-form").elements.namedItem("date").value = localToday();
  $("club-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const optionalNumber = name => field(form, name) === "" ? null : Number(field(form, name));
    const date = field(form, "date");
    if (!L.dateOnly(date)) { show("club-result", "Revisa la fecha.", true); return; }
    state.clubStatus = {
      date, position: optionalNumber("position"), players: optionalNumber("players"), youth: optionalNumber("youth"),
      spirit: field(form, "spirit"), confidence: field(form, "confidence"), training: field(form, "training"),
      trainingPercent: optionalNumber("trainingPercent"), staminaPercent: optionalNumber("staminaPercent"), intensityPercent: optionalNumber("intensityPercent")
    };
    save(); render(); show("club-result", "Estado guardado con fecha " + dateLabel(date) + ".");
  });
  $("promotion-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const result = L.promotion(field(form, "years"), field(form, "days"), field(form, "arrival"), field(form, "asof"));
    show("promotion-result", result ? "Promoción posible desde " + dateLabel(result.date) + " (" + result.remaining + " días desde la fecha indicada)." : "Revisa la edad y las fechas.", !result);
  });
  $("scout-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const years = Number(field(form, "years")), days = Number(field(form, "days"));
    if (!L.promotion(years, days, "", localToday())) return;
    state.scouts.push({ id: uid(), name: field(form, "name"), age: years, ageDays: days, stars: field(form, "stars"), specialty: field(form, "specialty"), note: field(form, "note") });
    save(); form.reset(); render();
  });
  $("training-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const minutes = L.trainingMinutes(field(form, "league"), field(form, "other"));
    const estimate = minutes?.effective ? L.trainingEstimate(field(form, "current"), field(form, "target"), field(form, "weeks"), minutes.effective) : null;
    if (!minutes || (minutes.effective && estimate === null)) { show("training-result", "Revisa niveles y minutos.", true); return; }
    state.plans.push({ id: uid(), name: field(form, "name"), skill: field(form, "skill"), current: Number(field(form, "current")), target: Number(field(form, "target")), weeks: Number(field(form, "weeks")), effective: minutes.effective, excess: minutes.excess, estimate });
    save(); render(); show("training-result", estimate === null ? "Plan guardado. Añade minutos para estimar el plazo." : "Plan guardado: " + estimate + " semanas estimadas.");
    form.reset();
  });
  $("sublevel-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const result = L.sublevelDistance(field(form, "current"), field(form, "target"));
    const factor = L.ageFactor(field(form, "age"));
    if (!result || factor === null) { show("sublevel-result", "Revisa los niveles y la edad.", true); return; }
    show("sublevel-result", "Faltan " + result.remaining.toFixed(2) + " niveles para la meta y " + result.nextVisible.toFixed(2) + " para el próximo nivel visible. Factor teórico de edad: " + factor.toFixed(4) + ".");
  });
  $("tsi-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const result = L.estimateSublevelFromTsi(field(form, "observed"), field(form, "low"), field(form, "high"), field(form, "tolerance"));
    if (!result) { show("tsi-result", "Revisa los TSI: el valor de 0.9 debe ser mayor que el de 0.", true); return; }
    if (!result.fits) {
      show("tsi-result", "No encaja con esta referencia: " + (result.estimate === undefined ? "el TSI observado queda fuera del intervalo de referencia." : "la diferencia supera la tolerancia elegida."), true);
      return;
    }
    show("tsi-result", "Subnivel aproximado: 0." + result.estimate + " · TSI estimado " + number(result.predicted) + " · diferencia " + (result.difference >= 0 ? "+" : "") + number(Math.round(result.difference)) + ". Esta cifra depende de que las dos referencias se hayan calculado con el mismo perfil.");
  });
  $("step-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const item = { id: uid(), name: field(form, "name"), buy: Number(field(form, "buy")), sell: Number(field(form, "sell")), fees: Number(field(form, "fees")), salary: Number(field(form, "salary")), weeks: Number(field(form, "weeks")), budget: Number(field(form, "budget")) };
    const result = L.stepTrade(item.buy, item.sell, item.fees, item.salary, item.weeks, item.budget);
    if (!result) { show("step-result", "Revisa los importes y la duración.", true); return; }
    state.steps.push(item); save(); render();
    show("step-result", (result.withinBudget ? "Dentro del presupuesto. " : "Supera el presupuesto. ") + "Beneficio neto previsto: " + number(result.net) + (result.roi === null ? "." : " · rentabilidad: " + result.roi.toFixed(1) + " %.") + " El precio de venta es una hipótesis.");
    form.reset(); form.elements.namedItem("budget").value = "1000000";
  });
  $("match-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const team = prefix => ({ mid: field(form, prefix + "Mid"), leftAttack: field(form, prefix + "AL"), centerAttack: field(form, prefix + "AC"), rightAttack: field(form, prefix + "AR"), leftDefense: field(form, prefix + "DL"), centerDefense: field(form, prefix + "DC"), rightDefense: field(form, prefix + "DR") });
    const home = team("home"), away = team("away"), result = L.simulateMatch(home, away, field(form, "runs"), field(form, "home") === "true");
    if (!result) { show("match-result", "Revisa las calificaciones y el número de simulaciones.", true); return; }
    const name = field(form, "name") || "Escenario de partido";
    state.matches.push({ id: uid(), name, home, away, result, homeAdvantage: field(form, "home") === "true" }); save(); renderMatches();
    show("match-result", "Simulación completada con " + number(result.runs) + " partidos.");
    const detail = $("match-detail"); detail.replaceChildren();
    const metrics = [["Victoria local", result.homePct], ["Empate", result.drawPct], ["Victoria visitante", result.awayPct]];
    metrics.forEach(([label, value]) => {
      const block = node("div", "probability"); block.append(node("strong", "", value.toFixed(1) + " %"), node("span", "", label));
      const track = node("div", "probability-track"), fill = node("span", ""); fill.style.width = Math.max(0, Math.min(100, value)) + "%"; track.append(fill); block.append(track); detail.append(block);
    });
    detail.append(node("p", "muted", "Goles medios del modelo: " + result.homeMean.toFixed(2) + " – " + result.awayMean.toFixed(2) + ". Las probabilidades fluctúan entre ejecuciones y no representan el motor oficial."));
  });
  $("route-meta").querySelector('[name="start"]').value = localToday();
  $("route-meta").querySelector('[name="start"]').addEventListener("change", renderRouteDraft);
  $("phase-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const phase = { skill: field(form, "skill"), weeks: Number(field(form, "weeks")), minutes: Number(field(form, "minutes")), weeksPerLevel: Number(field(form, "weeksPerLevel")), slots: Number(field(form, "slots")), note: field(form, "note") };
    if (!L.trainingPhase(phase.weeks, phase.minutes, phase.weeksPerLevel, phase.slots)) { show("phase-result", "Revisa los valores de la etapa.", true); return; }
    routeDraft.push(phase); renderRouteDraft(); show("phase-result", "Etapa añadida a la ruta."); form.reset();
  });
  $("save-route").addEventListener("click", () => {
    const meta = $("route-meta"); const name = meta.querySelector('[name="name"]').value.trim(), start = meta.querySelector('[name="start"]').value;
    if (!name || !L.trainingRoute(start, routeDraft)) { show("route-result", "Escribe un nombre, una fecha válida y añade al menos una etapa.", true); return; }
    state.routes.push({ id: uid(), name, start, phases: routeDraft.map(phase => ({ ...phase })) });
    routeDraft = []; save(); render(); show("route-result", "Ruta guardada.");
    meta.querySelector('[name="name"]').value = ""; meta.querySelector('[name="start"]').value = localToday();
  });
  $("rival-form").elements.namedItem("date").value = localToday();
  $("rival-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const team = prefix => ({
      mid: field(form, prefix + "Mid"), leftAttack: field(form, prefix + "AL"), centerAttack: field(form, prefix + "AC"), rightAttack: field(form, prefix + "AR"),
      leftDefense: field(form, prefix + "DL"), centerDefense: field(form, prefix + "DC"), rightDefense: field(form, prefix + "DR")
    });
    const own = team("own"), rival = team("rival");
    if (!L.dateOnly(field(form, "date")) || !L.compareSectors(own, rival)) { show("rival-result", "Revisa la fecha y las calificaciones.", true); return; }
    state.rivals.push({ id: uid(), name: field(form, "name"), date: field(form, "date"), formation: field(form, "formation"), note: field(form, "note"), own, rival });
    save(); render(); show("rival-result", "Análisis guardado. Los valores positivos muestran ventaja en ese sector.");
    form.reset(); form.elements.namedItem("date").value = localToday();
  });
  $("deal-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const buy = Number(field(form, "buy")), sell = Number(field(form, "sell")), fees = Number(field(form, "fees")), other = Number(field(form, "other"));
    const net = L.netResult(buy, sell, fees, other);
    if (net === null) { show("deal-result", "Revisa los importes.", true); return; }
    state.deals.push({ id: uid(), name: field(form, "name"), buy, sell, fees, other });
    save(); render(); show("deal-result", "Operación guardada. Resultado neto: " + number(net)); form.reset();
  });
  $("slot-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const result = L.tradingPerSlot(field(form, "buy"), field(form, "sell"), field(form, "fees"), field(form, "salary"), field(form, "weeks"), field(form, "slots"));
    if (!result) { show("slot-result", "Revisa los importes, semanas y plazas.", true); return; }
    show("slot-result", "Beneficio neto: " + number(result.net) + ". Por plaza y semana: " + new Intl.NumberFormat("es", { maximumFractionDigits: 2 }).format(result.perSlotWeek) + ".");
  });
  $("stadium-form").addEventListener("submit", event => {
    event.preventDefault(); const form = event.currentTarget;
    const raw = field(form, "attendances");
    const parts = raw.split(/[,;\n]+/).map(value => value.trim());
    const result = parts.every(value => /^\d+$/.test(value)) ? L.stadiumOccupancy(field(form, "capacity"), parts) : null;
    if (!result) { show("stadium-result", "Usa asistencias enteras, separadas por comas y no mayores que la capacidad.", true); return; }
    show("stadium-result", "Media: " + new Intl.NumberFormat("es", { maximumFractionDigits: 1 }).format(result.average) + " espectadores. Ocupación: " + result.percent.toFixed(2) + " %.");
  });
  $("hrf-file").addEventListener("change", async event => {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      const snapshot = L.parseHrf(await file.text());
      state.snapshot = snapshot; save(); render();
      show("import-status", "Importado: " + snapshot.team + " · " + dateLabel(snapshot.date) + " · " + snapshot.players.length + " jugadores · " + snapshot.youth.length + " juveniles.");
    } catch (error) { show("import-status", error.message || "No se pudo leer el archivo.", true); }
    event.target.value = "";
  });
  $("export-data").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), anchor = document.createElement("a");
    anchor.href = url; anchor.download = "mi-hattrick-" + localToday() + ".json"; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); show("backup-status", "Copia descargada.");
  });
  $("json-file").addEventListener("change", async event => {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      if (file.size > 10_000_000) throw new Error("La copia es demasiado grande.");
      const parsed = JSON.parse(await file.text());
      if (parsed.version !== 1 || !parsed.data || !Array.isArray(parsed.data.scouts) || !Array.isArray(parsed.data.plans) || !Array.isArray(parsed.data.deals)) throw new Error("Esta copia no tiene el formato esperado.");
      state = { ...empty(), ...parsed.data, routes: Array.isArray(parsed.data.routes) ? parsed.data.routes : [], rivals: Array.isArray(parsed.data.rivals) ? parsed.data.rivals : [], steps: Array.isArray(parsed.data.steps) ? parsed.data.steps : [], matches: Array.isArray(parsed.data.matches) ? parsed.data.matches : [] }; save(); render(); show("backup-status", "Copia restaurada.");
    } catch (error) { show("backup-status", error.message || "No se pudo restaurar la copia.", true); }
    event.target.value = "";
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  render();
})();
