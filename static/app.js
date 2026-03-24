const statusEl = document.getElementById("status");
const questionEl = document.getElementById("questionText");
const answerEl = document.getElementById("answerText");
const sourcesEl = document.getElementById("sourcesList");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const textInput = document.getElementById("textInput");
const askBtn = document.getElementById("askBtn");
const memorySelect = document.getElementById("memorySelect");
const refreshMemoriesBtn = document.getElementById("refreshMemoriesBtn");
const deleteMemoryBtn = document.getElementById("deleteMemoryBtn");
const memoryNameInput = document.getElementById("memoryNameInput");
const memoryFilesInput = document.getElementById("memoryFilesInput");
const createMemoryBtn = document.getElementById("createMemoryBtn");

let mediaRecorder = null;
let mediaStream = null;
let chunks = [];
let currentMemories = [];
let appPassword = localStorage.getItem("app_access_password") || "";

function setStatus(text) {
  statusEl.textContent = text;
}

function setBusy(busy) {
  startBtn.disabled = busy;
  stopBtn.disabled = true;
  askBtn.disabled = busy;
  refreshMemoriesBtn.disabled = busy;
  deleteMemoryBtn.disabled = busy || memorySelect.disabled || isSelectedMemoryProtected();
  createMemoryBtn.disabled = busy;
}

function isSelectedMemoryProtected() {
  const selectedId = selectedMemoryId();
  if (!selectedId) return true;
  const selected = currentMemories.find((m) => m.memory_id === selectedId);
  return Boolean(selected?.protected);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderSources(sources) {
  if (!Array.isArray(sources) || sources.length === 0) {
    sourcesEl.innerHTML = "<li>Nenhuma fonte citada.</li>";
    return;
  }

  const html = sources
    .map((source, index) => {
      const filename = source.filename || source.file_id || "arquivo_desconhecido.pdf";
      const score = typeof source.score === "number" ? ` | relevancia: ${source.score.toFixed(3)}` : "";
      const page = source.page !== null && source.page !== undefined ? ` | pagina: ${source.page}` : "";
      const snippet = source.snippet
        ? `<div class="source-snippet">${escapeHtml(source.snippet)}</div>`
        : "";
      return `<li><strong>${index + 1}. ${escapeHtml(filename)}</strong>${escapeHtml(page + score)}${snippet}</li>`;
    })
    .join("");

  sourcesEl.innerHTML = html;
}

function selectedMemoryId() {
  const value = memorySelect.value || "";
  return value.trim() || null;
}

function passwordHeaders(baseHeaders = {}) {
  const headers = { ...baseHeaders };
  if (appPassword) {
    headers["X-App-Password"] = appPassword;
  }
  return headers;
}

function askPasswordFromUser() {
  const value = window.prompt("Digite a senha de acesso do assistente:");
  if (value === null) return false;
  appPassword = value.trim();
  localStorage.setItem("app_access_password", appPassword);
  return true;
}

async function apiFetch(url, options = {}) {
  const opts = { ...options };
  opts.headers = passwordHeaders(options.headers || {});

  let resp = await fetch(url, opts);
  if (resp.status !== 401) return resp;

  const provided = askPasswordFromUser();
  if (!provided) return resp;

  opts.headers = passwordHeaders(options.headers || {});
  resp = await fetch(url, opts);
  return resp;
}

function populateMemories(memories, defaultMemoryId) {
  currentMemories = Array.isArray(memories) ? memories : [];
  memorySelect.innerHTML = "";

  if (currentMemories.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "Nenhuma memoria cadastrada";
    memorySelect.appendChild(opt);
    memorySelect.disabled = true;
    deleteMemoryBtn.disabled = true;
    return;
  }

  currentMemories.forEach((memory) => {
    const opt = document.createElement("option");
    opt.value = memory.memory_id;
    const files = memory.file_counts || {};
    const completed = files.completed ?? "?";
    const total = files.total ?? "?";
    opt.textContent = `${memory.name} (${completed}/${total})`;
    memorySelect.appendChild(opt);
  });

  const canUseDefault = currentMemories.some((m) => m.memory_id === defaultMemoryId);
  if (canUseDefault) {
    memorySelect.value = defaultMemoryId;
  } else {
    memorySelect.selectedIndex = 0;
  }

  memorySelect.disabled = false;
  deleteMemoryBtn.disabled = isSelectedMemoryProtected();
}

async function loadMemories() {
  try {
    const resp = await apiFetch("/api/memories");
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.detail || "Falha ao carregar memorias.");
    }

    populateMemories(data.memories, data.default_memory_id);
    const selectedLabel = memorySelect.options[memorySelect.selectedIndex]?.textContent || "-";
    setStatus(`Pronto. Tema ativo: ${selectedLabel}`);
  } catch (err) {
    setStatus(`Erro ao carregar memorias: ${err.message}`);
  }
}

