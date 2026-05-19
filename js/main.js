/**
 * main.js
 * Application entry point – loads data, bootstraps all visualizations,
 * handles navigation and scroll animations.
 * Authors: Uzair Ali Zahid & Khadija Jumani
 */

"use strict";

(async function App() {

  // ─── Set up scroll reveal IMMEDIATELY so sections animate in even if
  //     chart inits are slow. Sections start visible; this adds the fade.
  setupScrollReveal();

  // ─── Loading progress ──────────────────────────────────────────────────────
  const loaderBar     = document.getElementById("loaderBar");
  const loaderPercent = document.getElementById("loaderPercent");

  function setProgress(pct) {
    if (loaderBar)     loaderBar.style.width     = pct + "%";
    if (loaderPercent) loaderPercent.textContent = Math.round(pct) + "%";
  }

  let fakeProgress = 0;
  const fakeTick = setInterval(() => {
    if (fakeProgress < 85) {
      fakeProgress += Math.random() * 3;
      setProgress(Math.min(fakeProgress, 85));
    }
  }, 150);

  // ─── Load CSV data ─────────────────────────────────────────────────────────
  let dataset;
  try {
    dataset = await DataLoader.load((rowIdx) => {
      const approx = Math.min(80, (rowIdx / 580000) * 80);
      fakeProgress = Math.max(fakeProgress, approx);
      setProgress(fakeProgress);
    });
  } catch (err) {
    clearInterval(fakeTick);
    const loader = document.getElementById("loader");
    if (loader) {
      loader.innerHTML = `
        <div style="text-align:center;padding:40px;max-width:500px;">
          <div style="font-size:3rem">⚠️</div>
          <h2 style="color:#f87171;margin:12px 0 8px;font-family:'Space Grotesk',sans-serif;">Failed to load data</h2>
          <p style="color:#94a3b8;line-height:1.7;">
            Make sure <code style="background:#1a2236;padding:2px 6px;border-radius:4px;">GlobalLandTemperaturesByCountry.csv</code>
            is in the same folder as <code style="background:#1a2236;padding:2px 6px;border-radius:4px;">index.html</code>,
            and that you are running via a local server (VS Code Live Server, or <code>python -m http.server 8080</code>).
          </p>
          <p style="color:#475569;font-size:0.8rem;margin-top:16px;">${err.message}</p>
        </div>`;
    }
    return;
  }

  // ─── Finish loading bar ────────────────────────────────────────────────────
  clearInterval(fakeTick);
  setProgress(100);
  await new Promise(r => setTimeout(r, 350));
  const loader = document.getElementById("loader");
  if (loader) loader.classList.add("hidden");

  // ─── Update hero stats ─────────────────────────────────────────────────────
  const countries = dataset.countries;
  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setEl("heroCountries",      countries.length);
  setEl("statCountries",      countries.length);
  setEl("statRows",           (dataset.raw.length / 1000).toFixed(0) + "K");
  setEl("countryCountBadge",  countries.length + " Countries");

  // ─── Init each visualization independently (errors don't block others) ────
  try { await Choropleth.init(); } catch (e) { console.error("Choropleth failed:", e); }
  try { TimeSeries.init();       } catch (e) { console.error("TimeSeries failed:", e); }
  try { Heatmap.init();          } catch (e) { console.error("Heatmap failed:", e); }
  try { Ranking.init();          } catch (e) { console.error("Ranking failed:", e); }

  // ─── Hero spark line ───────────────────────────────────────────────────────
  try { drawHeroSpark(dataset.raw); } catch (e) { /* non-critical */ }

  // ─── Sticky header shadow ──────────────────────────────────────────────────
  window.addEventListener("scroll", () => {
    const h = document.getElementById("siteHeader");
    if (h) h.classList.toggle("scrolled", window.scrollY > 40);
  });

  // ─── Nav highlight on scroll ───────────────────────────────────────────────
  setupNavHighlight();

  // ─── Smooth anchor links ───────────────────────────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener("click", e => {
      const target = document.querySelector(a.getAttribute("href"));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // HERO SPARK LINE
  // ───────────────────────────────────────────────────────────────────────────
  function drawHeroSpark(raw) {
    const proxyCountries = ["Pakistan","India","Brazil","China","United States"];
    const byYear = {};
    raw.forEach(r => {
      if (!proxyCountries.includes(r.country)) return;
      if (!byYear[r.year]) byYear[r.year] = [];
      byYear[r.year].push(r.temp);
    });

    const series = Object.entries(byYear)
      .filter(([y]) => +y >= 1850 && +y <= 2013)
      .map(([y, vals]) => ({ year: +y, temp: d3.mean(vals) }))
      .sort((a, b) => a.year - b.year);

    const container = document.getElementById("heroMiniChart");
    if (!container || !series.length) return;
    const W = container.clientWidth  || 360;
    const H = container.clientHeight || 200;
    const m = { top: 10, right: 10, bottom: 18, left: 10 };
    const iW = W - m.left - m.right;
    const iH = H - m.top  - m.bottom;

    const xS = d3.scaleLinear().domain([1850, 2013]).range([0, iW]);
    const yS = d3.scaleLinear().domain(d3.extent(series, d => d.temp)).range([iH, 0]);

    const line = d3.line()
      .x(d => xS(d.year)).y(d => yS(d.temp))
      .curve(d3.curveCatmullRom.alpha(0.5));

    const area = d3.area()
      .x(d => xS(d.year)).y0(iH).y1(d => yS(d.temp))
      .curve(d3.curveCatmullRom.alpha(0.5));

    const svg = d3.select(container).append("svg").attr("width", W).attr("height", H);

    const defs = svg.append("defs");
    const grad = defs.append("linearGradient").attr("id","heroGrad").attr("gradientTransform","rotate(90)");
    grad.append("stop").attr("offset","0%").attr("stop-color","#38bdf8").attr("stop-opacity",0.35);
    grad.append("stop").attr("offset","100%").attr("stop-color","#38bdf8").attr("stop-opacity",0);

    const g = svg.append("g").attr("transform",`translate(${m.left},${m.top})`);
    g.append("path").datum(series).attr("fill","url(#heroGrad)").attr("d", area);
    g.append("path").datum(series).attr("fill","none").attr("stroke","#38bdf8").attr("stroke-width",2).attr("d",line);
    svg.append("text").attr("x",W/2).attr("y",H-2).attr("text-anchor","middle")
      .attr("font-size",9).attr("fill","rgba(148,163,184,0.45)")
      .text("Avg Temp Trend 1850–2013 (Pakistan·India·Brazil·China·USA)");
  }

  // ───────────────────────────────────────────────────────────────────────────
  // NAV HIGHLIGHT
  // ───────────────────────────────────────────────────────────────────────────
  function setupNavHighlight() {
    const sections = [
      { id: "section-overview",   key: "overview"   },
      { id: "section-choropleth", key: "choropleth" },
      { id: "section-timeseries", key: "timeseries" },
      { id: "section-heatmap",    key: "heatmap"    },
      { id: "section-ranking",    key: "ranking"    },
    ];
    const links = document.querySelectorAll(".nav-link");

    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const matched = sections.find(s => s.id === entry.target.id);
          if (matched) {
            links.forEach(l => l.classList.remove("active"));
            const al = document.querySelector(`.nav-link[data-section="${matched.key}"]`);
            if (al) al.classList.add("active");
          }
        }
      });
    }, { threshold: 0.3 });

    sections.forEach(s => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // SCROLL REVEAL  (called at top of App() before any async work)
  // ───────────────────────────────────────────────────────────────────────────
  function setupScrollReveal() {
    // Mark all viz-sections as hidden first (sections are visible by CSS default)
    document.querySelectorAll(".viz-section").forEach(el => {
      el.classList.add("animate-hidden");
    });

    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });

    document.querySelectorAll(".viz-section").forEach(el => obs.observe(el));
  }

})();
