# 📊 BetTrack Pro — Betting Tracker

A feature-rich, fully client-side betting tracker web app built with vanilla HTML, CSS, and JavaScript. Track your bets, analyse your performance, understand your losses, and make smarter decisions — all from your browser with no backend required.

> 🇰🇪 Defaults to **KShs (Kenyan Shillings)** — configurable in Settings.

---

## 📸 Overview

BetTrack Pro is a single-page application (SPA) with five sections:

| Section | Description |
|---|---|
| 🏠 **Dashboard** | Live stats overview, recent bets, and mini charts |
| ➕ **Add Bet** | Log a new bet with full details and live profit preview |
| 📋 **History** | Browse, filter, search, sort, edit, and delete all bets |
| 📈 **Analysis** | 4 charts + AI-style smart recommendations |
| ⚙️ **Settings** | Currency, bankroll, export/import, and data management |

---

## ✨ Features

### 📊 Dashboard
- **8 stat cards**: Total Bets · Wins · Losses · Win Rate % · Total Staked · Total Returns · Net Profit · ROI %
- **Live bankroll** displayed in the sidebar and mobile topbar
- **Recent bets table** showing the last 5 entries
- **Mini charts**: Win/Loss pie chart + Cumulative profit line chart

### ➕ Add Bet
- Fields: Date · Sport/Category · Description · Stake · Odds (decimal) · Result · Notes
- **Loss Reason dropdown** — appears automatically when result is set to *Loss*
- **Live return preview** — calculates Potential Return & Profit as you type
- **Form validation** with inline error messages
- **Edit mode** — any bet can be edited from the History table

### 📋 History
- **Filter pills**: All / Wins / Losses / Pending
- **Sport filter** dropdown
- **Free-text search** across descriptions
- **Sortable columns** — click any header to toggle ascending/descending
- **Edit ✏️ and Delete 🗑️** per row with confirmation dialog
- **Card layout on mobile** — each row becomes a readable card

### 📈 Analysis
Four charts rendered with **Chart.js**:

| Chart | Type | What it shows |
|---|---|---|
| Win / Loss Split | Pie | Proportion of wins, losses, and pending bets |
| Profit Over Time | Line | Cumulative profit/loss across all settled bets |
| Performance by Sport | Bar | Net profit or loss broken down by sport/category |
| Loss Reasons | Doughnut | Distribution of recorded loss reasons |

**Smart Recommendations** (unlocks after 5 settled bets):
- Overall profitability assessment
- Win rate alert (too low / strong)
- Best and worst performing sport
- Top loss reason with **specific actionable advice**
- Odds value analysis (are losing bets at higher odds?)
- Bankroll drawdown / growth alerts

### ⚙️ Settings
- Set your **currency symbol** (default: `KShs`)
- Set a **starting bankroll** to track growth %
- **Export to JSON** — full data backup
- **Import from JSON** — restore a previous backup
- **Clear all data** with confirmation

---

## 🏷️ Loss Reason Categories

When logging a loss, you can record one of these reasons to power the analysis engine:

| Reason | Smart Advice Provided |
|---|---|
| Poor Odds Selection | Compare odds across multiple bookmakers |
| Lack of Research | Spend 15–20 min on form, H2H, and team news |
| Emotional Betting | Set strict rules; never bet after a loss |
| Bad Form Analysis | Focus on recent form and home/away records |
| Unexpected Events | Manage stake sizes so no single loss is catastrophic |
| Overconfidence | Cap maximum stake regardless of confidence |
| Chasing Losses | Set a daily/weekly loss limit and stick to it |
| Poor Bankroll Management | Use fixed stake sizing (1–3% of bankroll) |
| Injury/Team News Missed | Check team news within 2 hours of kick-off |
| Weather Conditions | Check forecasts for Horse Racing, Golf, Cricket |
| Other | Keep detailed notes to identify patterns |

---

## 🏟️ Supported Sports

⚽ Football · 🏀 Basketball · 🎾 Tennis · 🏇 Horse Racing · 🏏 Cricket · 🥊 Boxing · ⛳ Golf · 🎲 Other

---

## 🗂️ Project Structure

```betting tracker/README.md#L1-5
betting-tracker/
├── index.html   — Full SPA structure (sidebar, all 5 sections, modal, toasts)
├── styles.css   — Dark-theme design system, responsive breakpoints
├── app.js       — All application logic (state, CRUD, charts, analysis)
└── README.md    — This file
```

---

## 🚀 Getting Started

### Option 1 — Open directly in browser
Simply double-click `index.html` or open it with your browser. No build step or server needed.

### Option 2 — Serve locally (recommended for live-reload dev)
Using the VS Code **Live Server** extension or any static file server:

```betting tracker/README.md#L1-3
# Python
python3 -m http.server 8080
# Then visit http://127.0.0.1:8080
```

### Option 3 — Deploy as a static site
Upload the three files (`index.html`, `styles.css`, `app.js`) to any static host:
- GitHub Pages
- Netlify
- Vercel
- Cloudflare Pages

---

## 💾 Data Storage

All data is saved to the browser's **`localStorage`** under two keys:

| Key | Contents |
|---|---|
| `bettrack_bets` | JSON array of all bet records |
| `bettrack_settings` | JSON object with `currency` and `bankroll` |

Data persists across page refreshes and browser restarts. It is **local to your device and browser** — no data is sent to any server.

To back up your data, use **Settings → Export JSON**. To restore it on another device, use **Settings → Import JSON**.

---

## 📐 Responsive Breakpoints

| Breakpoint | Layout behaviour |
|---|---|
| `≥ 1400px` | Stats grid locks to 4 columns |
| `≤ 900px` | Charts and settings stack to single column; sidebar collapsible |
| `≤ 640px` | Mobile layout: sidebar off-canvas, history table → card layout, modal buttons stack |
| `≤ 380px` | Stats grid → 1 column, reduced padding and font sizes |

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Structure and semantic markup |
| CSS3 | Dark-theme design system with CSS custom properties |
| Vanilla JavaScript (ES6+) | All app logic — no frameworks |
| [Chart.js](https://www.chartjs.org/) v4 (CDN) | All chart rendering |
| localStorage API | Client-side data persistence |

---

## 📦 Dependencies

Only one external dependency, loaded via CDN:

```betting tracker/README.md#L1-3
<!-- Chart.js -->
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
```

No npm, no bundler, no build process required.

---

## 🔧 Customisation

### Change the default currency
Open `app.js` and change the default on line 32:
```betting tracker/app.js#L32-32
let settings = { currency: "KShs", bankroll: 0 };
```
Or simply update it at runtime via **Settings → Currency Symbol**.

### Add a new sport
In `app.js`, add an entry to the `SPORT_ICONS` object and add a matching `<option>` in the `#betSport` select in `index.html`.

### Change the colour theme
All colours are defined as CSS custom properties in the `:root` block at the top of `styles.css`. Edit the `--clr-*` variables to retheme the entire app instantly.

---

## 📄 License

This project is open source and free to use for personal use.

---

*Built with ❤️ for bettors in Kenya and beyond.*
