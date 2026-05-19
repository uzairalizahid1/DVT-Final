/**
 * dataLoader.js
 * Loads and preprocesses GlobalLandTemperaturesByCountry.csv
 * Authors: Uzair Ali Zahid & Khadija Jumani
 */

"use strict";

const DataLoader = (() => {

  // Processed data store
  let _raw      = [];   // all valid rows: { date, year, month, temp, uncertainty, country }
  let _byCountry = {};  // { countryName: [ rowObj, ... ] }
  let _countries = [];  // sorted unique country list
  let _yearExtent = [];
  let _baselineByCountry = {}; // { country: avgTemp 1951-1980 } for anomaly

  // ── Parse CSV ────────────────────────────────────────────────────────────────
  async function load(onProgress) {
    const raw = await d3.csv("GlobalLandTemperaturesByCountry.csv", (d, i) => {
      if (i % 50000 === 0 && onProgress) onProgress(i);

      const temp = parseFloat(d.AverageTemperature);
      if (isNaN(temp)) return null; // skip missing

      const date = new Date(d.dt);
      return {
        date,
        year:        date.getFullYear(),
        month:       date.getMonth() + 1,  // 1-based
        temp,
        uncertainty: parseFloat(d.AverageTemperatureUncertainty) || 0,
        country:     d.Country.trim(),
      };
    });

    _raw = raw.filter(Boolean);

    // Group by country
    _byCountry = d3.group(_raw, d => d.country);
    _countries = Array.from(_byCountry.keys()).sort();
    _yearExtent = d3.extent(_raw, d => d.year);

    // Compute baselines (1951-1980 mean per country) for anomaly mode
    _byCountry.forEach((rows, country) => {
      const base = rows.filter(r => r.year >= 1951 && r.year <= 1980);
      _baselineByCountry[country] = base.length ? d3.mean(base, r => r.temp) : null;
    });

    return {
      raw: _raw,
      byCountry: _byCountry,
      countries: _countries,
      yearExtent: _yearExtent,
      baselineByCountry: _baselineByCountry,
    };
  }

  // ── Annual average per country for a given year ───────────────────────────────
  function annualByCountry(year, month = 0) {
    const result = {};
    _byCountry.forEach((rows, country) => {
      const filtered = month === 0
        ? rows.filter(r => r.year === year)
        : rows.filter(r => r.year === year && r.month === month);
      if (filtered.length) {
        result[country] = d3.mean(filtered, r => r.temp);
      }
    });
    return result;
  }

  // ── Monthly series for a given country ───────────────────────────────────────
  function monthlySeries(country) {
    return (_byCountry.get(country) || []).slice().sort((a, b) => a.date - b.date);
  }

  // ── Annual series for a given country ────────────────────────────────────────
  function annualSeries(country) {
    const rows  = _byCountry.get(country) || [];
    const byYear = d3.group(rows, d => d.year);
    return Array.from(byYear, ([year, rs]) => ({
      year,
      date:  new Date(year, 0, 1),
      temp:  d3.mean(rs, r => r.temp),
      uncertainty: d3.mean(rs, r => r.uncertainty),
    })).sort((a, b) => a.year - b.year);
  }

  // ── Year × Month heatmap data for a country ─────────────────────────────────
  function heatmapData(country, startYear, endYear) {
    const rows = (_byCountry.get(country) || [])
      .filter(r => r.year >= startYear && r.year <= endYear);
    // pivot: { year, month, temp }
    return rows.map(r => ({ year: r.year, month: r.month, temp: r.temp }));
  }

  // ── Decadal average per country ──────────────────────────────────────────────
  function decadalRanking(decadeStart, topN, hottest) {
    const decadeEnd = decadeStart + 9;
    const avgs = [];
    _byCountry.forEach((rows, country) => {
      const slice = rows.filter(r => r.year >= decadeStart && r.year <= decadeEnd);
      if (slice.length >= 6) {
        avgs.push({ country, avg: d3.mean(slice, r => r.temp) });
      }
    });
    avgs.sort((a, b) => hottest ? b.avg - a.avg : a.avg - b.avg);
    return avgs.slice(0, topN);
  }

  // ── Anomaly for a country row ────────────────────────────────────────────────
  function anomaly(country, temp) {
    const base = _baselineByCountry[country];
    return base != null ? temp - base : null;
  }

  // ── Public ───────────────────────────────────────────────────────────────────
  return { load, annualByCountry, monthlySeries, annualSeries, heatmapData, decadalRanking, anomaly,
    get countries() { return _countries; },
    get yearExtent() { return _yearExtent; },
    get baselineByCountry() { return _baselineByCountry; },
  };
})();
