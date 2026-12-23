(function (root) {
  "use strict";

  const MS_DAY = 86400000;
  const HT_YEAR = 112;

  function dateOnly(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return null;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
  }

  function addDays(value, days) {
    const date = dateOnly(value);
    if (!date || !Number.isInteger(Number(days))) return null;
    return new Date(date.getTime() + Number(days) * MS_DAY).toISOString().slice(0, 10);
  }

  function daysBetween(start, end) {
    const a = dateOnly(start);
    const b = dateOnly(end);
    return a && b ? Math.round((b - a) / MS_DAY) : null;
  }

  function promotion(ageYears, ageDays, arrivalDate, asOfDate) {
    const years = Number(ageYears);
    const days = Number(ageDays);
    if (!Number.isInteger(years) || years < 0 || !Number.isInteger(days) || days < 0 || days >= HT_YEAR || !dateOnly(asOfDate)) return null;
    const until17 = Math.max(0, (17 - years) * HT_YEAR - days);
    const academyDays = arrivalDate ? daysBetween(arrivalDate, asOfDate) : null;
    if (arrivalDate && academyDays === null) return null;
    const untilAcademy = academyDays === null ? null : Math.max(0, HT_YEAR - academyDays);
    const remaining = untilAcademy === null ? until17 : Math.max(until17, untilAcademy);
    return { remaining, date: addDays(asOfDate, remaining), until17, untilAcademy };
  }

  function trainingMinutes(first, second) {
    const a = Number(first);
    const b = Number(second);
    if (![a, b].every(Number.isFinite) || a < 0 || b < 0) return null;
    return { total: a + b, effective: Math.min(90, a + b), unused: Math.max(0, 90 - a - b), excess: Math.max(0, a + b - 90) };
  }

  function trainingEstimate(current, target, weeksPerLevel, effectiveMinutes) {
    const values = [current, target, weeksPerLevel, effectiveMinutes].map(Number);
    if (!values.every(Number.isFinite) || values[0] < 0 || values[1] < values[0] || values[2] <= 0 || values[3] <= 0 || values[3] > 90) return null;
    return Math.ceil((values[1] - values[0]) * values[2] * 90 / values[3]);
  }

  function trainingPhase(weeks, minutes, weeksPerLevel, slots) {
    const values = [weeks, minutes, weeksPerLevel, slots].map(Number);
    if (!values.every(Number.isFinite) || values.some(v => v <= 0) || !Number.isInteger(values[0]) || !Number.isInteger(values[3]) || values[1] > 90 || values[3] > 16) return null;
    return {
      levelGain: values[0] * values[1] / 90 / values[2],
      slotWeeks: values[0] * values[3],
      fullSlotWeeks: values[0] * values[3] * values[1] / 90
    };
  }

  function trainingRoute(startDate, phases) {
    if (!dateOnly(startDate) || !Array.isArray(phases) || !phases.length) return null;
    let totalWeeks = 0, slotWeeks = 0, fullSlotWeeks = 0;
    const steps = [];
    for (const phase of phases) {
      const result = trainingPhase(phase.weeks, phase.minutes, phase.weeksPerLevel, phase.slots);
      if (!result) return null;
      totalWeeks += Number(phase.weeks);
      slotWeeks += result.slotWeeks;
      fullSlotWeeks += result.fullSlotWeeks;
      steps.push({ ...result, endDate: addDays(startDate, Math.round(totalWeeks * 7)) });
    }
    return { totalWeeks, slotWeeks, fullSlotWeeks, endDate: addDays(startDate, Math.round(totalWeeks * 7)), steps };
  }

  function sublevelDistance(current, target) {
    const a = Number(current), b = Number(target);
    if (![a, b].every(Number.isFinite) || a < 0 || b <= a || b > 30) return null;
    return { remaining: Number((b - a).toFixed(4)), nextVisible: Number((Math.floor(a) + 1 - a).toFixed(4)) };
  }

  function estimateSublevelFromTsi(observed, low, high, tolerance = 100) {
    const values = [observed, low, high, tolerance].map(Number);
    if (!values.every(Number.isFinite) || values[0] < 0 || values[1] < 0 || values[2] <= values[1] || values[3] < 0) return null;
    const raw = 9 * (values[0] - values[1]) / (values[2] - values[1]);
    if (raw < -0.5 || raw > 9.5) return { fits: false, raw, tolerance: values[3] };
    const tenth = Math.max(0, Math.min(9, Math.round(raw)));
    const predicted = values[1] + (values[2] - values[1]) * tenth / 9;
    return { fits: Math.abs(values[0] - predicted) <= values[3], estimate: tenth, predicted, difference: values[0] - predicted, tolerance: values[3] };
  }

  function ageFactor(age) {
    const value = Number(age);
    return Number.isInteger(value) && value >= 17 && value <= 50 ? 54 / (value + 37) : null;
  }

  function tradingPerSlot(buy, sell, fees, weeklySalary, weeks, slots) {
    const values = [buy, sell, fees, weeklySalary, weeks, slots].map(Number);
    if (!values.every(Number.isFinite) || values.slice(0, 4).some(v => v < 0) || values[4] <= 0 || values[5] <= 0) return null;
    const net = values[1] - values[0] - values[2] - values[3] * values[4];
    return { net, perSlotWeek: net / values[4] / values[5] };
  }

  function stepTrade(buy, sell, fees, weeklySalary, weeks, budget) {
    const values = [buy, sell, fees, weeklySalary, weeks, budget].map(Number);
    if (!values.every(Number.isFinite) || values.slice(0, 4).some(v => v < 0) || values[4] <= 0 || values[5] < 0) return null;
    const cost = values[0] + values[2] + values[3] * values[4];
    const net = values[1] - cost;
    return { cost, net, roi: cost ? 100 * net / cost : null, perWeek: net / values[4], withinBudget: values[0] <= values[5] };
  }

  function simulateMatch(home, away, runs = 5000, homeAdvantage = true) {
    const names = ["mid", "leftAttack", "centerAttack", "rightAttack", "leftDefense", "centerDefense", "rightDefense"];
    const valid = team => team && names.every(key => Number.isFinite(Number(team[key])) && Number(team[key]) >= 0 && Number(team[key]) <= 100);
    const count = Number(runs);
    if (!valid(home) || !valid(away) || !Number.isInteger(count) || count < 100 || count > 20000) return null;
    const power = value => Math.pow(Math.max(0.01, Number(value)), 1.25);
    let homeWins = 0, draws = 0, awayWins = 0, homeGoals = 0, awayGoals = 0;
    const rates = [0.3, 0.4, 0.3];
    const poisson = lambda => {
      const limit = Math.exp(-lambda);
      let product = 1, value = 0;
      do { value++; product *= Math.random(); } while (product > limit);
      return value - 1;
    };
    for (let i = 0; i < count; i++) {
      const homeMid = power(home.mid) * (homeAdvantage ? 1.035 : 1);
      const awayMid = power(away.mid);
      const possession = homeMid / (homeMid + awayMid);
      const homeAttempts = poisson(10 * possession);
      const awayAttempts = poisson(10 * (1 - possession));
      let hg = 0, ag = 0;
      for (let j = 0; j < homeAttempts; j++) {
        const lane = Math.random() < rates[0] ? 0 : Math.random() < 0.5714 ? 1 : 2;
        const attack = [home.leftAttack, home.centerAttack, home.rightAttack][lane];
        const defense = [away.rightDefense, away.centerDefense, away.leftDefense][lane];
        if (Math.random() < 0.45 * power(attack) / (power(attack) + power(defense))) hg++;
      }
      for (let j = 0; j < awayAttempts; j++) {
        const lane = Math.random() < rates[0] ? 0 : Math.random() < 0.5714 ? 1 : 2;
        const attack = [away.leftAttack, away.centerAttack, away.rightAttack][lane];
        const defense = [home.rightDefense, home.centerDefense, home.leftDefense][lane];
        if (Math.random() < 0.45 * power(attack) / (power(attack) + power(defense))) ag++;
      }
      homeGoals += hg; awayGoals += ag;
      if (hg > ag) homeWins++; else if (hg < ag) awayWins++; else draws++;
    }
    return { runs: count, homeWins, draws, awayWins, homeMean: homeGoals / count, awayMean: awayGoals / count, homePct: 100 * homeWins / count, drawPct: 100 * draws / count, awayPct: 100 * awayWins / count };
  }

  function stadiumOccupancy(capacity, attendances) {
    const seats = Number(capacity);
    const values = attendances.map(Number);
    if (!Number.isInteger(seats) || seats <= 0 || !values.length || !values.every(v => Number.isInteger(v) && v >= 0 && v <= seats)) return null;
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    return { average, percent: 100 * average / seats };
  }

  function netResult(buy, sell, fees = 0, other = 0) {
    const values = [buy, sell, fees, other].map(Number);
    if (!values.every(Number.isFinite) || values.some(v => v < 0)) return null;
    return values[1] - values[0] - values[2] - values[3];
  }

  function compareSectors(own, rival) {
    const names = ["mid", "leftAttack", "centerAttack", "rightAttack", "leftDefense", "centerDefense", "rightDefense"];
    if (![own, rival].every(team => team && names.every(name => Number.isFinite(Number(team[name])) && Number(team[name]) >= 0))) return null;
    const a = Object.fromEntries(names.map(name => [name, Number(own[name])]));
    const b = Object.fromEntries(names.map(name => [name, Number(rival[name])]));
    return {
      midfield: a.mid - b.mid,
      attacks: [a.leftAttack - b.rightDefense, a.centerAttack - b.centerDefense, a.rightAttack - b.leftDefense],
      defenses: [a.rightDefense - b.leftAttack, a.centerDefense - b.centerAttack, a.leftDefense - b.rightAttack]
    };
  }

  function parseHrf(text) {
    if (typeof text !== "string" || text.length > 5_000_000) throw new Error("El archivo HRF no es válido o es demasiado grande.");
    const sections = {};
    let current = null;
    for (const line of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
      const trimmed = line.trim();
      const heading = /^\[([^\]]+)\]$/.exec(trimmed);
      if (heading) {
        current = heading[1];
        sections[current] = {};
      } else if (current && trimmed && !trimmed.startsWith("#")) {
        const equal = line.indexOf("=");
        if (equal > 0) sections[current][line.slice(0, equal).trim()] = line.slice(equal + 1).trim();
      }
    }
    if (!sections.basics || !sections.basics.date) throw new Error("No se encontró un respaldo HRF de Hattrick Organizer.");
    const snapshotDate = sections.basics.date.slice(0, 10);
    if (!dateOnly(snapshotDate)) throw new Error("La fecha del respaldo no es válida.");
    const players = Object.entries(sections).filter(([key]) => /^player\d+$/i.test(key)).map(([key, p]) => ({
      id: key.replace(/\D/g, ""), name: p.name || [p.firstname, p.lastname].filter(Boolean).join(" "),
      age: Number(p.ald), ageDays: Number(p.agedays), specialty: p.specialityLabel || "",
      salary: Number(p.sal) || 0, form: Number(p.for), stamina: Number(p.uth),
      skills: [
        ["Portería", "mlv"], ["Defensa", "bac"], ["Jugadas", "spe"], ["Lateral", "ytt"],
        ["Pases", "fra"], ["Anotación", "mal"], ["Balón parado", "fas"]
      ].map(([name, key]) => ({ name, level: Number(p[key]) })).filter(skill => Number.isFinite(skill.level) && skill.level >= 0)
    }));
    const youth = Object.entries(sections).filter(([key]) => /^youthplayer\d+$/i.test(key)).map(([key, p]) => ({
      id: key.replace(/\D/g, ""), name: [p.FirstName, p.LastName].filter(Boolean).join(" "),
      age: Number(p.Age), ageDays: Number(p.AgeDays), arrivalDate: (p.ArrivalDate || "").slice(0, 10),
      canBePromotedIn: p.CanBePromotedIn === undefined ? null : Number(p.CanBePromotedIn),
      skills: ["Keeper", "Defender", "Playmaker", "Winger", "Passing", "Scorer", "SetPieces"]
        .map(key => ({ name: key, current: p[key + "Skill"], max: p[key + "SkillMax"] }))
        .filter(skill => skill.current || skill.max)
    }));
    return { version: 1, date: snapshotDate, team: sections.basics.teamName || "", season: sections.basics.season || "", players, youth };
  }

  const api = { HT_YEAR, dateOnly, addDays, daysBetween, promotion, trainingMinutes, trainingEstimate, trainingPhase, trainingRoute, sublevelDistance, estimateSublevelFromTsi, ageFactor, tradingPerSlot, stepTrade, simulateMatch, stadiumOccupancy, netResult, compareSectors, parseHrf };
  root.HattrickLogic = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
