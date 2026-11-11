# Local AI Manager and Catalog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a complete Local AI model manager in the Web Panel (Configurações) to list installed models, select/switch the active model, download new models with real-time progress, and delete unused models with safety protections.

**Architecture:** Node.js/Express backend routes in `system-settings.controller.js` communicating with the Ollama container (`whatsapp_ia_texto` at `http://ia_texto:11434`), persisting settings through `systemSettingsService`, and Next.js 14 frontend interactive UI in the `configuracoes` page.

**Tech Stack:** Node.js, Express, Axios (Ollama API), SSE (Server-Sent Events) for progress streaming, React / Next.js 14, Tailwind CSS, Docker Compose.

**Spec:** Approved Design Document from Brainstorming session (2026-11-11).

---

## Global Constraints & Guidelines
- **Production Safety:** The active model used by the WhatsApp bot must NEVER be deleted.
- **Zero-Downtime Switching:** Switching the active model must update `systemSettingsService` in memory and disk (`system-settings.json`) immediately without needing container restarts.
- **Hardware Awareness:** Server is a Hyper-V VM with 2 Xeon Cores (4 vCPUs) and no GPU. Curated recommendations must emphasize lightweight models (1B to 3B parameters).
- **Surgical Edits:** Modify only the necessary backend routes and frontend configuration page, preserving existing settings, CSAT, presence, and chat functionalities.

---

## Tasks

### Task 1: Backend API Endpoints for Ollama Management
**Files:**
- `migracao/backend_dist/settings/system-settings.controller.js`

- [x] **Step 1.1:** Update `GET /ollama/models` in `system-settings.controller.js` to return:
  - Installed models (`name`, `sizeBytes`, `sizeFormatted`, `isActiveInRam`, `isCurrentActive`).
  - Active model from `systemSettingsService.getSettings().aiLocalModel || 'qwen2.5:3b'`.
  - Curated catalog (`recommendedModels`) containing metadata for:
    - `qwen2.5:3b`: Equilibrado / Melhor Português (~1.9 GB, RAM ~2.5 GB)
    - `qwen2.5:1.5b`: Ultra Rápido / Baixo Consumo (~1.0 GB, RAM ~1.5 GB)
    - `llama3.2:3b`: Padrão Meta AI (~2.0 GB, RAM ~2.6 GB)
    - `llama3.2:1b`: Ultra Compacto (~1.3 GB, RAM ~1.4 GB)
- [x] **Step 1.2:** Add `POST /ollama/select` endpoint:
  - Body: `{ name: string }`
  - Validates `name` is provided.
  - Calls `systemSettingsService.updateSettings({ aiLocalModel: name })`.
  - Emits socket update `emitSystemSettingsUpdated`.
  - Sends a lightweight ping/warmup to Ollama (`POST /api/generate` with empty prompt) so the new model is loaded into RAM.
  - Returns `{ success: true, aiLocalModel: name }`.
- [x] **Step 1.3:** Add `POST /ollama/pull` endpoint with real-time SSE progress streaming:
  - Body: `{ name: string }`
  - Validates `name`.
  - Sets HTTP headers `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`.
  - Calls `axios.post(`${aiBaseUrl}/api/pull`, { name, stream: true }, { responseType: 'stream' })`.
  - Parses streaming NDJSON lines and sends SSE events with `{ status, completed, total, percent }`.
  - Handles completion, error and client disconnect cleanly.
- [x] **Step 1.4:** Add `DELETE /ollama/models` endpoint:
  - Body or query: `{ name: string }`
  - If `name` matches the active `aiLocalModel`: returns status 400 with message `"Não é permitido excluir o modelo atualmente ativo no sistema."`.
  - Calls Ollama API: `axios.delete(`${aiBaseUrl}/api/delete`, { data: { name } })`.
  - Returns `{ success: true, deleted: name }`.
- [x] **Step 1.5:** Verify Task 1 by restarting `whatsapp_api_central` and testing all four endpoints using curl or a Node.js verification script.

---

### Task 2: Frontend AI Manager in Configuracoes Page
**Files:**
- `migracao/frontend_custom/chunks/configuracoes-page.js`
- `migracao/frontend_custom/server/configuracoes-page.js`
- `migracao/docker-compose.yml`

- [x] **Step 2.1:** Design and implement the client-side component code in `configuracoes-page.js`:
  - Fetch Ollama models from `/api/system-settings/ollama/models` on mount.
  - Card for **Active Model**: Displays active model name, RAM badge, status indicator.
  - Section for **Installed Models**: List/table with model name, formatted size, "Ativar Agora" button and "Excluir 🗑️" button with confirmation prompt.
  - Section for **Recommended Models Shelf**: Cards for `qwen2.5:3b`, `qwen2.5:1.5b`, `llama3.2:3b`, `llama3.2:1b` with tags, specifications, and "Baixar" or "Já Instalado" buttons.
  - Section for **Custom Model Download**: Input field to type custom model name (e.g., `mistral:7b`), download button, and real-time progress bar (0-100%) tracking SSE stream.
- [x] **Step 2.2:** Update `server/configuracoes-page.js` to match the layout structure and ensure flawless server-side rendering / hydration.
- [x] **Step 2.3:** Add the volume mounts to `migracao/docker-compose.yml` under `painel_web`:
  - `./frontend_custom/chunks/configuracoes-page.js:/app/.next/static/chunks/app/(dashboard)/configuracoes/page-1962a19df54fd7ce.js:ro`
  - `./frontend_custom/server/configuracoes-page.js:/app/.next/server/app/(dashboard)/configuracoes/page.js:ro`
- [x] **Step 2.4:** Restart `whatsapp_painel_web` and verify that the page `/configuracoes` loads cleanly with the new AI Manager interface.

---

### Task 3: End-to-End Verification & Documentation
**Files:**
- System test / verification commands

- [x] **Step 3.1:** Verify model listing in the UI displays `qwen2.5:3b` as active.
- [x] **Step 3.2:** Test downloading a lightweight model (e.g., `qwen2.5:1.5b`) through the web panel and verify the progress bar reaches 100%.
- [x] **Step 3.3:** Test switching the active model to `qwen2.5:1.5b` through the UI and verify that `system-settings.json` and backend memory reflect the change immediately.
- [x] **Step 3.4:** Test safety block: attempt to delete the currently active model (confirm 400 error message appears).
- [x] **Step 3.5:** Switch back to `qwen2.5:3b`, delete the downloaded test model `qwen2.5:1.5b`, and verify it is successfully removed from the list and from Ollama disk.
- [x] **Step 3.6:** Document the feature usage in `migracao/documentacao/` or `migracao/README.md`.
