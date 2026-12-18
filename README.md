# TrueStay｜台灣旅宿地圖與周邊生活雷達

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?style=flat-square&logo=leaflet&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_DB-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel)

**TrueStay** 是一款整合全台合法旅宿資料、空間框選搜尋、周邊生活機能雷達與跨裝置雲端收藏的互動式地圖應用。旨在解決旅客訂房前「只看得到房價與照片，卻難以快速掌握真實交通與周邊便利性」的痛點。

> **線上體驗網址 (Live Demo)**：https://truestay-zeta.vercel.app

---

## 核心功能與技術亮點

### 1. 空間檢索與旅宿視覺化
- **全台旅宿圖資整合**：載入全台 15,668 筆合法旅宿座標，支援地圖即時縮放探索。
- **地圖框選篩選 (Spatial Filtering)**：結合 `Leaflet-Geoman` 與 `Turf.js`，使用者可於地圖自由繪製範圍，即時進行空間交集運算並篩選出框選區域內的旅宿。
- **綜合智慧搜尋與自訂地標**：同時檢索車站、地標與旅宿名稱，內建台灣習慣用語關鍵字校正（如「西門捷運站」、「高雄火車站」），並支援點擊地圖手動放置目標地標。

### 2. 周邊生活機能雷達 (Surrounding Radar)
- **即時設施查詢**：點擊任一旅宿或地標，透過 Next.js API Route 查詢周邊餐飲、汽車停車場與 YouBike 站點。
- **雙向互動連動**：點選地圖上的雷達標記或右側清單項目時，畫面會自動同步聚焦、高亮標註，並提供入住日期設定、外部訂房比價與 Google Maps 導航跳轉。

### 3. 跨裝置帳號系統與雲端同步
- **雙模式身份驗證**：整合 **Email 帳密** 與 **Google OAuth 2.0 一鍵登入**。
- **本機至雲端無縫合併**：未登入時收藏清單與個人筆記暫存於瀏覽器 `localStorage`；登入後系統會自動將本機資料與雲端資料庫進行比對與去重合併，確保資料不遺失。
- **智慧分區整理與防抖存檔**：收藏清單自動依「縣市／行政區」分層歸類；個人筆記採用 Debounce（防抖動）機制延遲寫入，兼顧即時體驗與資料庫效能。

---

## 系統架構

```mermaid
flowchart LR
    Client["使用者瀏覽器<br/>(Next.js + React + Leaflet)"]
    Spatial["前端空間運算<br/>(Turf.js / Geoman)"]
    API["Next.js API Route<br/>(/api/amenities)"]
    Geo["地理圖資與設施 API<br/>(Geoapify / Overpass / OSM)"]
    Supa[("Supabase<br/>Auth + PostgreSQL + RLS")]
    Google["Google Cloud<br/>OAuth 2.0"]

    Client <--> Spatial
    Client -->|查詢周邊雷達| API
    API <--> Geo
    Client <-->|登入驗證 / 收藏 CRUD| Supa
    Supa <-->|第三方授權| Google
```

---

## 技術堆疊 (Tech Stack)

| 層級 | 採用技術 | 用途說明 |
| :--- | :--- | :--- |
| **前端框架** | Next.js 16 (App Router)、React、TypeScript、Tailwind CSS | 畫面元件化開發、路由與 API 整合 |
| **地圖與 GIS** | Leaflet、`@geoman-io/leaflet-geoman-free`、`@turf/turf` | 互動地圖渲染、多邊形框選繪圖與地理空間運算 |
| **地理設施 API** | Geoapify、Overpass API、OpenStreetMap | 旅宿周邊餐飲、汽車停車場與 YouBike 站點檢索 |
| **後端與驗證** | Supabase (PostgreSQL、Auth、RLS) | 會員系統、雲端資料持久化與資料列層級權限控管 |
| **第三方登入** | Google Cloud OAuth 2.0 | Google 帳號一鍵登入與跨裝置同步 |
| **部署與維運** | Vercel、Git / GitHub | CI/CD 自動化部署與環境變數託管 |

---

## 專案目錄結構

```text
truestay/
├── app/
│   └── api/
│       └── amenities/
│           └── route.ts          # 周邊生活設施查詢 API（餐飲、汽車停車、YouBike）
├── components/
│   ├── TrueStayMap.tsx           # 核心地圖引擎、空間框選、雲端同步狀態管理
│   ├── TopSearchBar.tsx          # 智慧搜尋欄、手動地標模式與帳號登入狀態列
│   ├── HotelSidebar.tsx          # 旅宿清單、周邊雷達連動、縣市／行政區收藏與筆記
│   └── AuthModal.tsx             # Email / Google OAuth 登入與註冊彈窗
├── types/
│   └── truestay.ts               # 旅宿、搜尋候選、雷達設施與收藏資料型別定義
└── utils/
    ├── overpass.ts               # 地理設施資料處理工具
    └── supabase.ts               # Supabase Client 初始化設定
```

---

## 資料庫設計與安全性 (Supabase RLS)

雲端收藏資料表 `public.favorites` 以 `(user_id, hotel_id)` 作為唯一性約束以防止重複寫入，並於資料庫層級強制啟用 **Row Level Security (RLS)**：

- 僅授權已登入角色（`authenticated`）進行 `SELECT`、`INSERT`、`UPDATE`、`DELETE` 操作。
- 所有讀寫規則皆綁定 `auth.uid() = user_id`，確保每位使用者僅能存取及修改自身帳號的收藏與筆記，即使前端使用公開端金鑰（Publishable Key）仍具備完整資料隔離保護。

---

## 快速操作指南

1. **搜尋定位**：於頂部搜尋列輸入車站、地標或飯店名稱，或點擊「📍 手動放地標」直接點選地圖位置。
2. **框選找房**：利用地圖左側繪圖工具框選目標區域，右側清單會即時篩選出範圍內的旅宿。
3. **生活雷達**：點擊任一旅宿或地標，即可檢視周邊餐飲、停車場與 YouBike 分佈，點擊清單項目與地圖標記會雙向連動。
4. **雲端收藏**：點擊右上角「登入 / 同步收藏」，收藏飯店將自動依縣市與行政區分類，並同步保存個人備註。

---

## 本機開發環境建置

### 1. 下載專案並安裝相依套件
```bash
git clone [https://github.com/annj321/Truestay.git](https://github.com/annj321/Truestay.git)
cd Truestay
npm install
```

### 2. 設定環境變數
於專案根目錄建立 `.env.local` 檔案，填入以下金鑰：
```env
GEOAPIFY_API_KEY=your_geoapify_api_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

### 3. 啟動開發伺服器
```bash
npm run dev
```
啟動後開啟瀏覽器前往 `http://localhost:3000` 即可開始開發。
