const STORAGE_KEY_CERTS = "educhain_certs_registry_v1";
const STORAGE_KEY_LOGS = "educhain_certs_logs_v1";
const ISSUER_ADDRESS = "0xAteneoUniBA0000000000000000000000000069A1";

let selectedFile = null;

function loadRegistry() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_CERTS) || "{}");
  } catch {
    return {};
  }
}

function saveRegistry(data) {
  localStorage.setItem(STORAGE_KEY_CERTS, JSON.stringify(data));
}

function loadLogs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_LOGS) || "[]");
  } catch {
    return [];
  }
}

function saveLogs(logs) {
  localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(logs));
}

function addLog(message) {
  const logs = loadLogs();
  const time = new Date().toLocaleTimeString("it-IT");
  logs.unshift(`[${time}] ${message}`);
  saveLogs(logs.slice(0, 50));
  renderLogs();
}

function renderLogs() {
  const list = document.getElementById("eventLog");
  if (!list) return;

  const logs = loadLogs();
  if (!logs.length) {
    list.innerHTML = `<li class="log-empty">Nessun evento registrato.</li>`;
    return;
  }

  list.innerHTML = "";
  logs.forEach(entry => {
    const li = document.createElement("li");
    li.className = "log-item";
    li.textContent = entry;
    list.appendChild(li);
  });
}

