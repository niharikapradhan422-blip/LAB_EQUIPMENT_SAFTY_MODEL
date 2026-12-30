const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#f97316", "#8b5cf6", "#22c55e"];

const $ = (id) => document.getElementById(id);

const keyStatus = $("keyStatus");
const modelIdInput = $("modelId");
const versionInput = $("version");
const confSlider = $("confSlider");
const confValue = $("confValue");
const fileInput = $("fileInput");
const downloadBtn = $("downloadBtn");
const messageBar = $("messageBar");
const dropzone = $("dropzone");
const emptyState = $("emptyState");
const canvas = $("canvas");
const loader = $("loader");
const resultsBar = $("resultsBar");
const summaryText = $("summaryText");
const detectionChips = $("detectionChips");
const toggleJsonBtn = $("toggleJsonBtn");
const jsonBox = $("jsonBox");

let currentImage = null;
let currentResult = null;
let currentName = "image";
const classColors = new Map();

function getColor(label) {
  if (!classColors.has(label)) {
    classColors.set(label, COLORS[classColors.size % COLORS.length]);
  }
  return classColors.get(label);
}

function showMessage(text, isWarn = false) {
  messageBar.textContent = text;
  messageBar.classList.toggle("warn", isWarn);
  messageBar.classList.remove("hidden");
}

function hideMessage() {
  messageBar.classList.add("hidden");
}

async function init() {
  const res = await fetch("/api/config");
  const cfg = await res.json();
  modelIdInput.value = cfg.modelId || "";
  versionInput.value = cfg.version || "";

  if (cfg.hasApiKey) {
    keyStatus.textContent = "API key loaded";
    keyStatus.classList.add("ok");
  } else {
    keyStatus.textContent = "API key missing";
    keyStatus.classList.add("err");
  }

  if (cfg.modelId && !cfg.version) {
    showMessage(
      `Model "${cfg.modelId}" has no version number. If detection fails, type a version (like 1) in the box above.`,
      true
    );
  }
}

function getPredictions() {
  const minConf = Number(confSlider.value) / 100;
  const preds = currentResult?.predictions;
  if (!Array.isArray(preds)) return [];
  return preds.filter((p) => (p.confidence ?? 1) >= minConf);
}

function draw() {
  if (!currentImage) return;
  const w = currentImage.naturalWidth || currentImage.width;
  const h = currentImage.naturalHeight || currentImage.height;
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(currentImage, 0, 0, w, h);

  const preds = getPredictions();
  const lineW = Math.max(2, Math.min(w, h) / 260);
  const fontSize = Math.max(14, Math.min(28, Math.round(Math.min(w, h) / 28)));
  ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textBaseline = "top";

  for (const p of preds) {
    const label = String(p.class || "object");
    const color = getColor(label);
    const pct = p.confidence != null ? ` ${(p.confidence * 100).toFixed(0)}%` : "";
    let lx = 8;
    let ly = 8;

    if (Array.isArray(p.points) && p.points.length >= 3) {
      ctx.beginPath();
      ctx.moveTo(p.points[0].x, p.points[0].y);
      p.points.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
      ctx.closePath();
      ctx.fillStyle = color + "33";
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.stroke();
      lx = p.points[0].x;
      ly = p.points[0].y;
    }

    if (typeof p.x === "number" && typeof p.y === "number" && p.width && p.height) {
      const bx = p.x - p.width / 2;
      const by = p.y - p.height / 2;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.strokeRect(bx, by, p.width, p.height);
      lx = bx;
      ly = by;
    }

    const text = label + pct;
    const padX = 8;
    const padY = 4;
    const tw = ctx.measureText(text).width;
    const th = fontSize + padY * 2;
    const drawY = ly - th >= 0 ? ly - th : ly;

    ctx.fillStyle = color;
    ctx.fillRect(lx, drawY, tw + padX * 2, th);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, lx + padX, drawY + padY);
  }

  renderResults(preds);
}

function renderResults(preds) {
  if (!currentResult) {
    resultsBar.classList.add("hidden");
    return;
  }

  resultsBar.classList.remove("hidden");
  summaryText.textContent = `${preds.length} detection${preds.length === 1 ? "" : "s"}`;
  detectionChips.innerHTML = "";

  if (preds.length === 0 && currentResult.top) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = `${currentResult.top} (${((currentResult.confidence || 0) * 100).toFixed(1)}%)`;
    detectionChips.appendChild(chip);
  } else {
    for (const p of preds) {
      const label = String(p.class || "object");
      const chip = document.createElement("span");
      chip.className = "chip";
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.background = getColor(label);
      const pct = p.confidence != null ? ` ${(p.confidence * 100).toFixed(0)}%` : "";
      chip.append(dot, `${label}${pct}`);
      detectionChips.appendChild(chip);
    }
  }

  jsonBox.textContent = JSON.stringify(currentResult, null, 2);
}

async function handleFile(file) {
  if (!file || !file.type.startsWith("image/")) return;
  currentName = (file.name || "image").replace(/\.[^.]+$/, "");
  hideMessage();

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = new Image();
  img.onload = async () => {
    currentImage = img;
    emptyState.classList.add("hidden");
    canvas.classList.remove("hidden");
    dropzone.classList.add("has-image");
    downloadBtn.disabled = false;
    draw();
    await detect(dataUrl);
  };
  img.src = dataUrl;
}

async function detect(dataUrl) {
  loader.classList.remove("hidden");
  try {
    const res = await fetch("/api/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image: dataUrl,
        modelId: modelIdInput.value.trim(),
        version: versionInput.value.trim(),
        confidence: 1,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      showMessage(data.error || "Detection failed.");
      return;
    }
    currentResult = data.result;
    draw();
  } catch (err) {
    showMessage(`Request failed: ${err}`);
  } finally {
    loader.classList.add("hidden");
  }
}

/* Events */
fileInput.addEventListener("change", (e) => {
  if (e.target.files?.[0]) handleFile(e.target.files[0]);
  e.target.value = "";
});

confSlider.addEventListener("input", () => {
  confValue.textContent = `${confSlider.value}%`;
  draw();
});

downloadBtn.addEventListener("click", () => {
  const a = document.createElement("a");
  a.download = `${currentName}-detected.png`;
  a.href = canvas.toDataURL("image/png");
  a.click();
});

toggleJsonBtn.addEventListener("click", () => {
  const hidden = jsonBox.classList.toggle("hidden");
  toggleJsonBtn.textContent = hidden ? "Show JSON" : "Hide JSON";
});

dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("dragging");
});
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragging"));
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragging");
  if (e.dataTransfer?.files?.[0]) handleFile(e.dataTransfer.files[0]);
});

window.addEventListener("paste", (e) => {
  for (const item of e.clipboardData?.items || []) {
    if (item.type.startsWith("image/")) {
      handleFile(item.getAsFile());
      break;
    }
  }
});

init();
