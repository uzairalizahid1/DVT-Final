/**
 * ranking.js
 * Animated horizontal bar chart – Hottest / Coldest countries by decade
 * Authors: Uzair Ali Zahid & Khadija Jumani
 */

"use strict";

const Ranking = (() => {

  let decade    = 2000;
  let topN      = 15;
  let showHot   = true;
  const tooltip = document.getElementById("rankTooltip");

  const margin = { top: 20, right: 120, bottom: 40, left: 160 };
  let svg, W, H;

  // ── Init ─────────────────────────────────────────────────────────────────────
  function init() {
    setupSvg();
    setupControls();
    render();
  }

  function setupSvg() {
    const cont = document.getElementById("rankingContainer");
    W = (cont.clientWidth  || 960) - margin.left - margin.right;
    H = 520 - margin.top - margin.bottom;

    const totalH = H + margin.top + margin.bottom;

    svg = d3.select("#rankingSvg")
      .attr("viewBox", `0 0 ${W + margin.left + margin.right} ${totalH}`)
      .attr("width", "100%")
      .attr("height", totalH)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    svg.append("g").attr("class","axis x-axis rank-x").attr("transform",`translate(0,${H})`);
    svg.append("g").attr("class","axis y-axis rank-y");
    svg.append("g").attr("class","rank-bars");
    svg.append("g").attr("class","rank-labels-val");
    svg.append("text").attr("class","rank-title")
      .attr("x", W / 2).attr("y", -8)
      .attr("text-anchor","middle")
      .attr("font-size", 13).attr("font-weight", 700)
      .attr("fill","var(--text-secondary)");
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  function render() {
    const data = DataLoader.decadalRanking(decade, topN, showHot);
    if (!data.length) return;

    const maxTemp = d3.max(data, d => Math.abs(d.avg));

    const xScale = d3.scaleLinear()
      .domain([0, maxTemp + 2])
      .range([0, W]).nice();

    const yScale = d3.scaleBand()
      .domain(data.map(d => d.country))
      .range([0, H]).padding(0.25);

    const colorScale = d3.scaleSequential()
      .domain(d3.extent(data, d => d.avg))
      .interpolator(showHot
        ? d3.interpolateRgbBasis(["#fde68a","#fb923c","#ef4444","#991b1b"])
        : d3.interpolateRgbBasis(["#0369a1","#38bdf8","#bae6fd"])
      );

    // ─ Axes
    svg.select(".rank-x")
      .transition().duration(500)
      .call(d3.axisBottom(xScale).ticks(6).tickFormat(d => d + "°C"));

    svg.select(".rank-y")
      .transition().duration(500)
      .call(d3.axisLeft(yScale));

    // ─ Bars
    const bars = svg.select(".rank-bars")
      .selectAll(".rank-bar")
      .data(data, d => d.country);

    // ENTER
    bars.enter().append("rect")
        .attr("class","rank-bar")
        .attr("x", 0)
        .attr("y",     d => yScale(d.country))
        .attr("width", 0)
        .attr("height", yScale.bandwidth())
        .attr("rx", 4).attr("ry", 4)
        .attr("fill", d => colorScale(d.avg))
        .on("mouseover", (event, d) => {
          Utils.showTooltip(tooltip, `
            <div class="tt-title">${d.country}</div>
            <div class="tt-row"><span class="tt-key">Decade</span>
              <span class="tt-val">${decade}s</span></div>
            <div class="tt-row"><span class="tt-key">Avg Temp</span>
              <span class="tt-val ${showHot ? 'tt-hot' : 'tt-cold'}">${Utils.formatTemp(d.avg)}</span></div>
          `, event);
        })
        .on("mousemove", e => Utils.moveTooltip(tooltip, e))
        .on("mouseout",  () => Utils.hideTooltip(tooltip))
      .merge(bars)
        .transition().duration(700).ease(d3.easeCubicOut)
        .attr("y",      d => yScale(d.country))
        .attr("width",  d => xScale(Math.abs(d.avg)))
        .attr("height", yScale.bandwidth())
        .attr("fill",   d => colorScale(d.avg));

    bars.exit().transition().duration(400).attr("width", 0).remove();

    // ─ Value labels
    const labels = svg.select(".rank-labels-val")
      .selectAll(".val-label")
      .data(data, d => d.country);

    labels.enter().append("text")
        .attr("class","val-label rank-value")
        .attr("x", 4).attr("y", d => yScale(d.country) + yScale.bandwidth() / 2)
        .attr("dy","0.35em")
        .attr("opacity", 0)
      .merge(labels)
        .transition().duration(700)
        .attr("x", d => xScale(Math.abs(d.avg)) + 6)
        .attr("y", d => yScale(d.country) + yScale.bandwidth() / 2)
        .attr("opacity", 1)
        .text(d => d.avg.toFixed(1) + "°C");

    labels.exit().transition().duration(400).attr("opacity",0).remove();

    // ─ Title
    svg.select(".rank-title")
      .text(`${showHot ? "🔥 Hottest" : "❄️ Coldest"} Countries · ${decade}s (Top ${topN})`);
  }

  // ── Controls ─────────────────────────────────────────────────────────────────
  function setupControls() {
    const decadeSlider = document.getElementById("rankDecade");
    const decadeDisp   = document.getElementById("rankDecadeDisplay");
    const hotBtn       = document.getElementById("showHottest");
    const coldBtn      = document.getElementById("showColdest");

    decadeSlider.addEventListener("input", () => {
      decade = +decadeSlider.value;
      decadeDisp.textContent = decade + "s";
      render();
    });

    hotBtn.addEventListener("click", () => {
      showHot = true;
      hotBtn.classList.add("active");
      coldBtn.classList.remove("active");
      render();
    });
    coldBtn.addEventListener("click", () => {
      showHot = false;
      coldBtn.classList.add("active");
      hotBtn.classList.remove("active");
      render();
    });

    document.getElementById("topNSelect").addEventListener("change", e => {
      topN = +e.target.value;
      render();
    });
  }

  return { init };
})();
