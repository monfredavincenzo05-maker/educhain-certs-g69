# EduChain Certs — Gruppo 69

Sistema di emissione, revoca e verifica di credenziali accademiche basato su Blockchain (Ethereum) e verifica locale **Zero-UX-Friction** conforme al GDPR.

## Struttura del Repository
- `contracts/EduCertRegistry.sol` — Smart contract Solidity per la gestione on-chain dei certificati (registro emittenti autorizzati, emissione, revoca e verifica in sola lettura).
- `frontend/emittente.html` — Console dedicata all'Ente Emittente (Ateneo) con upload drag & drop, generazione del `Salt`, emissione, revoca e registro eventi.
- `frontend/verifica.html` — Portale pubblico di verifica per aziende e recruiter (Zero-UX, nessun wallet o login richiesto).
- `frontend/style.css` — Stile grafico condiviso.
- `frontend/app.js` — Logica di calcolo locale del `Salted Hash` (SHA-256) e sincronizzazione simulata tramite `localStorage`.

## Come provare la Web App in locale
1. Aprire `frontend/emittente.html` nel browser.
2. Trascinare o selezionare un file PDF, generare un `Salt` e cliccare **Crea / Emetti Certificato**.
3. Aprire `frontend/verifica.html` (anche tramite il link in alto), inserire lo stesso PDF e lo stesso `Salt` e cliccare **Verifica Certificato**.
4. Tornare su `emittente.html` per revocare il certificato e verificare lo stato aggiornato su `verifica.html`.

## Autori
- **Gruppo 69** — Portavoce: Vincenzo Monfreda