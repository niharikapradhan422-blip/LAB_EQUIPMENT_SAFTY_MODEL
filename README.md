# SmartLab AI — Intelligent Laboratory Equipment Detection System

A production-ready **Next.js (App Router)** web application that detects laboratory equipment in real time using a live webcam feed or uploaded images powered by **Roboflow Serverless Workflows**.

No separate Python backend or Express server is required — inference runs securely through a Next.js Route Handler (`/api/detect`) and deploys directly to **Vercel**.

---

## Features

- **Live Detection Studio** — Real-time webcam detection via `navigator.mediaDevices.getUserMedia()`, start/stop/switch camera controls, manual frame capture, configurable 1–3s auto-detection interval, strict non-overlapping request lock, and automatic camera track cleanup on exit.
- **Image Upload Mode** — Drag-and-drop or browse JPG, JPEG, PNG, and WEBP images (up to 10 MB) with instant bounding-box overlays and PNG export.
- **Schema-Adaptive Roboflow Parser** — Safely parses nested Roboflow Workflow JSON responses (`outputs`, `predictions`, center/corner/normalized coordinates, optional polygons) and exposes a collapsible Raw Response inspector.
- **HTML5 Canvas Overlay Engine** — Accurate bounding boxes, corner brackets, class labels, confidence scores, hover highlighting, mirror support, and responsive container alignment.
- **Equipment Reference Library** — Educational cards for common laboratory equipment matched dynamically to real detected class labels.
- **Local Detection History** — Searchable, filterable scan log stored strictly in browser `localStorage` (thumbnails, confidence, counts, timestamps). No API keys or secrets are stored client-side.
- **About Model & Settings** — Full pipeline diagram, server-side connection diagnostics, overlay display preferences, and confidence filtering.

---

## Roboflow Configuration

The app targets the Roboflow Serverless Workflow endpoint:

```
POST https://serverless.roboflow.com/{workspace}/workflows/{workflow}
Authorization: Bearer <ROBOFLOW_API_KEY>
```

Default workflow configuration:
- **Workspace:** `niharikas-workspace-9hhj2`
- **Workflow ID:** `laboratory-vgds4`

### Environment Variables

Create a `.env.local` file (or `.env`) in the project root:

```env
ROBOFLOW_API_KEY=your_private_roboflow_api_key
ROBOFLOW_WORKSPACE=niharikas-workspace-9hhj2
ROBOFLOW_WORKFLOW=laboratory-vgds4
```

> **Security:** Never prefix `ROBOFLOW_API_KEY` with `NEXT_PUBLIC_`. All Roboflow requests run exclusively on the server inside `src/app/api/detect/route.ts`.

*(For backwards compatibility, lowercase environment variable names such as `roboflow_api_key` are also accepted.)*

---

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To verify a production build locally:

```bash
npm run build
npm run start
```

---

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Under **Project Settings → Environment Variables**, add:
   - `ROBOFLOW_API_KEY` — your private Roboflow API key
   - `ROBOFLOW_WORKSPACE` — `niharikas-workspace-9hhj2`
   - `ROBOFLOW_WORKFLOW` — `laboratory-vgds4`
4. Deploy. Webcam access requires HTTPS, which Vercel provides automatically.

---

## Project Structure

```text
src/
├── app/
│   ├── layout.tsx              # Root layout with SmartLabProvider & AppShell
│   ├── globals.css             # Dark scientific design system tokens
│   ├── page.tsx                # Dashboard home (hero + real stats + live studio)
│   ├── live/page.tsx           # Dedicated Live Detection Studio
│   ├── library/page.tsx        # Equipment Reference Library
│   ├── history/page.tsx        # LocalStorage Detection History
│   ├── about/page.tsx          # Model info & pipeline diagram
│   ├── settings/page.tsx       # Diagnostics & preferences
│   └── api/
│       ├── config/route.ts     # Public non-sensitive workflow status
│       └── detect/route.ts     # FormData → Base64 → Roboflow Workflow proxy
├── components/
│   ├── AppShell.tsx
│   ├── Dashboard.tsx
│   ├── DetectionCanvas.tsx
│   ├── DetectionHistory.tsx
│   ├── DetectionPanel.tsx
│   ├── EquipmentLibrary.tsx
│   ├── ImageUploader.tsx
│   ├── LiveCamera.tsx
│   ├── ModelInformation.tsx
│   ├── Navbar.tsx
│   ├── SettingsView.tsx
│   ├── Sidebar.tsx
│   ├── SmartLabProvider.tsx
│   └── StatsCards.tsx
├── lib/
│   ├── detection-parser.ts     # Schema-adaptive Roboflow JSON parser
│   ├── equipment-data.ts       # Reference library & class color mapping
│   ├── history.ts              # LocalStorage history & settings helpers
│   ├── roboflow.ts             # Server-side Bearer workflow client
│   └── utils.ts
└── types/
    └── detection.ts
public/
└── images/                     # Dark-studio equipment visuals
```

---

## Notes on Equipment Classes

The **Equipment Library** provides educational descriptions for common lab glassware and instruments. Actual detectable classes depend strictly on what your custom-trained Roboflow workflow (`laboratory-vgds4`) was trained to recognize. SmartLab AI never fabricates detection results when the API returns empty predictions or encounters an error.
# LAB_EQUIPMENT_SAFTY_MODEL
