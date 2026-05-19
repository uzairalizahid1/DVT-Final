/**
 * heatmap.js
 * Year × Month temperature heatmap for a selected country
 * Authors: Uzair Ali Zahid & Khadija Jumani
 */

"use strict";

const Heatmap = (() => {

  let currentCountry = "Pakistan";
  let startYear = 1900;
  let endYear   = 2013;
  const tooltip = document.getElementById("hmTooltip");

  const margin = { top: 40, right: 30, bottom: 50, left: 50 };
  let svg, cellW, cellH;
  let W, H;

  // ── Init ─────────────────────────────────────────────────────────────────────
  function init() {
    populateCountrySelect();
    setupControls();
    setupSvg();
    render();
  }

  function populateCountrySelect() {
    const sel = document.getElementById("heatmapCountry");
    DataLoader.countries.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c; opt.textContent = c;
      if (c === "Pakistan") opt.selected = true;
      sel.appendChild(opt);
    });
  }

  // ── SVG setup ────────────────────────────────────────────────────────────────
  function setupSvg() {
    const cont = document.getElementById("heatmapContainer");
    W = (cont.clientWidth  || 960) - margin.left - margin.right;
    H = 440 - margin.top - margin.bottom;

    const totalH = H + margin.top + margin.bottom;

    svg = d3.select("#heatmapSvg")
      .attr("viewBox", `0 0 ${W + margin.left + margin.right} ${totalH}`)
      .attr("width", "100%")
      .attr("height", totalH)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    svg.append("g").attr("class", "axis x-axis hm-xaxis").attr("transform", `translate(0,${H})`);
    svg.append("g").attr("class", "axis y-axis hm-yaxis");
    svg.append("g").attr("class", "hm-cells");
    svg.append("g").attr("class", "hm-legend").attr("transform", `translate(0,${H + 30})`);
    svg.append("text").attr("class", "hm-title")
      .attr("x", W / 2).attr("y", -16)
      .attr("text-anchor", "middle")
      .attr("font-size", 13).attr("font-weight", 600)
      .attr("fill", "var(--text-secondary)");
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  function render() {
    const data = DataLoader.heatmapData(currentCountry, startYear, endYear);
    if (!data.length) return;

    const years  = Array.from(new Set(data.map(d => d.year))).sort((a,b) => a-b);
    const months = [1,2,3,4,5,6,7,8,9,10,11,12];

    cellW = Math.max(4, Math.floor(W / years.length));
    cellH = Math.floor(H / 12);

    // Scales
    const xScale = d3.scaleBand().domain(years).range([0, W]).padding(0.05);
    const yScale = d3.scaleBand().domain(months).range([0, H]).padding(0.08);

    const tempExtent = d3.extent(data, d => d.temp);
    const colorScale = d3.scaleSequential()
      .domain(tempExtent)
      .interpolator(d3.interpolateRgbBasis([
        "#0369a1","#38bdf8","#bae6fd","#fef9c3","#fde68a","#fb923c","#ef4444","#991b1b"
      ]));

    // Map lookup for fast access
    const lookup = {};
    data.forEach(d => { lookup[`${d.year}-${d.month}`] = d.temp; });

    // X axis (every 10 years)
    const xTicks = years.filter(y => y % 10 === 0);
    d3.select(".hm-xaxis")
      .call(d3.axisBottom(xScale).tickValues(xTicks).tickFormat(d => d));
    d3.select(".hm-xaxis").selectAll("text").attr("font-size", 9);

    // Y axis (month names)
    d3.select(".hm-yaxis")
      .call(d3.axisLeft(yScale).tickFormat(m => Utils.MONTHS[m - 1]));
    d3.select(".hm-yaxis").selectAll("text").attr("font-size", 10);

    // ─ Cells
    const allCells = [];
    years.forEach(y => {
      months.forEach(m => {
        const t = lookup[`${y}-${m}`];
        if (t != null) allCells.push({ year: y, month: m, temp: t });
      });
    });

    const cells = svg.select(".hm-cells")
      .selectAll("rect")
      .data(allCells, d => `${d.year}-${d.month}`);

    // ENTER + UPDATE
    cells.enter().append("rect")
        .attr("class", "heatmap-cell")
        .attr("rx", 2).attr("ry", 2)
        .attr("opacity", 0)
      .merge(cells)
        .attr("x",      d => xScale(d.year))
        .attr("y",      d => yScale(d.month))
        .attr("width",  xScale.bandwidth())
        .attr("height", yScale.bandwidth())
        .attr("fill",   d => colorScale(d.temp))
        .on("mouseover", (event, d) => {
          Utils.showTooltip(tooltip, `
            <div class="tt-title">${currentCountry}</div>
            <div class="tt-row"><span class="tt-key">Period</span>
              <span class="tt-val">${Utils.MONTHS[d.month-1]} ${d.year}</span></div>
            <div class="tt-row"><span class="tt-key">Temp</span>
              <span class="tt-val ${d.temp > 25 ? 'tt-hot' : d.temp < 5 ? 'tt-cold' : ''}">${Utils.formatTemp(d.temp)}</span></div>
          `, event);
        })
        .on("mousemove", e => Utils.moveTooltip(tooltip, e))
        .on("mouseout",  () => Utils.hideTooltip(tooltip))
        .transition().duration(600)
        .attr("opacity", 1);

    cells.exit().transition().duration(300).attr("opacity", 0).remove();

    // Title
    svg.select(".hm-title")
      .text(`${currentCountry} · Seasonal Temperature Heatmap (${startYear}–${endYear})`);

    // Color legend
    drawLegend(colorScale, tempExtent);
  }

  function drawLegend(scale, extent) {
    const legG  = svg.select(".hm-legend");
    legG.selectAll("*").remove();

    const steps = 120;
    const lw = Math.min(W * 0.6, 300);
    const lh = 8;
    const lx = W / 2 - lw / 2;

    legG.append("text").attr("x", lx).attr("y", -4)
      .attr("font-size", 10).attr("fill","var(--text-muted)")
      .text(extent[0].toFixed(1) + "°C");
    legG.append("text").attr("x", lx + lw).attr("y", -4)
      .attr("text-anchor","end")
      .attr("font-size", 10).attr("fill","var(--text-muted)")
      .text(extent[1].toFixed(1) + "°C");

    const lScale = d3.scaleLinear().domain([0, steps - 1]).range(extent);
    Array.from({ length: steps }, (_, i) => {
      legG.append("rect")
        .attr("x", lx + i * (lw / steps))
        .attr("y", 0)
        .attr("width", lw / steps + 0.5)
        .attr("height", lh)
        .attr("fill", scale(lScale(i)));
    });
  }

  // ── Controls ─────────────────────────────────────────────────────────────────
  function setupControls() {
    document.getElementById("heatmapCountry").addEventListener("change", e => {
      currentCountry = e.target.value;
      render();
    });

    const startSlider = document.getElementById("hmStartYear");
    const endSlider   = document.getElementById("hmEndYear");

    startSlider.addEventListener("input", () => {
      startYear = +startSlider.value;
      document.getElementById("hmStartDisplay").textContent = startYear;
      if (startYear >= endYear) endSlider.value = startYear + 10;
      endYear = +endSlider.value;
      document.getElementById("hmEndDisplay").textContent = endYear;
      render();
    });
    endSlider.addEventListener("input", () => {
      endYear = +endSlider.value;
      document.getElementById("hmEndDisplay").textContent = endYear;
      render();
    });
  }

  return { init };
})();
