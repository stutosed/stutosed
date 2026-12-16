<div align="center">

<br/>

<img src="https://raw.githubusercontent.com/stutosed/stutosed/main/public/logo.svg" alt="stutosed logo" width="120" height="120" />

<br/>
<br/>

# ✦ stutosed

### Clean, ad-free learning ecosystem for Government Competitive Exams &amp; GATE Engineering aspirants.

<br/>

[![Launch Portal](https://img.shields.io/badge/🌐%20Live%20Portal-web.stutosed.workers.dev-F38020?style=for-the-badge&logoColor=white)](https://web.stutosed.workers.dev/)
[![GitHub Repo](https://img.shields.io/badge/Source-stutosed%2Fstutosed-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/stutosed/stutosed)

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-15.5_App_Router-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers_Edge-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict_Mode-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS_4.0-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Expo](https://img.shields.io/badge/Mobile-Expo_React_Native-000020?style=flat-square&logo=expo&logoColor=white)](https://expo.dev)
[![License](https://img.shields.io/badge/License-All%20Rights%20Reserved-red?style=flat-square)](LICENSE)

<br/>

> **⚡ High-speed video streaming · Crystal-clear PDF notes · Automatic Cloud Sync · 100% Free &amp; Zero Ads.**

<br/>

</div>

---

## 📖 Welcome to stutosed

**stutosed** is an ad-free, student-first learning platform built to deliver structured Government Exam batches and GATE Engineering video series across web and Android with zero paywalls or distractions.

Running at the Edge via **Cloudflare Workers** (`web.stutosed.workers.dev`), stutosed organizes thousands of video lectures and PDF study notes into streamlined hubs for:
- 🎯 **Government Competitive Exams**: Banking (IBPS, SBI, RBI, RRB), Quantitative Aptitude / Mathematics, English Language & Comprehension, General Intelligence & Reasoning, General Studies (GK/GS), Computer Awareness, and Combined SSC Batches.
- ⚙️ **GATE Engineering**: Dedicated ECE track featuring Made Easy — Signals & Systems (36-lecture structured series).

---

## ✨ Key Capabilities

| | Capability | Description |
|---|---|---|
| 🎬 | **Dedicated Watch Workspace** | Split-view theater player with interactive syllabus queue, instant `/watch` route prefetching, and shareable lecture URLs |
| 📑 | **Lossless PDF Reader** | In-browser PDF notes viewer with crisp vector typography, fullscreen reading, and one-click downloads |
| 🔄 | **Automatic Turso Cloud Sync** | Watched history, saved videos by batch, and bookmarked courses sync automatically across web and mobile |
| 🔐 | **Better Auth & Guest Access** | Sign in with Google OAuth or Email/Password (with password reset), or browse freely as a guest |
| 🎨 | **Warm Editorial Design System** | Built with `Atyp Display` & `Atyp Text`, morphing terracotta aura Home hero, and a circular halo Dark/Light theme sweep |
| 🔍 | **Instant Global Search** | Inline subject search with `Ctrl + K` shortcut across Govt Exams and GATE tracks |
| 📱 | **Web & Mobile Experience** | Responsive mobile web navigation plus a companion Expo React Native Android app (`mobile/`) |
| 📢 | **Community & Support** | 2-column Help & Community hub with FAQ accordion, official WhatsApp Channel, and direct developer support |

---

## 🎓 Academic Portals Tree View

```
stutosed
 ├── 🎯 Government Exams Portal
 │    ├── 🏦 Banking Exams (IBPS, SBI, RBI, RRB)
 │    ├── 🔢 Quantitative Aptitude / Mathematics
 │    ├── 📖 English Language & Comprehension
 │    ├── 🧠 General Intelligence & Reasoning
 │    ├── 🌍 General Studies (GK/GS)
 │    ├── 💻 Computer Awareness & Special
 │    └── 🏆 Complete SSC / Combined Batches
 │
 └── ⚙️ GATE Engineering Portal
      └── 📡 ECE — Made Easy Signals & Systems (36-Lecture Structured Course)
```

---

## 🏗️ System Architecture

```
                                 ┌────────────────────────┐
                                 │   Student Browser /    │
                                 │  Android App (Expo)    │
                                 └───────────┬────────────┘
                                             │
                                     HTTPS + Next.js App
                                             │
                                             ▼
                             ┌───────────────────────────────┐
                             │    Cloudflare Workers Edge    │
                             │  (web.stutosed.workers.dev)   │
                             └───────────────┬───────────────┘
                                             │
                ┌────────────────────────────┼────────────────────────────┐
                │                            │                            │
                ▼                            ▼                            ▼
    ┌───────────────────────┐   ┌───────────────────────────┐   ┌───────────────────────┐
    │  Layered REST API     │   │  Auth & Cloud Sync        │   │  Edge Media Delivery  │
    │  - /api/v1/stream     │   │  - Better Auth (OAuth/PW) │   │  - Cloudflare Workers │
    │  - /api/v1/pdf        │   │  - Turso libSQL Sync      │   │  - Adaptive Streaming │
    │  - /api/v1/courses    │   │  - Zod Request Validation │   │  - SSRF Allowlisting  │
    │  - /api/health        │   │  - Rate Limiting          │   │  - Server-Only Layer  │
    └───────────────────────┘   └───────────────────────────┘   └───────────────────────┘
```

---

## ⌨️ Video Player Keyboard Shortcuts

| Shortcut | Action | Scope |
|---|---|---|
| <kbd>Space</kbd> / <kbd>K</kbd> | Play / Pause video | Video Player |
| <kbd>→</kbd> / <kbd>L</kbd> | Seek Forward 10 seconds | Video Player |
| <kbd>←</kbd> / <kbd>J</kbd> | Seek Backward 10 seconds | Video Player |
| <kbd>↑</kbd> / <kbd>↓</kbd> | Increase / Decrease volume | Video Player |
| <kbd>F</kbd> | Toggle Fullscreen mode | Video Player |
| <kbd>M</kbd> | Mute / Unmute audio | Video Player |
| <kbd>0</kbd> – <kbd>9</kbd> | Jump to 0% – 90% timeline | Video Player |
| <kbd>Esc</kbd> | Close active modal / step back | Global |

---

## 🛠 Tech Stack

```yaml
Live Endpoint:       https://web.stutosed.workers.dev/
Frontend Framework:  Next.js 15.5 (React 19, App Router)
Mobile App:          Expo / React Native (mobile/)
Language:            TypeScript 5.0 (Strict Mode)
Styling & Design:    Tailwind CSS 4.0 · Custom CSS Variables · Atyp Display & Atyp Text
Hosting Platform:    Cloudflare Workers (via @opennextjs/cloudflare)
Database & Auth:     Turso (libSQL Edge SQLite) · Better Auth
Icons:               Lucide React
```

---

## 🔒 Copyright & Proprietary Notice

**ALL RIGHTS RESERVED.**

Unauthorized copying, cloning, redistribution, commercialization, or reverse-engineering of this codebase or its streaming architecture is strictly prohibited. See [`LICENSE`](LICENSE) for complete terms.

---

<div align="center">
  <sub>✦ Built with precision for students. Designed &amp; Maintained by <b>stutosed</b>.</sub>
</div>