async function askByText(question) {
  const q = question.trim();
  if (!q) return;

  setBusy(true);
  setStatus("Consultando os PDFs...");
  questionEl.textContent = q;
  answerEl.textContent = "...";
  renderSources([]);

  try {
    const resp = await apiFetch("/api/text-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: q,
        memory_id: selectedMemoryId(),
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Falha na pergunta.");

    answerEl.textContent = data.answer;
    renderSources(data.sources);
    if (data.audio_base64) {
      const audio = new Audio(`data:audio/mpeg;base64,${data.audio_base64}`);
      audio.play().catch(() => {});
    }
    setStatus(`Resposta concluida no tema: ${data.memory_name}`);
  } catch (err) {
    answerEl.textContent = `Erro: ${err.message}`;
    renderSources([]);
    setStatus("Falha ao consultar.");
  } finally {
    setBusy(false);
    stopBtn.disabled = true;
  }
}

async function askByVoice(blob) {
  setBusy(true);
  setStatus("Transcrevendo e consultando os PDFs...");
  questionEl.textContent = "...";
  answerEl.textContent = "...";
  renderSources([]);

  try {
    const formData = new FormData();
    formData.append("audio", blob, "pergunta.webm");
    const mem = selectedMemoryId();
    if (mem) formData.append("memory_id", mem);

    const resp = await apiFetch("/api/voice-query", {
      method: "POST",
      body: formData,
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Falha no audio.");

    questionEl.textContent = data.question || "-";
    answerEl.textContent = data.answer || "-";
    renderSources(data.sources);

    if (data.audio_base64) {
      const audio = new Audio(`data:audio/mpeg;base64,${data.audio_base64}`);
      audio.play().catch(() => {});
    }
    setStatus(`Resposta por voz concluida no tema: ${data.memory_name}`);
  } catch (err) {
    answerEl.textContent = `Erro: ${err.message}`;
    renderSources([]);
    setStatus("Falha na consulta por voz.");
  } finally {
    setBusy(false);
    stopBtn.disabled = true;
  }
}

async function createMemoryByUpload() {
  const memoryName = memoryNameInput.value.trim();
  const files = memoryFilesInput.files;

  if (!memoryName) {
    setStatus("Informe o nome da memoria.");
    return;
  }
  if (!files || files.length === 0) {
    setStatus("Selecione PDFs para criar a memoria.");
    return;
  }

  setBusy(true);
  setStatus(`Criando memoria '${memoryName}' com ${files.length} arquivo(s)...`);

  try {
    const form = new FormData();
    form.append("name", memoryName);
    for (const file of files) {
      form.append("files", file, file.name);
    }

    const resp = await apiFetch("/api/memories/upload", {
      method: "POST",
      body: form,
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Falha ao criar memoria.");

    setStatus(
      `Memoria criada: ${data.name} (${data.file_counts.completed}/${data.file_counts.total} arquivos processados).`
    );
    memoryNameInput.value = "";
    memoryFilesInput.value = "";
    await loadMemories();
    memorySelect.value = data.memory_id;
  } catch (err) {
    setStatus(`Erro ao criar memoria: ${err.message}`);
  } finally {
    setBusy(false);
  }
}

async function deleteSelectedMemory() {
  const memoryId = selectedMemoryId();
  if (!memoryId) {
    setStatus("Selecione um tema para excluir.");
    return;
  }

  const selectedLabel = memorySelect.options[memorySelect.selectedIndex]?.textContent || memoryId;
  const confirmDelete = window.confirm(
    `Tem certeza que deseja excluir o tema '${selectedLabel}'? Esta acao nao pode ser desfeita.`
  );
  if (!confirmDelete) return;

  setBusy(true);
  setStatus(`Excluindo tema '${selectedLabel}'...`);

  try {
    const resp = await apiFetch(`/api/memories/${encodeURIComponent(memoryId)}`, {
      method: "DELETE",
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Falha ao excluir tema.");

    setStatus(`Tema '${memoryId}' excluido com sucesso.`);
    await loadMemories();
  } catch (err) {
    setStatus(`Erro ao excluir tema: ${err.message}`);
  } finally {
    setBusy(false);
  }
}

startBtn.addEventListener("click", async () => {
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    chunks = [];

    mediaRecorder = new MediaRecorder(mediaStream);
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };

    mediaRecorder.onstop = async () => {
      const blob = new Blob(chunks, { type: "audio/webm" });
      chunks = [];

      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
        mediaStream = null;
      }

      await askByVoice(blob);
    };

    mediaRecorder.start();
    setStatus("Gravando... clique em 'Parar e Perguntar'.");
    startBtn.disabled = true;
    stopBtn.disabled = false;
  } catch (err) {
    setStatus(`Erro ao acessar microfone: ${err.message}`);
  }
});

stopBtn.addEventListener("click", () => {
  stopBtn.disabled = true;
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
});

askBtn.addEventListener("click", () => {
  askByText(textInput.value);
});

textInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    askByText(textInput.value);
  }
});

refreshMemoriesBtn.addEventListener("click", () => {
  loadMemories();
});

createMemoryBtn.addEventListener("click", () => {
  createMemoryByUpload();
});

deleteMemoryBtn.addEventListener("click", () => {
  deleteSelectedMemory();
});

memorySelect.addEventListener("change", () => {
  deleteMemoryBtn.disabled = isSelectedMemoryProtected();
});

loadMemories();
