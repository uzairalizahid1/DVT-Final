# 🌍 ClimateViz – Global Land Temperature Explorer

**Data Visualization Project · Semester 7**  
**Uzair Ali Zahid** (SP23-BDS-053) · **Khadija Jumani** (SP23-BDS-023)

---

## 📋 Overview

ClimateViz is an interactive D3.js web-based visualization system built on the **Berkeley Earth Global Land Temperatures by Country** dataset (1743–2013). It provides four distinct, fully interactive visualizations that uncover patterns in 270 years of climate data across 243 countries.

---

## 🚀 Getting Started

> ⚠️ **The app must be run through a local web server** because D3 loads the CSV file via a relative path. Opening `index.html` directly (`file://`) will cause a CORS error.

### Option 1: VS Code Live Server (Recommended)
1. Install the [Live Server extension](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer)
2. Open the `LabFinal/` folder in VS Code
3. Right-click `index.html` → **Open with Live Server**
4. Browser will open at `http://127.0.0.1:5500`

### Option 2: Python HTTP Server
```bash
cd "d:\3 Semester 7\Data Visualization\LabFinal"
python -m http.server 8080
```
Then visit: `http://localhost:8080`

### Option 3: Node.js
```bash
npx serve .
```

---

## 📁 Project Structure

```
LabFinal/
├── index.html                          # Main HTML file
├── GlobalLandTemperaturesByCountry.csv # Dataset (22.68 MB)
├── css/
│   └── style.css                       # Full design system & styles
├── js/
│   ├── utils.js                        # Shared helpers (tooltip, scales, etc.)
│   ├── dataLoader.js                   # CSV loading & preprocessing
│   ├── choropleth.js                   # World map visualization
│   ├── timeseries.js                   # Multi-country trend chart
│   ├── heatmap.js                      # Seasonal heatmap
│   ├── ranking.js                      # Country rankings bar chart
│   └── main.js                         # App entry point
└── README.md
```

---

## 🗺️ Visualizations

### 1. Interactive Choropleth World Map
- Color-coded world map showing average temperature by country
- **Year slider** (1850–2013) with **▶ Play animation** button
- **Month filter** to isolate seasonal data
- **Zoom & pan** via scroll/drag
- Toggle between **Absolute temperature** and **Anomaly** (vs 1951–1980 baseline)
- Hover tooltips with country name, temperature, and anomaly

### 2. Time-Series Trend Chart
- Multi-country overlay line chart
- **Search & add** any country from the dropdown
- **Color-coded chips** to remove countries individually
- **Smoothing options**: Monthly / Annual / 5-Year / 10-Year rolling mean
- **Brush zoom** — drag on the mini-chart below to zoom into any period
- Hover tooltip shows exact temperature for nearest year

### 3. Seasonal Temperature Heatmap
- Year (x-axis) × Month (y-axis) grid for any selected country
- Color gradient from cold (blue) → hot (red)
- Adjustable **decade range** sliders
- Hover tooltip shows exact month/year/temperature
- Reveals long-term seasonal shifts

### 4. Hottest & Coldest Country Rankings
- Animated horizontal bar chart for any decade (1850s–2010s)
- Toggle between **🔥 Hottest** and **❄️ Coldest**
- Adjustable **Top N** (10, 15, or 20 countries)
- Smooth animated transitions when switching decades
- Hover tooltip with exact decadal average

---

## 🧰 Technologies

| Technology | Purpose |
|------------|---------|
| **D3.js v7** | All visualizations |
| **TopoJSON** | World map geometry |
| **HTML5 / CSS3** | Structure & design |
| **JavaScript (ES6+)** | Application logic |
| **CSS Custom Properties** | Design token system |
| **Intersection Observer API** | Scroll animations |

---

## 📊 Dataset

- **Name**: GlobalLandTemperaturesByCountry.csv
- **Source**: [Berkeley Earth via Kaggle](https://www.kaggle.com/datasets/berkeleyearth/climate-change-earth-surface-temperature-data)
- **Size**: 22.68 MB
- **Rows**: ~577,000+
- **Columns**: `dt`, `AverageTemperature`, `AverageTemperatureUncertainty`, `Country`
- **Date Range**: November 1743 – September 2013
- **Countries**: 243 unique countries/territories

---

## 🌐 GitHub Pages Deployment

1. Push the `LabFinal/` folder contents to a GitHub repository  
   (e.g., `https://github.com/uzairalizahid1/climateviz`)
2. Go to **Settings → Pages → Source → Deploy from branch (main)**
3. The app will be live at `https://uzairalizahid1.github.io/climateviz/`

> **Note**: The 22MB CSV must be committed to the repository for GitHub Pages to serve it.

---

## 🎨 Design Decisions

- **Dark Mode**: Reduces eye strain and makes color-coded data pop
- **Temperature Color Scale**: Blue (cold) → Yellow → Orange → Red (hot), perceptually uniform
- **Rolling Average**: Reduces noise in monthly data to reveal long-term trends
- **Anomaly Mode**: Shows deviation from 1951–1980 baseline, the standard climate reference period
- **Brush Zoom**: Allows micro-level exploration of any time period

---

## 👥 Team

| Name | Roll Number | Contribution |
|------|-------------|-------------|
| Uzair Ali Zahid | SP23-BDS-053 | Choropleth, TimeSeries, Main Architecture |
| Khadija Jumani  | SP23-BDS-023 | Heatmap, Rankings, CSS Design System |
