# SkyScout · 航線票價追蹤 | Multi-Origin Flight Fare Tracker

**Live Demo / 線上預覽：** https://skyscout-flight-deals.vercel.app

一個專為香港、大灣區及亞太旅客設計嘅多機場航線票價追蹤與假期規劃 Web App，結合真實行李成本比較、互動價錢地圖、90 日價格走勢及公眾假期請假規劃。

A fast, multi-origin flight fare tracker and holiday trip planner built for Hong Kong, Greater Bay Area, and APAC travelers—featuring true 20kg baggage cost comparison, an interactive price map, 90-day fare trends, and public holiday leave planning.

---

## ✨ 主要功能 | Key Features

- **港深雙機場及多貨幣支援 | HKG × SZX Dual-Hub & Multi-Currency**
  - 一鍵切換 **HKG（香港）** 及 **SZX（深圳）**，詳情抽屜內置雙機場即時票價對比，支援 `HKD`、`CNY`、`MOP`、`TWD`、`SGD`、`USD`、`JPY` 換算。
  - Instant switching and side-by-side fare comparison between **HKG (Hong Kong)** and **SZX (Shenzhen)** with live multi-currency conversion.
- **連 20kg 寄艙行李真實價 | True-Cost +20kg Baggage Toggle**
  - 動態為廉航（LCC）加入 20kg 來回寄艙行李估算費用，與傳統航空（FSC）作公平比較。
  - Dynamically adds estimated roundtrip 20kg checked-bag fees to low-cost carriers for apples-to-apples comparison against full-service airlines.
- **互動價錢地圖 | Interactive Price Map**
  - 採用 Leaflet + Esri 深淺灰極簡地圖、弧形航線路徑、快速區域飛往視野（亞太、日本及台韓、東南亞、歐洲、澳紐、全球）及浮動預覽卡。
  - Zero-API-key Leaflet + Esri Dark/Light Gray canvas map with curved flight arcs, regional `flyTo` presets, and click-to-inspect markers.
- **公眾假期請假規劃 | Public Holiday Trip Planner**
  - 內置 2026–2027 香港公眾假期攻略，配備視覺化年假／公假比例條，按最多請假天數自動配對最抵長假航線。
  - Matches upcoming public holiday windows with top fares and a visual leave-vs-holiday day bar.
- **90 日票價走勢及多平台預訂 | 90-Day Fare Trend & Multi-Provider Handoff**
  - 右側滑出詳情抽屜顯示 90 日價格趨勢圖、廉航 vs 傳統航空成本比較、未來 7 個月日期切換，並支援一鍵跳轉 **Google Flights、Skyscanner、Trip.com、KAYAK**。
  - Slide-over detail drawer featuring an interactive 90-day sparkline, carrier/baggage comparison, 7-month date selector, and pre-filled outbound booking links.
- **雙語及深淺主題 | Bilingual & Light/Dark Mode**
  - 支援繁體中文／English 即時切換、淺色／深色主題、URL 同步分享搜尋及 `localStorage` 篩選組合儲存。

---

## 🛠️ 技術架構 | Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 (Zinc monochrome + International Cobalt palette)
- **Map**: Leaflet + Esri World Dark/Light Gray Canvas (dynamically loaded)
- **Icons & Flags**: Lucide React + circular SVG country flags
- **Deployment**: Vercel (SSR `/` + Serverless `/api/deals`) + GitHub Actions daily snapshot pipeline (`.github/workflows/daily-snapshot.yml`, `02:00 UTC` / `10:00 HKT`)

---

## 🚀 本地啟動 | Getting Started

```bash
npm install
npm run dev
```

開啟瀏覽器前往 [http://localhost:3000](http://localhost:3000)。  
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔌 連接即時機票數據 | Enabling Live Flight Data

未設定 API Key 時，系統會以 **示範票價（Demo Fares）** 模式運行；設定以下任一環境變數後，`/api/deals` 會自動切換至即時數據：

Without an API key, the app runs in **Demo Fares** mode. Copy `.env.example` to `.env.local` (or add to **Vercel Project Settings → Environment Variables**) to enable live pricing:

| Variable | Description / 說明 |
|---|---|
| `SERPAPI_KEY` | *(建議 / Recommended)* 僅於 GitHub Actions 離線每日快照使用（每日 3 次輪換掃描、每月上限 90 次），確保 0 運行時額度消耗。 |
| `TRAVELPAYOUTS_TOKEN` | *(免費 / Free)* 連接 Travelpayouts / Aviasales v3 及 5 個月日曆票價，與 Google Flights 數據合併顯示。 |
| `SERPAPI_MONTHLY_BUDGET` | *(選填 / Optional)* 每月 SerpApi 硬上限（預設 `90`）。 |

---

## 📄 License

MIT
