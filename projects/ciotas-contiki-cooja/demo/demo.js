const find = (selector) => document.querySelector(selector);
const fields = Object.fromEntries(["workload", "shadow", "policy", "seed"].map(id => [id, find("#" + id)]));
const play = find("#play");
const step = find("#step");
const nodes = [...document.querySelectorAll("[data-node]")];
const outcomes = {
  LOCAL_SUCCESS: "Local success",
  SHADOW_SUCCESS: "Shadow success",
  SHADOW_TIMEOUT: "Shadow timed out",
  LOCAL_EXHAUSTED: "Local attempts exhausted",
};
const elapsed = new Intl.NumberFormat("en", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const time = (run) => elapsed.format(run.terminalUs / 1000000) + " s";
let runs = [];
let phases = [];
let phaseIndex = 0;
let timer;

function stop() {
  clearInterval(timer);
  timer = undefined;
  play.textContent = "Play";
}

function renderPhase() {
  const phase = phases[phaseIndex];
  const finished = phaseIndex === phases.length - 1;
  for (const node of nodes) node.classList.toggle("active", node.dataset.node === phase.node);
  find("#phase").textContent = (phaseIndex + 1) + " / " + phases.length + " · " + phase.label;
  step.disabled = finished;
  if (finished) stop();
  play.textContent = finished ? "Replay" : (timer ? "Pause" : "Play");
}

function next() {
  phaseIndex = Math.min(phaseIndex + 1, phases.length - 1);
  renderPhase();
}

function requestPhases(run) {
  const initial = run.resumed ? 2 : run.attempts;
  const sequence = [
    { node: "requester", label: "Requester starts a service request." },
    { node: "local", label: "Local attempts before fallback or completion: " + initial + "." },
  ];
  if (run.usedShadow) sequence.push({ node: "shadow", label: "The requester contacts the cloud shadow." });
  if (run.resumed) sequence.push({ node: "local", label: "After the shadow times out, the requester resumes local attempts: " + (run.attempts - initial) + "." });
  sequence.push({ node: "requester", label: outcomes[run.outcome] + " · " + time(run) + " · " + run.frames + " radio frames." });
  return sequence;
}

function showRun() {
  stop();
  const comparison = runs.filter(run => run.workload === fields.workload.value
    && run.shadow === fields.shadow.value && run.seed === fields.seed.value);
  const chosen = comparison.find(run => run.policy === fields.policy.value);
  find("#outcome").textContent = outcomes[chosen.outcome];
  find("#terminal").textContent = time(chosen);
  find("#frames").textContent = chosen.frames;
  find("#attempts").textContent = chosen.attempts;
  const body = find("#comparison");
  body.replaceChildren();
  for (const option of fields.policy.options) {
    const run = comparison.find(row => row.policy === option.value);
    const row = body.insertRow();
    row.classList.toggle("selected", run === chosen);
    const policy = document.createElement("th");
    policy.scope = "row";
    policy.textContent = option.label + (run === chosen ? " (selected)" : "");
    row.append(policy);
    for (const value of [outcomes[run.outcome], time(run), run.frames, run.attempts]) row.insertCell().textContent = value;
  }
  phases = requestPhases(chosen);
  phaseIndex = 0;
  renderPhase();
}

async function start() {
  const status = find("#load-status");
  try {
    const response = await fetch("runs.json");
    if (!response.ok) throw new Error("Cannot load recorded runs");
    runs = await response.json();
    if (runs.length !== 72) throw new Error("Incomplete dataset");
    showRun();
    find("#demo").hidden = false;
    status.hidden = true;
    for (const control of Object.values(fields)) control.addEventListener("change", showRun);
    step.addEventListener("click", () => { stop(); next(); });
    find("#reset").addEventListener("click", () => { stop(); phaseIndex = 0; renderPhase(); });
    play.addEventListener("click", () => {
      if (timer) stop();
      else {
        if (phaseIndex === phases.length - 1) phaseIndex = 0;
        timer = setInterval(next, 900);
      }
      renderPhase();
    });
  } catch {
    status.textContent = "The recorded runs could not be loaded. Reload to try again.";
  }
}

start();
