/**
 * utils.js
 * Shared utility functions for ClimateViz
 * Authors: Uzair Ali Zahid & Khadija Jumani
 */

"use strict";

const Utils = (() => {

  // ── Tooltip helpers ──────────────────────────────────────
  function showTooltip(el, html, event) {
    el.innerHTML = html;
    el.classList.add("visible");
    moveTooltip(el, event);
  }

  function moveTooltip(el, event) {
    const pad = 14;
    const vw  = window.innerWidth;
    const vh  = window.innerHeight;
    const tw  = el.offsetWidth  || 220;
    const th  = el.offsetHeight || 100;
    let x = event.clientX + pad;
    let y = event.clientY + pad;
    if (x + tw > vw - 10) x = event.clientX - tw - pad;
    if (y + th > vh - 10) y = event.clientY - th - pad;
    el.style.left = x + "px";
    el.style.top  = y + "px";
  }

  function hideTooltip(el) {
    el.classList.remove("visible");
  }

  // ── Rolling average ──────────────────────────────────────
  function rollingMean(data, window) {
    return data.map((d, i) => {
      const start = Math.max(0, i - Math.floor(window / 2));
      const end   = Math.min(data.length, start + window);
      const slice = data.slice(start, end).filter(v => v !== null && !isNaN(v));
      return slice.length ? d3.mean(slice) : null;
    });
  }

  // ── Color interpolators ──────────────────────────────────
  const hotColdScale = d3.scaleSequential()
    .domain([-10, 35])
    .interpolator(d3.interpolateRgbBasis([
      "#0369a1","#38bdf8","#bae6fd","#fef9c3","#fde68a",
      "#fb923c","#ef4444","#991b1b"
    ]));

  const anomalyScale = d3.scaleDiverging()
    .domain([-3, 0, 3])
    .interpolator(d3.interpolateRdBu);

  // ── Format helpers ───────────────────────────────────────
  function formatTemp(v) {
    return v == null || isNaN(v) ? "N/A" : v.toFixed(2) + "°C";
  }

  function formatYear(d) {
    return d instanceof Date ? d.getFullYear() : d;
  }

  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  // ── Debounce ─────────────────────────────────────────────
  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  // ── Country name normalizer (CSV → TopoJSON) ─────────────
  const nameMap = {
    "United States": "United States of America",
    "Congo": "Republic of the Congo",
    "Democratic Republic Of The Congo": "Democratic Republic of the Congo",
    "Tanzania": "United Republic of Tanzania",
    "Côte D'Ivoire": "Ivory Coast",
    "Guinea Bissau": "Guinea-Bissau",
    "Timor-leste": "East Timor",
    "Serbia": "Republic of Serbia",
    "A.land": "Finland",   // Åland islands → Finland
    "Åland": "Finland",
    "Burma": "Myanmar",
    "North Korea": "North Korea",
    "South Korea": "South Korea",
    "Czech Republic": "Czechia",
    "Slovak Republic": "Slovakia",
    "Bosnia And Herzegovina": "Bosnia and Herzegovina",
    "Swaziland": "eSwatini",
  };

  function normalizeCountry(name) {
    return nameMap[name] || name;
  }

  // ── Responsive SVG dimensions ─────────────────────────────
  function svgDimensions(containerId, marginPct = {}) {
    const el = document.getElementById(containerId);
    const w  = el ? el.clientWidth  : 900;
    const h  = el ? el.clientHeight : 480;
    return { width: w, height: h };
  }

  // ── Color palette for multi-line chart ───────────────────
  const LINE_COLORS = [
    "#38bdf8","#fb923c","#4ade80","#a78bfa",
    "#f87171","#fbbf24","#34d399","#f472b6",
    "#60a5fa","#e879f9","#2dd4bf","#fb7185",
  ];

  function lineColor(i) { return LINE_COLORS[i % LINE_COLORS.length]; }

  // ── Public API ───────────────────────────────────────────
  return {
    showTooltip, moveTooltip, hideTooltip,
    rollingMean, hotColdScale, anomalyScale,
    formatTemp, formatYear, MONTHS,
    debounce, normalizeCountry, svgDimensions, lineColor
  };
})();
