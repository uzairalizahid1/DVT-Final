/**
 * choropleth.js
 * Interactive World Choropleth Map – D3.js
 * Authors: Uzair Ali Zahid & Khadija Jumani
 */

"use strict";

const Choropleth = (() => {

  let svg, g, projection, pathGen, zoom;
  let geoData = null;       // plain GeoJSON FeatureCollection
  let currentYear  = 2000;
  let currentMonth = 0;
  let isAbsolute   = true;
  let isPlaying    = false;
  let playTimer    = null;
  let colorData    = {};
  const tooltip    = document.getElementById("mapTooltip");

  // ── Init ─────────────────────────────────────────────────────────────────────
  async function init() {
    await loadWorld();
    if (!geoData) return;
    setupSvg();
    setupControls();
    update();
  }

  // ── Load GeoJSON (has properties.name built-in) ──────────────────────────────
  async function loadWorld() {
    try {
      // Using jsDelivr CDN (fast, reliable) – this GeoJSON has properties.name
      geoData = await d3.json(
        "https://cdn.jsdelivr.net/gh/holtzy/D3-graph-gallery@master/DATA/world.geojson"
      );
    } catch (e) {
      console.error("World GeoJSON load failed:", e);
      const cont = document.getElementById("choroplethContainer");
      if (cont) cont.innerHTML =
        `<div style="display:flex;align-items:center;justify-content:center;
          height:400px;color:#94a3b8;font-size:0.9rem;text-align:center;padding:20px;">
          ⚠️ World map requires an internet connection.<br/>
          Other charts work offline. Please reload while connected.
        </div>`;
      geoData = null;
    }
  }

  // ── SVG setup ─────────────────────────────────────────────────────────────────
  function setupSvg() {
    const container = document.getElementById("choroplethContainer");
    const W = container.clientWidth || 960;
    const H = 520;

    svg = d3.select("#choroplethSvg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("width",   "100%")
      .attr("height",  H)
      .attr("preserveAspectRatio", "xMidYMid meet");

    zoom = d3.zoom()
      .scaleExtent([1, 8])
      .on("zoom", (event) => g.attr("transform", event.transform));
    svg.call(zoom);

    g = svg.append("g");

    projection = d3.geoNaturalEarth1()
      .scale(W / 2 / Math.PI * 0.95)
      .translate([W / 2, H / 2]);

    pathGen = d3.geoPath().projection(projection);

    // Ocean sphere
    g.append("path")
      .datum({ type: "Sphere" })
      .attr("d", pathGen)
      .attr("fill", "#0a1628")
      .attr("stroke", "#1e3a5f")
      .attr("stroke-width", 0.5);

    // Graticule
    g.append("path")
      .datum(d3.geoGraticule()())
      .attr("d", pathGen)
      .attr("fill", "none")
      .attr("stroke", "rgba(56,189,248,0.06)")
      .attr("stroke-width", 0.5);

    // Country paths using plain GeoJSON features
    g.selectAll(".country-path")
      .data(geoData.features)
      .enter()
      .append("path")
      .attr("class", "country-path")
      .attr("d", pathGen)
      .attr("stroke", "#1a2a3a")
      .attr("stroke-width", 0.4)
      .on("mouseover", onMouseOver)
      .on("mousemove", (e) => Utils.moveTooltip(tooltip, e))
      .on("mouseout",  () => Utils.hideTooltip(tooltip));

    // Hint text
    svg.append("text")
      .attr("x", 12).attr("y", H - 12)
      .attr("fill", "rgba(148,163,184,0.4)")
      .attr("font-size", 11)
      .text("Scroll to zoom · Drag to pan");
  }

  // ── Color scale ───────────────────────────────────────────────────────────────
  function getColorScale() {
    return isAbsolute
      ? Utils.hotColdScale
      : d3.scaleDiverging().domain([-3, 0, 3]).interpolator(d3.interpolateRdBu).clamp(true);
  }

  // ── Update country fills ──────────────────────────────────────────────────────
  function update() {
    colorData = DataLoader.annualByCountry(currentYear, currentMonth);

    const displayData = {};
    if (!isAbsolute) {
      Object.entries(colorData).forEach(([c, t]) => {
        const a = DataLoader.anomaly(c, t);
        if (a != null) displayData[c] = a;
      });
    } else {
      Object.assign(displayData, colorData);
    }

    const scale = getColorScale();

    g.selectAll(".country-path")
      .transition().duration(400)
      .attr("fill", function(d) {
        // GeoJSON features have properties.name
        const rawName = d.properties && d.properties.name;
        if (!rawName) return "#1a2236";

        // Try exact match, then normalized, then fuzzy
        const temp = displayData[rawName]
          ?? displayData[Utils.normalizeCountry(rawName)]
          ?? lookupFuzzy(displayData, rawName);

        return temp == null ? "#1a2236" : scale(temp);
      });

    drawLegend(scale);
  }

  // ── Fuzzy name lookup (handles common mismatches) ─────────────────────────────
  function lookupFuzzy(data, geoName) {
    // GeoJSON name → CSV name overrides for common mismatches
    const overrides = {
      "United States of America": "United States",
      "DR Congo":                  "Democratic Republic Of The Congo",
      "Republic of Congo":         "Congo",
      "Dem. Rep. Congo":           "Democratic Republic Of The Congo",
      "Central African Rep.":      "Central African Republic",
      "S. Sudan":                  "South Sudan",
      "Bosnia and Herz.":          "Bosnia And Herzegovina",
      "Dominican Rep.":            "Dominican Republic",
      "Eq. Guinea":                "Equatorial Guinea",
      "W. Sahara":                 "Western Sahara",
      "Solomon Is.":               "Solomon Islands",
      "Falkland Is.":              "Falkland Islands",
      "Fr. S. Antarctic Lands":    "French Southern And Antarctic Lands",
      "Czechia":                   "Czech Republic",
      "Macedonia":                 "Macedonia",
      "Kosovo":                    "Kosovo",
      "N. Korea":                  "North Korea",
      "S. Korea":                  "South Korea",
      "Lao PDR":                   "Laos",
      "Viet Nam":                  "Vietnam",
      "Myanmar":                   "Burma",
      "Timor-Leste":               "Timor-Leste",
      "Tanzania":                  "Tanzania",
      "eSwatini":                  "Swaziland",
      "Ivory Coast":               "Côte D'Ivoire",
      "Guinea-Bissau":             "Guinea Bissau",
    };
    const mapped = overrides[geoName];
    if (mapped && data[mapped] != null) return data[mapped];

    // Case-insensitive partial match as last resort
    const lower = geoName.toLowerCase();
    for (const [k, v] of Object.entries(data)) {
      if (k.toLowerCase() === lower) return v;
    }
    return null;
  }

  // ── Legend ────────────────────────────────────────────────────────────────────
  function drawLegend(scale) {
    const legendDiv = document.getElementById("mapLegend");
    const [lo, hi] = isAbsolute ? [-10, 35] : [-3, 3];
    const label    = isAbsolute ? "Avg Temperature (°C)" : "Temperature Anomaly (°C)";
    const w = 200, h = 10, steps = 100;

    legendDiv.innerHTML = `
      <div class="legend-title">${label} · ${currentYear}</div>
      <svg width="${w}" height="${h}" style="display:block;border-radius:99px;overflow:hidden;">
        ${Array.from({ length: steps }, (_, i) => {
          const t = lo + (hi - lo) * (i / steps);
          return `<rect x="${i * w / steps}" y="0" width="${w / steps + 0.5}"
            height="${h}" fill="${scale(t)}"/>`;
        }).join("")}
      </svg>
      <div class="legend-labels"><span>${lo}°C</span><span>${hi}°C</span></div>`;
  }

  // ── Tooltip ───────────────────────────────────────────────────────────────────
  function onMouseOver(event, d) {
    const rawName = d.properties && d.properties.name;
    if (!rawName) return;
    const temp = colorData[rawName]
      ?? colorData[Utils.normalizeCountry(rawName)]
      ?? lookupFuzzy(colorData, rawName);
    const anom = temp != null
      ? DataLoader.anomaly(rawName, temp) ?? DataLoader.anomaly(Utils.normalizeCountry(rawName), temp)
      : null;
    Utils.showTooltip(tooltip, `
      <div class="tt-title">${rawName}</div>
      <div class="tt-row"><span class="tt-key">Year</span>
        <span class="tt-val">${currentYear}</span></div>
      <div class="tt-row"><span class="tt-key">Avg Temp</span>
        <span class="tt-val ${temp > 25 ? 'tt-hot' : temp < 5 ? 'tt-cold' : ''}">
          ${Utils.formatTemp(temp)}</span></div>
      ${anom != null ? `<div class="tt-row"><span class="tt-key">Anomaly</span>
        <span class="tt-val ${anom > 0 ? 'tt-hot' : 'tt-cold'}">${anom >= 0 ? '+' : ''}${anom.toFixed(2)}°C</span></div>` : ''}
    `, event);
  }

  // ── Controls ──────────────────────────────────────────────────────────────────
  function setupControls() {
    const slider   = document.getElementById("yearSlider");
    const display  = document.getElementById("yearDisplay");
    const monthSel = document.getElementById("monthSelect");
    const playBtn  = document.getElementById("playBtn");
    const scaleAbs = document.getElementById("scaleAbsolute");
    const scaleRel = document.getElementById("scaleRelative");

    slider.addEventListener("input", () => {
      currentYear = +slider.value;
      display.textContent = currentYear;
      update();
    });
    monthSel.addEventListener("change", () => {
      currentMonth = +monthSel.value;
      update();
    });
    playBtn.addEventListener("click", () => {
      isPlaying ? stopPlay() : startPlay(slider, display);
    });
    scaleAbs.addEventListener("click", () => {
      isAbsolute = true;
      scaleAbs.classList.add("active"); scaleRel.classList.remove("active");
      update();
    });
    scaleRel.addEventListener("click", () => {
      isAbsolute = false;
      scaleRel.classList.add("active"); scaleAbs.classList.remove("active");
      update();
    });
  }

  function startPlay(slider, display) {
    isPlaying = true;
    document.getElementById("playBtn").textContent = "⏸ Pause";
    playTimer = setInterval(() => {
      currentYear = currentYear >= 2013 ? 1850 : currentYear + 1;
      slider.value = currentYear;
      display.textContent = currentYear;
      update();
    }, 180);
  }

  function stopPlay() {
    isPlaying = false;
    document.getElementById("playBtn").textContent = "▶ Play";
    clearInterval(playTimer);
  }

  return { init };
})();
