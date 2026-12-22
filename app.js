(function () {
  "use strict";
  const L = window.HattrickLogic;
  const KEY = "mi-hattrick-v1";
  const empty = () => ({ snapshot: null, clubStatus: null, scouts: [], plans: [], deals: [] });
  let state = read();
  const $ = id => document.getElementById(id);
  const number = value => new Intl.NumberFormat("es").format(Number(value) || 0);
  const dateLabel = value => value && L.dateOnly(value) ? new Intl.DateTimeFormat("es", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(L.dateOnly(value)) : "Sin fecha";
  const localToday = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };

  function read() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "null");
      if (parsed && typeof parsed === "object") return { ...empty(), ...parsed, scouts: Array.isArray(parsed.scouts) ? parsed.scouts : [], plans: Array.isArray(parsed.plans) ? parsed.plans : [], deals: Array.isArray(parsed.deals) ? parsed.deals : [] };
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
  function render() { renderHome(); renderClub(); renderPlayers(); renderYouth(); renderTraining(); renderDeals(); }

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
      state = { ...empty(), ...parsed.data }; save(); render(); show("backup-status", "Copia restaurada.");
    } catch (error) { show("backup-status", error.message || "No se pudo restaurar la copia.", true); }
    event.target.value = "";
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  render();
})();