function bufferToHex(buffer) {
  return "0x" + Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateRandomSalt() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function computeSaltedHash(file, salt) {
  const fileBuffer = await file.arrayBuffer();
  const saltBytes = new TextEncoder().encode(salt);
  const combined = new Uint8Array(fileBuffer.byteLength + saltBytes.byteLength);
  combined.set(new Uint8Array(fileBuffer), 0);
  combined.set(saltBytes, fileBuffer.byteLength);
  const hashBuffer = await crypto.subtle.digest("SHA-256", combined);
  return bufferToHex(hashBuffer);
}

function setStatus(html, stateClass) {
  const box = document.getElementById("statusBox");
  if (!box) return;
  box.innerHTML = html;
  box.className = `status-box ${stateClass}`;
}

function showHash(hash) {
  const hashBox = document.getElementById("hashBox");
  const hashValue = document.getElementById("hashValue");
  if (!hashBox || !hashValue) return;
  hashValue.textContent = hash;
  hashBox.classList.remove("hidden");
}

function hideHash() {
  const hashBox = document.getElementById("hashBox");
  if (hashBox) hashBox.classList.add("hidden");
}

function setupDropzone() {
  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("pdfFile");
  const fileInfo = document.getElementById("fileSelected");
  if (!dropzone || !fileInput || !fileInfo) return;

  const handleFile = (file) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setStatus("Seleziona o trascina un file in formato <strong>PDF</strong>.", "status-notfound");
      return;
    }
    selectedFile = file;
    fileInfo.textContent = `PDF caricato: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
    fileInfo.classList.remove("hidden");
    hideHash();
  };

  fileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  });

  ["dragenter", "dragover"].forEach(evt => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add("dragover");
    });
  });

  ["dragleave", "drop"].forEach(evt => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove("dragover");
    });
  });

  dropzone.addEventListener("drop", (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleFile(file);
  });
}

async function getHashFromInputs() {
  if (!selectedFile) {
    setStatus("Carica o trascina prima un certificato <strong>PDF</strong>.", "status-notfound");
    return null;
  }
  const saltInput = document.getElementById("saltInput");
  const salt = saltInput ? saltInput.value.trim() : "";
  if (!salt) {
    setStatus("Inserisci o genera un <strong>Salt</strong> prima di procedere.", "status-notfound");
    return null;
  }

  const hash = await computeSaltedHash(selectedFile, salt);
  showHash(hash);
  return { file: selectedFile, salt, hash };
}

// Inizializzazione comune
document.addEventListener("DOMContentLoaded", () => {
  setupDropzone();
  renderLogs();

  const saltInput = document.getElementById("saltInput");
  if (saltInput) {
    saltInput.addEventListener("input", () => hideHash());
  }

  // Pulsante Genera Salt (presente su Emittente)
  const btnGenSalt = document.getElementById("btnGenSalt");
  if (btnGenSalt && saltInput) {
    btnGenSalt.addEventListener("click", () => {
      saltInput.value = generateRandomSalt();
      hideHash();
      setStatus(`Nuovo Salt generato: <code>${saltInput.value}</code>. Clicca <strong>Crea / Emetti</strong> per registrarlo.`, "status-idle");
      addLog(`Generato nuovo Salt casuale (${saltInput.value}).`);
    });
  }

  // Pulsante Crea / Emetti (Emittente)
  const btnIssue = document.getElementById("btnIssue");
  if (btnIssue) {
    btnIssue.addEventListener("click", async () => {
      const data = await getHashFromInputs();
      if (!data) return;

      const registry = loadRegistry();
      if (registry[data.hash]) {
        setStatus("<strong>Certificato già presente:</strong> questo PDF + Salt risulta già emesso.", "status-notfound");
        addLog(`Emissione bloccata (duplicato) per hash ${data.hash.slice(0, 18)}...`);
        return;
      }

      registry[data.hash] = {
        fileName: data.file.name,
        issuer: ISSUER_ADDRESS,
        timestamp: new Date().toLocaleString("it-IT"),
        isRevoked: false
      };
      saveRegistry(registry);

      setStatus(
        `<strong>Certificato Creato ed Emesso!</strong><br>File: ${data.file.name}<br>Salt da consegnare allo studente: <code>${data.salt}</code><br>Emittente: <code>${ISSUER_ADDRESS}</code>`,
        "status-valid"
      );
      addLog(`EMESSO "${data.file.name}" (Salt: ${data.salt}, Hash: ${data.hash.slice(0, 18)}...).`);
    });
  }

  // Pulsante Revoca (Emittente)
  const btnRevoke = document.getElementById("btnRevoke");
  if (btnRevoke) {
    btnRevoke.addEventListener("click", async () => {
      const data = await getHashFromInputs();
      if (!data) return;

      const registry = loadRegistry();
      const cert = registry[data.hash];
      if (!cert) {
        setStatus("<strong>Impossibile revocare:</strong> nessun certificato trovato per questo PDF + Salt.", "status-notfound");
        addLog(`Revoca rifiutata: certificato inesistente (${data.hash.slice(0, 18)}...).`);
        return;
      }
      if (cert.isRevoked) {
        setStatus("<strong>Già revocato:</strong> questa credenziale risulta già annullata.", "status-revoked");
        return;
      }

      cert.isRevoked = true;
      cert.revokedAt = new Date().toLocaleString("it-IT");
      saveRegistry(registry);

      setStatus(
        `<strong>Certificato Revocato!</strong><br>File: ${cert.fileName}<br>Revocato il: ${cert.revokedAt}<br>Stato: <strong>Non valido</strong>`,
        "status-revoked"
      );
      addLog(`REVOCATO "${cert.fileName}" (Hash: ${data.hash.slice(0, 18)}...).`);
    });
  }

  // Pulsante Verifica (Verificatore)
  const btnVerify = document.getElementById("btnVerify");
  if (btnVerify) {
    btnVerify.addEventListener("click", async () => {
      const data = await getHashFromInputs();
      if (!data) return;

      const registry = loadRegistry();
      const cert = registry[data.hash];
      if (!cert) {
        setStatus(
          `<strong>Esito: Certificato NON trovato</strong><br>Il file PDF o il Salt inseriti non corrispondono ad alcun titolo emesso.`,
          "status-notfound"
        );
        return;
      }

      if (cert.isRevoked) {
        setStatus(
          `<strong>Esito: Certificato REVOCATO</strong><br>Emittente: <code>${cert.issuer}</code><br>Emesso il: ${cert.timestamp}<br>Revocato il: ${cert.revokedAt || "-"}<br>Stato: <strong>NON VALIDO</strong>`,
          "status-revoked"
        );
        return;
      }

      setStatus(
        `<strong>Esito: Certificato AUTENTICO e VALIDO</strong><br>Emittente: <code>${cert.issuer}</code><br>Data emissione: ${cert.timestamp}<br>Stato: <strong>VALIDO</strong>`,
        "status-valid"
      );
    });
  }

  // Pulsante Pulisci Log (Emittente)
  const btnClearLog = document.getElementById("btnClearLog");
  if (btnClearLog) {
    btnClearLog.addEventListener("click", () => {
      saveLogs([]);
      renderLogs();
    });
  }
});