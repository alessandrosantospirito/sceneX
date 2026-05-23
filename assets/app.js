const state = {
  data: null,
  page: "models",
  benchmark: "vg150",
  architecture: "all",
  curation: "best_version",
  minEpochs: "0",
  recency: "all",
  chartMetric: "score",
  lineMetric: "score",
  trendLines: ["overall"],
  curveSmoothing: "20",
  tableSortKey: "score",
  tableSortDirection: "desc",
  expandedRunId: null,
  selectedRunIds: [],
  currentRunId: null,
  runDataset: null,
  runPreviewId: null,
  comparisonHoverRunId: null,
  comparisonPointPanelOpen: false,
  comparisonModelsOpen: false,
  dataManifest: null,
  evaluationExamples: null,
  evaluationExamplesCacheKey: null,
  evaluationExamplesDataset: null,
  evaluationExamplesError: null,
  evaluationExamplesErrorKey: null,
  evaluationExamplesLoading: false,
  evaluationExamplesPromise: null,
  evaluationArchitecture: null,
  evaluationDataset: null,
  evaluationRunId: "best",
  evaluationSortMetric: "triplet_f1",
  evaluationSortDirection: "desc",
  evaluationVisibleCount: 30,
  evaluationImagesPerRow: 2,
  evaluationSettingsOpen: false,
  evaluationSettingsController: null,
  evaluationModelFilterOpen: false,
  evaluationModelFilterController: null,
  articles: [],
  currentArticleId: null,
};

const colors = ["#23b8bb", "#7b8794", "#546a7b", "#8b7f66", "#876f84", "#8d6b63", "#5d7f73"];
const lineColors = ["#23b8bb", "#4f6f8f", "#5b7c62", "#8b6f3f", "#756286", "#7a8087", "#8a5e58"];
const curationOptions = [
  ["best_version", "Best per version"],
  ["latest_version", "Latest per version"],
  ["best_exact", "Best per exact hash"],
  ["all", "All evaluated runs"],
];
const epochOptions = [
  ["0", "All"],
  ["51", "51+"],
  ["100", "100+"],
  ["150", "150+"],
  ["200", "200+"],
];
const recencyOptions = [
  ["all", "All"],
  ["7", "Last 7 days"],
  ["30", "Last 30 days"],
  ["90", "Last 90 days"],
];
const smoothingOptions = [
  ["raw", "Raw"],
  ["20", "20 epochs"],
  ["50", "50 epochs"],
  ["100", "100 epochs"],
];
const metricOptions = [
  ["score", "Macro F1"],
  ["triplet_f1", "Triplet F1"],
  ["triplet_precision", "Precision"],
  ["triplet_recall", "Recall"],
  ["val_accuracy", "Validation Accuracy"],
  ["best_val_macro_f1", "Best Val Macro F1"],
  ["best_val_triplet_f1", "Best Val Triplet F1"],
];
const evaluationMetricOptions = [
  ["triplet_f1", "Triplet F1"],
  ["triplet_precision", "Precision"],
  ["triplet_recall", "Recall"],
  ["macro_f1", "Macro F1"],
  ["loss", "Loss"],
  ["ground_truth_count", "Ground Truth"],
  ["predicted_count", "Predicted"],
  ["correct_count", "Correct"],
];
const evaluationGridOptions = [1, 2, 3, 4];
const pageIds = ["models", "comparison", "run", "evaluations", "articles"];
const dayMs = 24 * 60 * 60 * 1000;
const defaultBenchmarkId = "vg150";
let currentDataManifestPromise = null;

function freshLocalUrl(url) {
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  const separator = url.includes("?") ? "&" : "?";

  return `${url}${separator}dashboard_refresh=${Date.now()}`;
}

function snapshotLocalUrl(url, cacheKey) {
  if (/^https?:\/\//i.test(url) || !cacheKey) {
    return url;
  }
  const separator = url.includes("?") ? "&" : "?";

  return `${url}${separator}snapshot=${encodeURIComponent(cacheKey)}`;
}

function manifestCacheKey(manifest = state.dataManifest) {
  return manifest?.generated_at || manifest?.snapshot_date || "";
}

function manifestAssetUrl(key, fallback) {
  const manifest = state.dataManifest || {};

  return snapshotLocalUrl(manifest[key] || fallback, manifestCacheKey(manifest));
}

function h(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeDomId(value) {
  return String(value ?? "item")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "item";
}

function formatPercent(value) {
  return value == null ? "n/a" : `${(Number(value) * 100).toFixed(2)}%`;
}

function formatNumber(value, digits = 2) {
  return value == null ? "n/a" : Number(value).toFixed(digits);
}

function formatMinutes(value) {
  return value == null ? "n/a" : `${Number(value).toFixed(1)} min`;
}

function formatDate(value) {
  if (!value) {
    return "n/a";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
}

function formatDateShort(value) {
  if (!value) {
    return "n/a";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatTimelineDate(value) {
  if (!value) {
    return "n/a";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
}

function formatAxisDate(value) {
  const date = new Date(value);

  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function timestamp(run) {
  const value = new Date(run.created_at || run.training_created_at || 0).getTime();

  return Number.isFinite(value) ? value : 0;
}

function releaseDayTimestamp(run) {
  const time = timestamp(run);
  if (!time) {
    return 0;
  }
  const date = new Date(time);

  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function currentDayTimestamp() {
  const now = new Date();

  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

function plotDayTimestamp(run) {
  return releaseDayTimestamp(run) || timestamp(run);
}

function byScore(a, b) {
  return (b.score || 0) - (a.score || 0);
}

function metricLabel(id) {
  return metricOptions.find(([value]) => value === id)?.[1] || id;
}

function defaultBenchmark() {
  const benchmarks = orderedBenchmarks(state.data?.benchmarks || []);

  return benchmarks.includes(defaultBenchmarkId) ? defaultBenchmarkId : benchmarks[0] || "all";
}

function orderedBenchmarks(ids) {
  return [...ids].sort((left, right) => {
    if (left === defaultBenchmarkId) {
      return -1;
    }
    if (right === defaultBenchmarkId) {
      return 1;
    }

    return benchmarkLabel(left).localeCompare(benchmarkLabel(right));
  });
}

function defaultEvaluationDataset() {
  const datasets = evaluationDatasets();

  return datasets.includes(defaultBenchmarkId) ? defaultBenchmarkId : datasets[0] || defaultBenchmark();
}

function ensureBenchmarkSelection() {
  if (!state.data?.benchmarks?.includes(state.benchmark)) {
    state.benchmark = defaultBenchmark();
  }
}

function sitePage(key) {
  return state.data?.site?.pages?.[key] || {};
}

function architectureMetadata(run) {
  return state.data?.site?.architectures?.[run.architecture_class] || {};
}

function mergeModelPageMetadata(items) {
  const metadata = {};
  const references = [];
  items.filter(Boolean).forEach((item) => {
    Object.assign(metadata, item);
    if (Array.isArray(item.references)) {
      references.push(...item.references);
    }
  });
  if (references.length) {
    metadata.references = references;
  }

  return metadata;
}

function modelPageMetadata(run) {
  const modelPages = state.data?.site?.model_pages || {};
  const architectures = modelPages.architectures || {};
  const datasets = modelPages.datasets || {};
  const runs = modelPages.runs || {};
  const datasetPages = datasets[run.dataset] || {};

  return mergeModelPageMetadata([
    architectures[run.architecture_class],
    datasetPages[run.architecture_class],
    runs[run.architecture_lineage],
    runs[run.architecture_exact_lineage],
    runs[run.training_run_id],
    runs[run.evaluation_run_name],
    runs[run.evaluation_run_id],
  ]);
}

function renderPageMetadata() {
  const leaderboard = sitePage("leaderboard");
  const comparison = sitePage("comparison");
  const evaluations = sitePage("evaluations");
  const articles = sitePage("articles");
  document.querySelector('[data-page-link="models"]').textContent = leaderboard.nav_label || "Leaderboard";
  document.querySelector('[data-page-link="comparison"]').textContent = comparison.nav_label || "Training metrics";
  document.querySelector('[data-page-link="evaluations"]').textContent = evaluations.nav_label || "Evaluation images";
  document.querySelector('[data-page-link="articles"]').textContent = articles.nav_label || "Articles";
  document.getElementById("modelsTitle").textContent = leaderboard.title || "Leaderboard";
  document.getElementById("modelsDescription").textContent = leaderboard.description || "";
  document.getElementById("comparisonTitle").textContent = comparison.title || "Training Curves";
  document.getElementById("comparisonDescription").textContent = comparison.description || "";
  document.getElementById("evaluationsTitle").textContent = evaluations.title || "Evaluation Images";
  document.getElementById("evaluationsDescription").textContent = evaluations.description || "";
  document.getElementById("articlesTitle").textContent = articles.title || "Articles";
  document.getElementById("articlesDescription").textContent = articles.description || "";
}

function renderBenchmarkSwitches() {
  ensureBenchmarkSelection();
  const benchmarks = orderedBenchmarks(state.data.benchmarks);
  document.querySelectorAll("[data-benchmark-switch]").forEach((switcher) => {
    switcher.innerHTML = benchmarks
      .map((id) => `<button type="button" data-benchmark="${h(id)}" class="${state.benchmark === id ? "active" : ""}">${h(benchmarkLabel(id))}</button>`)
      .join("");
    switcher.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => {
        state.benchmark = button.dataset.benchmark;
        state.expandedRunId = null;
        render();
      });
    });
  });
}

function metricPlotValue(run, metricId = state.chartMetric) {
  const value = metricValue(run, metricId);

  return value == null ? null : value * 100;
}

function metricTableValue(run, metricId = state.chartMetric) {
  return formatPercent(metricValue(run, metricId));
}

function benchmarkLabel(id) {
  if (id === "all") {
    return "Benchmarks";
  }
  if (id === "vg150") {
    return "VG150";
  }
  const run = state.data.evaluations.find((item) => item.dataset === id);

  return run ? run.dataset_label : id;
}

function architectureLabel(id) {
  if (id === "all") {
    return "All architectures";
  }
  const run = state.data.evaluations.find((item) => item.architecture_class === id);

  return run ? run.architecture_class_label : id;
}

function latestTimestamp() {
  const values = state.data.evaluations.map(timestamp).filter((value) => value > 0);

  return Math.max(...values, 0);
}

function baseRuns() {
  const latest = latestTimestamp();
  const minEpochs = Number(state.minEpochs || 0);
  const recencyDays = state.recency === "all" ? null : Number(state.recency);

  return state.data.evaluations.filter((run) => {
    const benchmarkOk = state.benchmark === "all" || run.dataset === state.benchmark;
    const epochOk = (run.training_epochs || run.epochs_completed || 0) >= minEpochs;
    const time = timestamp(run);
    const recencyOk = recencyDays === null || (time > 0 && time >= latest - recencyDays * 24 * 60 * 60 * 1000);

    return benchmarkOk && epochOk && recencyOk;
  });
}

function selectedRuns() {
  return baseRuns()
    .filter((run) => {
      const architectureOk = state.architecture === "all" || run.architecture_class === state.architecture;
      let curationOk = true;
      if (state.curation === "best_version") {
        curationOk = run.is_best_in_version_lineage !== false;
      } else if (state.curation === "latest_version") {
        curationOk = run.is_latest_in_version_lineage !== false;
      } else if (state.curation === "best_exact") {
        curationOk = run.is_best_in_exact_lineage !== false;
      }

      return architectureOk && curationOk;
    });
}

function currentRun() {
  if (!state.currentRunId) {
    return null;
  }

  return state.data.evaluations.find((run) => run.evaluation_run_id === state.currentRunId) || null;
}

function metricValue(run, metric) {
  return run && run[metric] != null ? Number(run[metric]) : null;
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("sgg-theme", theme);
  document.getElementById("themeToggle").textContent = theme === "light" ? "Light" : "Dark";
}

function initTheme() {
  const stored = localStorage.getItem("sgg-theme") || "light";
  setTheme(stored);
  document.getElementById("themeToggle").addEventListener("click", () => {
    setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  });
}

function setFiltersOpen(open) {
  document.body.classList.toggle("filters-open", open);
  document.getElementById("controls").hidden = !open;
  document.querySelectorAll("[data-filter-toggle]").forEach((button) => {
    button.setAttribute("aria-expanded", String(open));
  });
}

function setComparisonModelsOpen(open) {
  state.comparisonModelsOpen = open;
  document.body.classList.toggle("comparison-models-open", open);
  const button = document.getElementById("comparisonModelsToggle");
  if (button) {
    button.setAttribute("aria-expanded", String(open));
  }
  if (open) {
    hideComparisonPointPanel(true);
  }
}

function hideComparisonPointPanel() {
  state.comparisonPointPanelOpen = false;
  const panel = document.getElementById("comparisonPointPanel");
  if (panel) {
    panel.hidden = true;
    panel.dataset.pinned = "false";
  }
}

function hideModelPointPanel() {
  const panel = document.getElementById("modelPointPanel");
  if (panel) {
    panel.hidden = true;
    panel.dataset.pinned = "false";
  }
}

function resetTransientSelections() {
  state.expandedRunId = null;
  state.selectedRunIds = [];
  state.comparisonHoverRunId = null;
  setComparisonModelsOpen(false);
  hideComparisonPointPanel();
  hideModelPointPanel();
  clearRunPreview();
}

function resetEvaluationControls() {
  state.evaluationDataset = state.data ? defaultEvaluationDataset() : null;
  state.evaluationArchitecture = state.data ? defaultEvaluationArchitecture(state.evaluationDataset) : null;
  state.evaluationRunId = "best";
  state.evaluationSortMetric = "triplet_f1";
  state.evaluationSortDirection = "desc";
  state.evaluationVisibleCount = 30;
  state.evaluationImagesPerRow = 2;
  state.evaluationSettingsOpen = false;
  state.evaluationModelFilterOpen = false;
}

function resetPageOptions() {
  state.benchmark = state.data ? defaultBenchmark() : defaultBenchmarkId;
  state.architecture = "all";
  state.curation = "best_version";
  state.minEpochs = "0";
  state.recency = "all";
  state.chartMetric = "score";
  state.lineMetric = "score";
  state.trendLines = ["overall"];
  state.curveSmoothing = "20";
  state.tableSortKey = "score";
  state.tableSortDirection = "desc";
}

function placeFilters() {
  const controls = document.getElementById("controls");
  const host = document.querySelector(`#${state.page} [data-controls-host]`);
  if (!host) {
    setFiltersOpen(false);
    return;
  }
  host.appendChild(controls);
}

function initFilterControls() {
  document.querySelectorAll("[data-filter-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      placeFilters();
      setFiltersOpen(!document.body.classList.contains("filters-open"));
    });
  });
}

function initComparisonModelsToggle() {
  const button = document.getElementById("comparisonModelsToggle");
  if (!button) {
    return;
  }
  button.addEventListener("click", () => setComparisonModelsOpen(!state.comparisonModelsOpen));
}

function initPopupDismissal() {
  document.addEventListener("pointerdown", (event) => {
    const target = event.target;
    if (state.comparisonModelsOpen && !target.closest("#comparisonModels") && !target.closest("#comparisonModelsToggle")) {
      setComparisonModelsOpen(false);
    }
    if (state.comparisonPointPanelOpen && !target.closest("#comparisonPointPanel") && !target.closest(".curve-point")) {
      hideComparisonPointPanel();
    }
    if (!target.closest("#modelPointPanel") && !target.closest("#modelPlot .point") && !target.closest(".run-row")) {
      hideModelPointPanel();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    setComparisonModelsOpen(false);
    hideComparisonPointPanel();
    hideModelPointPanel();
    clearRunPreview();
  });
}

function routeFromHash() {
  const value = (location.hash || "#models").slice(1);
  if (value.startsWith("run/")) {
    state.currentRunId = decodeURIComponent(value.slice(4));
    state.currentArticleId = null;

    return "run";
  }
  if (value.startsWith("article/")) {
    state.currentRunId = null;
    state.currentArticleId = decodeURIComponent(value.slice(8));

    return "articles";
  }
  if (value === "leaderboard" || value === "runs") {
    state.currentRunId = null;
    state.currentArticleId = null;

    return "models";
  }
  if (value.startsWith("evaluations")) {
    const params = new URLSearchParams(value.split("?")[1] || "");
    if (params.has("architecture")) {
      state.evaluationArchitecture = params.get("architecture") || null;
    }
    if (params.has("dataset")) {
      state.evaluationDataset = params.get("dataset") || null;
    }
    if (params.has("run")) {
      state.evaluationRunId = params.get("run") || "best";
    }
    state.currentRunId = null;
    state.currentArticleId = null;

    return "evaluations";
  }
  if (value === "articles") {
    state.currentRunId = null;
    state.currentArticleId = null;

    return "articles";
  }
  state.currentRunId = null;

  return value;
}

function setPage(page) {
  const nextPage = pageIds.includes(page) ? page : "models";
  const changed = state.page !== nextPage;
  state.page = nextPage;
  if (changed) {
    resetTransientSelections();
    resetPageOptions();
    if (nextPage !== "evaluations") {
      resetEvaluationControls();
    }
  }
  document.body.classList.toggle("run-mode", state.page === "run");
  document.querySelectorAll(".page").forEach((section) => section.classList.toggle("active", section.id === state.page));
  document.querySelectorAll("[data-page-link]").forEach((link) => link.classList.toggle("active", link.dataset.pageLink === state.page));
  placeFilters();
  if (state.data) {
    render();
  }
}

function initNavigation() {
  setPage(routeFromHash());
  window.addEventListener("hashchange", () => setPage(routeFromHash()));
}

function renderFilters() {
  const architectureFilter = document.getElementById("architectureFilter");
  const architectures = ["all", ...state.data.architecture_classes];
  architectureFilter.innerHTML = architectures.map((id) => `<option value="${h(id)}">${h(architectureLabel(id))}</option>`).join("");
  architectureFilter.value = state.architecture;
  architectureFilter.onchange = () => {
    state.architecture = architectureFilter.value;
    state.expandedRunId = null;
    render();
  };

  const curationFilter = document.getElementById("curationFilter");
  curationFilter.innerHTML = curationOptions.map(([id, label]) => `<option value="${h(id)}">${h(label)}</option>`).join("");
  curationFilter.value = state.curation;
  curationFilter.onchange = () => {
    state.curation = curationFilter.value;
    state.expandedRunId = null;
    render();
  };

  const epochFilter = document.getElementById("epochFilter");
  epochFilter.innerHTML = epochOptions.map(([id, label]) => `<option value="${h(id)}">${h(label)}</option>`).join("");
  epochFilter.value = state.minEpochs;
  epochFilter.onchange = () => {
    state.minEpochs = epochFilter.value;
    state.expandedRunId = null;
    render();
  };

  const recencyFilter = document.getElementById("recencyFilter");
  recencyFilter.innerHTML = recencyOptions.map(([id, label]) => `<option value="${h(id)}">${h(label)}</option>`).join("");
  recencyFilter.value = state.recency;
  recencyFilter.onchange = () => {
    state.recency = recencyFilter.value;
    state.expandedRunId = null;
    render();
  };

}

function resultTitle(run) {
  const modelPage = modelPageMetadata(run);
  const configuredTitle = modelPage.header || modelPage.title || run.paper_title;
  const internalTitle = !run.result_title || /^eval_/i.test(run.result_title) || run.result_title.includes("__") || /clean W&B run/i.test(run.result_title);

  return configuredTitle || (internalTitle ? `${run.architecture_class_label} on ${run.dataset_label}` : run.result_title);
}

function resultDescription(run) {
  const modelPage = modelPageMetadata(run);

  return (
    modelPage.summary
    || modelPage.description
    || run.result_description
    || run.paper_abstract
    || run.description
    || run.agent_summary
    || `Verified ${run.dataset_label} evaluation for ${run.architecture_lineage_label || run.architecture_label}.`
  );
}

function runTags(run) {
  const values = [
    ...(Array.isArray(run.tags) ? run.tags : []),
    ...(Array.isArray(run.wandb_tags) ? run.wandb_tags : []),
    ...(Array.isArray(run.training_tags) ? run.training_tags : []),
    ...(Array.isArray(run.metadata_tags) ? run.metadata_tags : []),
  ];

  return [...new Set(values.map((value) => String(value)).filter(Boolean))].sort();
}

function meaningfulTrendTags() {
  const datasets = new Set(state.data.benchmarks);
  const architectures = new Set(state.data.architecture_classes);
  const ignored = new Set([
    "candidate",
    "debug",
    "smoke",
    "test",
    "local_only",
    "offline-ok",
    "wandb-capsule",
  ]);

  return [...new Set(state.data.evaluations.flatMap(runTags))]
    .filter((tag) => !ignored.has(tag))
    .filter((tag) => !datasets.has(tag))
    .filter((tag) => !architectures.has(tag))
    .filter((tag) => !tag.endsWith("_minimal"))
    .filter((tag) => !tag.includes("wandb"))
    .filter((tag) => !tag.includes("clean_start"))
    .filter((tag) => !tag.startsWith("dataset:"))
    .filter((tag) => !tag.startsWith("metric_target:"))
    .filter((tag) => !tag.startsWith("model:"))
    .filter((tag) => !tag.startsWith("status:"))
    .filter((tag) => !tag.startsWith("stage:"))
    .filter((tag) => !tag.includes(":") || tag.startsWith("line:") || tag.startsWith("method:") || tag.startsWith("theme:"))
    .filter((tag) => !/^e\d+$/i.test(tag))
    .sort();
}

function trendLineOptions() {
  const options = [
    {
      id: "overall",
      label: "Overall best",
      color: lineColors[0],
      match: () => true,
    },
  ];
  state.data.architecture_classes.forEach((architecture, index) => {
    options.push({
      id: `architecture:${architecture}`,
      label: architectureLabel(architecture),
      color: lineColors[(index + 1) % lineColors.length],
      match: (run) => run.architecture_class === architecture,
    });
  });
  const tags = meaningfulTrendTags();
  tags.forEach((tag, index) => {
    options.push({
      id: `tag:${tag}`,
      label: `tag: ${tag}`,
      color: lineColors[(index + 1 + state.data.architecture_classes.length) % lineColors.length],
      match: (run) => runTags(run).includes(tag),
    });
  });

  return options;
}

function renderChartControls() {
  const chartMetric = document.getElementById("chartMetric");
  chartMetric.innerHTML = metricOptions.map(([id, label]) => `<option value="${h(id)}">${h(label)}</option>`).join("");
  chartMetric.value = state.chartMetric;
  chartMetric.onchange = () => {
    state.chartMetric = chartMetric.value;
    render();
  };

  const lineMetric = document.getElementById("lineMetric");
  lineMetric.innerHTML = metricOptions.map(([id, label]) => `<option value="${h(id)}">${h(label)}</option>`).join("");
  lineMetric.value = state.lineMetric;
  lineMetric.onchange = () => {
    state.lineMetric = lineMetric.value;
    render();
  };

  const curveSmoothing = document.getElementById("curveSmoothing");
  if (curveSmoothing) {
    curveSmoothing.innerHTML = smoothingOptions.map(([id, label]) => `<option value="${h(id)}">${h(label)}</option>`).join("");
    curveSmoothing.value = state.curveSmoothing;
    curveSmoothing.onchange = () => {
      state.curveSmoothing = curveSmoothing.value;
      renderComparisonPlot();
    };
  }

  const options = trendLineOptions();
  const selected = new Set(state.trendLines);
  document.getElementById("linePickerSummary").textContent = `${selected.size} trend line${selected.size === 1 ? "" : "s"}`;
  const toggles = document.getElementById("lineToggles");
  toggles.innerHTML = options
    .map((option) => `
      <label class="line-option">
        <input type="checkbox" value="${h(option.id)}" ${selected.has(option.id) ? "checked" : ""}>
        <span class="line-swatch" style="background:${h(option.color)}"></span>
        <span>${h(option.label)}</span>
      </label>
    `)
    .join("");
  toggles.querySelectorAll("input").forEach((input) => {
    input.addEventListener("change", () => {
      const values = [...toggles.querySelectorAll("input:checked")].map((item) => item.value);
      state.trendLines = values.length ? values : ["overall"];
      render();
    });
  });
}

function svgEl(name, attrs = {}) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));

  return element;
}

function clearSvg(svg, viewBox = "0 0 1400 660") {
  svg.innerHTML = "";
  svg.setAttribute("viewBox", viewBox);
}

function line(svg, x1, y1, x2, y2, cls = "grid-line") {
  svg.appendChild(svgEl("line", { x1, y1, x2, y2, class: cls }));
}

function text(svg, x, y, value, cls = "axis-text", anchor = "start") {
  const node = svgEl("text", { x, y, class: cls, "text-anchor": anchor });
  node.textContent = value;
  svg.appendChild(node);

  return node;
}

function yDomain(runs, metricId = state.chartMetric) {
  const values = runs.map((run) => metricPlotValue(run, metricId) || 0);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  let low = Math.max(0, Math.floor((min - 5) / 5) * 5);
  let high = Math.min(100, Math.ceil((max + 5) / 5) * 5);
  if (high - low < 10) {
    high = Math.min(100, high + 5);
    low = Math.max(0, low - 5);
  }

  return [low, high];
}

function timeDomain(runs) {
  const values = [...new Set(runs.map(releaseDayTimestamp).filter((value) => value > 0))];
  const today = currentDayTimestamp();
  if (!values.length) {
    return [today, today + dayMs];
  }
  const min = Math.min(...values);
  let max = Math.max(today, ...values);
  if (min === max) {
    max += dayMs;
  }

  return [min, max];
}

function drawTimeAxes(svg, runs, chart) {
  const [minTime, maxTime] = timeDomain(runs);
  const [yMin, yMax] = yDomain(runs);
  const xScale = (value) => chart.left + ((value - minTime) / (maxTime - minTime)) * (chart.right - chart.left);
  const yScale = (value) => chart.bottom - ((value - yMin) / (yMax - yMin)) * (chart.bottom - chart.top);

  for (let i = 0; i <= 5; i += 1) {
    const y = chart.top + ((chart.bottom - chart.top) / 5) * i;
    const value = yMax - ((yMax - yMin) / 5) * i;
    line(svg, chart.left, y, chart.right, y);
    text(svg, chart.left - 12, y + 4, `${value.toFixed(0)}%`, "axis-text", "end");
  }

  const dayCount = Math.max(1, Math.round((maxTime - minTime) / dayMs));
  const tickCount = Math.min(dayCount, 6);
  for (let i = 0; i <= tickCount; i += 1) {
    const day = Math.round((dayCount / tickCount) * i);
    const time = minTime + day * dayMs;
    const x = xScale(time);
    text(svg, x, chart.bottom + 30, formatAxisDate(time), "axis-text", "middle");
  }

  line(svg, chart.left, chart.bottom, chart.right, chart.bottom, "axis-line");
  line(svg, chart.left, chart.top, chart.left, chart.bottom, "axis-line");
  text(svg, (chart.left + chart.right) / 2, chart.bottom + 58, "RELEASE / EVALUATION DATE", "axis-text", "middle");
  text(svg, 28, (chart.top + chart.bottom) / 2, metricLabel(state.chartMetric).toUpperCase(), "axis-text", "middle").setAttribute("transform", `rotate(-90 28 ${(chart.top + chart.bottom) / 2})`);

  return { xScale, yScale };
}

function architectureColor(run) {
  const index = state.data.architecture_classes.indexOf(run.architecture_class);

  return colors[Math.max(index, 0) % colors.length];
}

function selectedRunIdSet() {
  return new Set(state.selectedRunIds);
}

function runIsSelected(runId) {
  return selectedRunIdSet().has(runId);
}

function toggleRunSelection(runId) {
  const selected = selectedRunIdSet();
  let selectedNow = false;
  if (selected.has(runId)) {
    selected.delete(runId);
  } else {
    selected.add(runId);
    selectedNow = true;
  }
  state.selectedRunIds = [...selected];

  return selectedNow;
}

function renderSelectionViews() {
  renderModelPlot();
  renderComparisonPlot();
  renderTables();
}

function selectRunFromInteraction(runId) {
  toggleRunSelection(runId);
  hideModelPointPanel();
  hideComparisonPointPanel();
  renderSelectionViews();
}

function setExpanded(run) {
  state.expandedRunId = state.expandedRunId === run.evaluation_run_id ? null : run.evaluation_run_id;
  if (state.page === "run") {
    renderRunPage();
  } else {
    renderTables();
  }
}

function defaultSortDirection(key) {
  return ["architecture_label", "dataset_label", "result_title"].includes(key) ? "asc" : "desc";
}

function setTableSort(key) {
  if (state.tableSortKey === key) {
    state.tableSortDirection = state.tableSortDirection === "asc" ? "desc" : "asc";
  } else {
    state.tableSortKey = key;
    state.tableSortDirection = defaultSortDirection(key);
  }
  state.expandedRunId = null;
  renderTables();
}

function sortValue(run, key) {
  if (key === "rank" || key === "score") {
    return Number(run.score || 0);
  }
  if (key === "architecture_label") {
    return run.architecture_label || "";
  }
  if (key === "dataset_label") {
    return run.dataset_label || "";
  }
  if (key === "triplet_f1") {
    return Number(run.triplet_f1 || 0);
  }
  if (key === "training_epochs") {
    return Number(run.training_epochs || run.epochs_completed || 0);
  }
  if (key === "compute_minutes") {
    return Number(run.compute_minutes || 0);
  }
  if (key === "created_at") {
    return timestamp(run);
  }
  if (key === "result_title") {
    return resultTitle(run);
  }

  return run[key] || "";
}

function sortedTableRuns(runs) {
  const direction = state.tableSortDirection === "asc" ? 1 : -1;

  return [...runs].sort((a, b) => {
    const left = sortValue(a, state.tableSortKey);
    const right = sortValue(b, state.tableSortKey);
    if (typeof left === "number" && typeof right === "number") {
      return (left - right) * direction || resultTitle(a).localeCompare(resultTitle(b));
    }

    return String(left).localeCompare(String(right)) * direction || byScore(a, b);
  });
}

function sortableHeader(key, label, cls = "") {
  const active = state.tableSortKey === key;
  const marker = active ? (state.tableSortDirection === "asc" ? " ↑" : " ↓") : "";

  return `<th class="${h(cls)}"><button class="sort-header" type="button" data-sort-key="${h(key)}"><span>${h(label)}</span><span class="sort-marker" aria-hidden="true">${h(marker.trim())}</span></button></th>`;
}

function bindTable(container) {
  bindRows(container);
  container.querySelectorAll(".sort-header").forEach((button) => {
    button.addEventListener("click", () => setTableSort(button.dataset.sortKey));
  });
}

function sotaCurve(runs, metricId = state.lineMetric) {
  const sorted = [...runs].sort((a, b) => timestamp(a) - timestamp(b));
  const curve = [];
  let best = null;
  sorted.forEach((run) => {
    if (!best || (metricValue(run, metricId) || 0) > (metricValue(best, metricId) || 0)) {
      best = run;
      curve.push(run);
    }
  });

  return curve;
}

function drawTrendLines(svg, activeRuns, chart, xScale, yScale) {
  const options = trendLineOptions().filter((option) => state.trendLines.includes(option.id));
  options.forEach((option) => {
    const groups = state.benchmark === "all" && option.id === "overall"
      ? state.data.benchmarks.map((dataset) => [benchmarkLabel(dataset), activeRuns.filter((run) => run.dataset === dataset && option.match(run))])
      : [[option.label, activeRuns.filter(option.match)]];
    groups.forEach(([label, runs]) => {
      const curve = sotaCurve(runs, state.lineMetric);
      if (!curve.length) {
        return;
      }
      const points = curve
        .map((run) => `${xScale(plotDayTimestamp(run))},${yScale(metricPlotValue(run) || 0)}`)
        .join(" ");
      svg.appendChild(svgEl("polyline", { points, fill: "none", stroke: option.color, "stroke-width": 2.2 }));
      curve.forEach((run, index) => {
        const x = xScale(plotDayTimestamp(run));
        const y = yScale(metricPlotValue(run) || 0);
        svg.appendChild(svgEl("rect", { x: x - 4, y: y - 4, width: 8, height: 8, fill: option.color }));
        if (index === curve.length - 1 && !runIsSelected(run.evaluation_run_id)) {
          labelTopRight(svg, chart, x, y, `${specificRunLabel(run)}: ${metricTableValue(run, state.lineMetric)}`);
        }
      });
    });
  });
}

function selectedPointLabel(run) {
  return `${specificRunLabel(run)}: ${metricTableValue(run, state.chartMetric)}`;
}

function specificRunLabel(run) {
  return run.architecture_lineage_label || run.architecture_label || resultTitle(run);
}

function labelTopRight(svg, chart, x, y, value) {
  const labelX = x + 10;
  const labelY = Math.max(y - 10, chart.top + 14);

  return text(svg, labelX, labelY, value, "plot-label");
}

function removePreviewLabel(svg, key) {
  svg.querySelectorAll("[data-preview-label]").forEach((node) => {
    if (!key || node.dataset.previewLabel === key) {
      node.remove();
    }
  });
}

function showPreviewLabel(svg, key, chart, x, y, value) {
  removePreviewLabel(svg, key);
  const node = labelTopRight(svg, chart, x, y, value);
  node.dataset.previewLabel = key;
  node.classList.add("plot-preview-label");

  return node;
}

function setRunPreview(runId, previewed) {
  const id = String(runId || "");
  document.querySelectorAll(".run-row[data-row-run-id]").forEach((row) => {
    row.classList.toggle("is-previewed", previewed && row.dataset.rowRunId === id);
  });
  document.querySelectorAll(".comparison-models button[data-run-id]").forEach((button) => {
    button.classList.toggle("is-previewed", previewed && button.dataset.runId === id);
  });
}

function clearRunPreview() {
  state.comparisonHoverRunId = null;
  setRunPreview("", false);
  ["modelPlot", "comparisonPlot"].forEach((svgId) => {
    const svg = document.getElementById(svgId);
    if (svg) {
      removePreviewLabel(svg);
    }
  });
  const comparisonSvg = document.getElementById("comparisonPlot");
  if (comparisonSvg) {
    applyComparisonHighlight(null);
  }
}

function runById(runId) {
  return state.data?.evaluations.find((run) => run.evaluation_run_id === runId) || null;
}

function chartBounds() {
  return { left: 96, right: 1352, top: 50, bottom: 570 };
}

function svgRunNodes(svg, selector, runId) {
  return [...svg.querySelectorAll(selector)].filter((node) => node.dataset.runId === runId);
}

function showModelRunPreview(runId) {
  const run = runById(runId);
  const svg = document.getElementById("modelPlot");
  if (!run || !svg) {
    return;
  }
  showModelPointPanel(run, false);
  if (runIsSelected(runId)) {
    return;
  }
  const point = svgRunNodes(svg, ".point[data-run-id]", runId)[0];
  if (!point) {
    return;
  }
  showPreviewLabel(
    svg,
    `model:${runId}`,
    chartBounds(),
    Number(point.getAttribute("cx")),
    Number(point.getAttribute("cy")),
    selectedPointLabel(run),
  );
}

function hideModelRunPreview(runId) {
  const svg = document.getElementById("modelPlot");
  if (svg) {
    removePreviewLabel(svg, `model:${runId}`);
  }
  hideModelPointPanel();
}

function comparisonRunLabel(run, metricKey, row) {
  return `${specificRunLabel(run)}: ${formatHistoryMetric(metricKey, row[metricKey])}`;
}

function showComparisonRunPreview(runId) {
  const run = runById(runId);
  const svg = document.getElementById("comparisonPlot");
  const metricKey = historyMetricKey();
  const curve = run ? comparisonCurve(run, metricKey) : [];
  if (!run || !svg || !curve.length) {
    return;
  }
  state.comparisonHoverRunId = runId;
  applyComparisonHighlight(runId);
  const point = svgRunNodes(svg, ".curve-point[data-run-id]", runId).at(-1);
  const [row] = curve[curve.length - 1];
  showComparisonPointPanel(run, row, historyPlotValue(row, metricKey), metricKey, false);
  if (runIsSelected(runId)) {
    return;
  }
  if (!point) {
    return;
  }
  showPreviewLabel(
    svg,
    `comparison:${runId}`,
    chartBounds(),
    Number(point.getAttribute("cx")),
    Number(point.getAttribute("cy")),
    comparisonRunLabel(run, metricKey, row),
  );
}

function hideComparisonRunPreview(runId) {
  const svg = document.getElementById("comparisonPlot");
  if (svg) {
    removePreviewLabel(svg, `comparison:${runId}`);
  }
  state.comparisonHoverRunId = null;
  applyComparisonHighlight(null);
  hideComparisonPointPanel();
}

function drawSotaChart(svgId, contextRuns, activeRuns) {
  const svg = document.getElementById(svgId);
  clearSvg(svg);
  if (!contextRuns.length) {
    text(svg, 700, 330, "No evaluated runs match the filters", "plot-label", "middle");
    return;
  }

  const chart = { left: 96, right: 1352, top: 50, bottom: 570 };
  const { xScale, yScale } = drawTimeAxes(svg, contextRuns, chart);
  const selected = selectedRunIdSet();
  const activeIds = new Set(activeRuns.map((run) => run.evaluation_run_id));

  contextRuns.forEach((run) => {
    const active = activeIds.has(run.evaluation_run_id);
    const runSelected = selected.has(run.evaluation_run_id);
    const x = xScale(plotDayTimestamp(run));
    const y = yScale(metricPlotValue(run) || 0);
    const point = svgEl("circle", {
      cx: x,
      cy: y,
      r: active ? 5 : 3.5,
      fill: active || runSelected ? architectureColor(run) : "var(--dim)",
      opacity: active ? 1 : 0.34,
      stroke: runSelected ? "var(--accent-strong)" : "none",
      "stroke-width": runSelected ? 1.6 : 0,
      class: "point",
      "data-run-id": run.evaluation_run_id,
    });
    point.addEventListener("click", () => {
      selectRunFromInteraction(run.evaluation_run_id, "models");
    });
    point.addEventListener("mouseenter", () => {
      setRunPreview(run.evaluation_run_id, true);
      showModelRunPreview(run.evaluation_run_id);
    });
    point.addEventListener("mouseleave", () => {
      setRunPreview(run.evaluation_run_id, false);
      hideModelRunPreview(run.evaluation_run_id);
    });
    point.addEventListener("focus", () => {
      setRunPreview(run.evaluation_run_id, true);
      showModelRunPreview(run.evaluation_run_id);
    });
    point.addEventListener("blur", () => {
      setRunPreview(run.evaluation_run_id, false);
      hideModelRunPreview(run.evaluation_run_id);
    });
    svg.appendChild(point);
    if (runSelected) {
      labelTopRight(svg, chart, x, y, selectedPointLabel(run));
    }
  });

  drawTrendLines(svg, activeRuns, chart, xScale, yScale);
}

function renderModelPlot() {
  drawSotaChart("modelPlot", baseRuns().sort((a, b) => timestamp(a) - timestamp(b)), selectedRuns());
}

function historyMetricKey() {
  const mapping = {
    score: "val_macro_f1",
    triplet_f1: "val_triplet_f1",
    triplet_precision: "val_triplet_precision",
    triplet_recall: "val_triplet_recall",
    val_accuracy: "val_accuracy",
    best_val_macro_f1: "val_macro_f1",
    best_val_triplet_f1: "val_triplet_f1",
  };

  return mapping[state.chartMetric] || "val_macro_f1";
}

function historyMetricLabel(key) {
  const labels = {
    val_macro_f1: "Validation Macro F1",
    val_triplet_f1: "Validation Triplet F1",
    val_triplet_precision: "Validation Precision",
    val_triplet_recall: "Validation Recall",
    val_accuracy: "Validation Accuracy",
    val_loss: "Validation Loss",
  };

  return labels[key] || key;
}

function historyPlotValue(row, key) {
  if (row[key] == null) {
    return null;
  }

  return key.endsWith("loss") ? Number(row[key]) : Number(row[key]) * 100;
}

function historyRuns() {
  return selectedRuns().filter((run) => Array.isArray(run.training_history) && run.training_history.length);
}

function averageRows(rows, key) {
  const values = rows.map((row) => row[key]).filter((value) => value != null).map(Number);
  if (!values.length) {
    return null;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

function smoothedHistory(run) {
  const rows = run.training_history.filter((row) => Number(row.epoch) >= 0);
  if (state.curveSmoothing === "raw") {
    return rows;
  }
  const size = Number(state.curveSmoothing);
  const groups = new Map();
  rows.forEach((row) => {
    const bucket = Math.ceil(Number(row.epoch) / size);
    const items = groups.get(bucket) || [];
    items.push(row);
    groups.set(bucket, items);
  });

  return [...groups.entries()].map(([bucket, items]) => ({
    epoch: Math.min(bucket * size, Number(items[items.length - 1].epoch)),
    epoch_start: Number(items[0].epoch),
    epoch_end: Number(items[items.length - 1].epoch),
    train_loss: averageRows(items, "train_loss"),
    val_loss: averageRows(items, "val_loss"),
    val_accuracy: averageRows(items, "val_accuracy"),
    val_macro_f1: averageRows(items, "val_macro_f1"),
    val_triplet_f1: averageRows(items, "val_triplet_f1"),
    val_triplet_precision: averageRows(items, "val_triplet_precision"),
    val_triplet_recall: averageRows(items, "val_triplet_recall"),
  }));
}

function formatHistoryMetric(key, value) {
  return key.endsWith("loss") ? formatNumber(value, 4) : formatPercent(value);
}

function comparisonCurve(run, metricKey) {
  return smoothedHistory(run)
    .map((row) => [row, historyPlotValue(row, metricKey)])
    .filter(([row, value]) => Number(row.epoch) >= 0 && value != null);
}

function applyComparisonHighlight(runId) {
  const svg = document.getElementById("comparisonPlot");
  const selected = selectedRunIdSet();
  const active = runId || state.comparisonHoverRunId;
  svg.querySelectorAll("[data-run-id]").forEach((node) => {
    const runSelected = selected.has(node.dataset.runId);
    if (node.classList.contains("curve-line")) {
      node.setAttribute("stroke-width", runSelected ? "2.4" : active && node.dataset.runId === active ? "2.2" : "1.9");
    }
  });
  setRunPreview(active, Boolean(active));
  document.querySelectorAll(".comparison-models button").forEach((button) => {
    button.classList.toggle("active", selected.has(button.dataset.runId));
    button.classList.toggle("is-previewed", button.dataset.runId === active);
  });
}

function comparisonPanelValue(metricKey, value) {
  return metricKey.endsWith("loss") ? formatNumber(value, 4) : `${Number(value).toFixed(2)}%`;
}

function modelPointPanelMarkup(run) {
  return `
    <h2>${h(specificRunLabel(run))}</h2>
    <p>${h(run.dataset_label)} / ${h(formatDateShort(run.created_at))}</p>
    <dl>
      <div><dt>${h(metricLabel(state.chartMetric))}</dt><dd>${h(metricTableValue(run, state.chartMetric))}</dd></div>
      <div><dt>Macro F1</dt><dd>${h(formatPercent(run.score))}</dd></div>
      <div><dt>Triplet F1</dt><dd>${h(formatPercent(run.triplet_f1))}</dd></div>
      <div><dt>Epochs</dt><dd>${h(formatNumber(run.training_epochs, 0))}</dd></div>
    </dl>
  `;
}

function showModelPointPanel(run) {
  const panel = document.getElementById("modelPointPanel");
  if (!panel) {
    return;
  }
  panel.innerHTML = modelPointPanelMarkup(run);
  panel.hidden = false;
  panel.dataset.pinned = "false";
}

function showComparisonPointPanel(run, row, value, metricKey) {
  const panel = document.getElementById("comparisonPointPanel");
  if (!panel) {
    return;
  }
  state.comparisonPointPanelOpen = true;
  panel.innerHTML = `
    <h2>${h(specificRunLabel(run))}</h2>
    <p>${h(run.dataset_label)} / epoch ${h(row.epoch)}</p>
    <dl>
      <div><dt>${h(historyMetricLabel(metricKey))}</dt><dd>${h(comparisonPanelValue(metricKey, value))}</dd></div>
      <div><dt>Macro F1</dt><dd>${h(formatPercent(row.val_macro_f1))}</dd></div>
      <div><dt>Triplet F1</dt><dd>${h(formatPercent(row.val_triplet_f1))}</dd></div>
      <div><dt>Loss</dt><dd>${h(formatNumber(row.val_loss, 4))}</dd></div>
    </dl>
  `;
  panel.hidden = false;
  panel.dataset.pinned = "false";
}

function renderComparisonModels(runs) {
  const container = document.getElementById("comparisonModels");
  const metricKey = historyMetricKey();
  if (!runs.length) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = `
    <h2>Models</h2>
    ${runs.map((run) => {
      const curve = comparisonCurve(run, metricKey);
      const row = curve.length ? curve[curve.length - 1][0] : null;
      return `
        <button type="button" data-run-id="${h(run.evaluation_run_id)}" class="${runIsSelected(run.evaluation_run_id) ? "active" : ""}" aria-pressed="${runIsSelected(run.evaluation_run_id) ? "true" : "false"}">
          <span>${h(run.architecture_label)}</span>
          <small>${h(run.dataset_label)} / ${h(formatHistoryMetric(metricKey, row ? row[metricKey] : null))} / loss ${h(formatNumber(row?.val_loss, 4))}</small>
        </button>
      `;
    }).join("")}
  `;
  container.querySelectorAll("button").forEach((button) => {
    button.addEventListener("mouseenter", () => {
      state.comparisonHoverRunId = button.dataset.runId;
      setRunPreview(button.dataset.runId, true);
      applyComparisonHighlight(null);
    });
    button.addEventListener("mouseleave", () => {
      state.comparisonHoverRunId = null;
      setRunPreview(button.dataset.runId, false);
      applyComparisonHighlight(null);
    });
    button.addEventListener("click", () => {
      selectRunFromInteraction(button.dataset.runId, "comparison");
    });
  });
}

function renderComparisonPlot() {
  const svg = document.getElementById("comparisonPlot");
  clearSvg(svg);
  const runs = historyRuns();
  const metricKey = historyMetricKey();
  if (!runs.length) {
    text(svg, 700, 330, "No exported training histories match the filters", "plot-label", "middle");
    renderComparisonModels(runs);
    return;
  }

  const chart = { left: 96, right: 1352, top: 50, bottom: 570 };
  const points = runs.flatMap((run) => comparisonCurve(run, metricKey).map(([row, value]) => [run, row, value]));
  if (!points.length) {
    text(svg, 700, 330, `No ${historyMetricLabel(metricKey)} history is exported`, "plot-label", "middle");
    renderComparisonModels(runs);
    return;
  }
  const maxEpoch = Math.max(...points.map(([, row]) => Number(row.epoch)), 1);
  const values = points.map(([, , value]) => Number(value));
  let yMin = Math.min(...values);
  let yMax = Math.max(...values);
  if (!metricKey.endsWith("loss")) {
    yMin = Math.max(0, Math.floor((yMin - 5) / 5) * 5);
    yMax = Math.min(100, Math.ceil((yMax + 5) / 5) * 5);
  }
  if (yMax === yMin) {
    yMax += metricKey.endsWith("loss") ? 0.1 : 5;
    yMin = Math.max(0, yMin - (metricKey.endsWith("loss") ? 0.1 : 5));
  }
  const xScale = (value) => chart.left + (value / Math.max(maxEpoch, 1)) * (chart.right - chart.left);
  const yScale = (value) => chart.bottom - ((value - yMin) / (yMax - yMin)) * (chart.bottom - chart.top);

  for (let i = 0; i <= 5; i += 1) {
    const y = chart.top + ((chart.bottom - chart.top) / 5) * i;
    const value = yMax - ((yMax - yMin) / 5) * i;
    line(svg, chart.left, y, chart.right, y);
    text(svg, chart.left - 12, y + 4, metricKey.endsWith("loss") ? value.toFixed(2) : `${value.toFixed(0)}%`, "axis-text", "end");
  }
  for (let i = 0; i <= 5; i += 1) {
    const epoch = (maxEpoch / 5) * i;
    text(svg, xScale(epoch), chart.bottom + 30, `${Math.round(epoch)}`, "axis-text", "middle");
  }
  line(svg, chart.left, chart.bottom, chart.right, chart.bottom, "axis-line");
  line(svg, chart.left, chart.top, chart.left, chart.bottom, "axis-line");
  text(svg, (chart.left + chart.right) / 2, chart.bottom + 58, "EPOCH", "axis-text", "middle");
  text(svg, 28, (chart.top + chart.bottom) / 2, historyMetricLabel(metricKey).toUpperCase(), "axis-text", "middle").setAttribute("transform", `rotate(-90 28 ${(chart.top + chart.bottom) / 2})`);

  runs.forEach((run) => {
    const color = architectureColor(run);
    const curve = comparisonCurve(run, metricKey);
    if (!curve.length) {
      return;
    }
    const selected = runIsSelected(run.evaluation_run_id);
    const path = curve.map(([row, value]) => `${xScale(Number(row.epoch))},${yScale(Number(value))}`).join(" ");
    svg.appendChild(svgEl("polyline", {
      points: path,
      fill: "none",
      stroke: color,
      "stroke-width": selected ? 2.4 : 1.9,
      opacity: 0.72,
      class: "curve-line",
      "data-run-id": run.evaluation_run_id,
    }));
    curve.forEach(([row, value], pointIndex) => {
      const selectedPoint = selected && pointIndex === curve.length - 1;
      const point = svgEl("circle", {
        cx: xScale(Number(row.epoch)),
        cy: yScale(Number(value)),
        r: pointIndex === curve.length - 1 ? 4 : 2.6,
        fill: color,
        opacity: pointIndex === curve.length - 1 ? 1 : 0.55,
        stroke: selectedPoint ? "var(--accent-strong)" : "none",
        "stroke-width": selectedPoint ? 1.6 : 0,
        class: "curve-point",
        tabindex: 0,
        "data-run-id": run.evaluation_run_id,
        "data-epoch": row.epoch,
        "data-epoch-start": row.epoch_start || row.epoch,
      });
      point.addEventListener("mouseenter", () => {
        setRunPreview(run.evaluation_run_id, true);
        state.comparisonHoverRunId = run.evaluation_run_id;
        applyComparisonHighlight(run.evaluation_run_id);
        showComparisonPointPanel(run, row, value, metricKey, false);
        if (!runIsSelected(run.evaluation_run_id)) {
          showPreviewLabel(
            svg,
            `comparison:${run.evaluation_run_id}`,
            chart,
            xScale(Number(row.epoch)),
            yScale(Number(value)),
            comparisonRunLabel(run, metricKey, row),
          );
        }
      });
      point.addEventListener("mouseleave", () => {
        setRunPreview(run.evaluation_run_id, false);
        state.comparisonHoverRunId = null;
        removePreviewLabel(svg, `comparison:${run.evaluation_run_id}`);
        applyComparisonHighlight(null);
        hideComparisonPointPanel();
      });
      point.addEventListener("focus", () => {
        setRunPreview(run.evaluation_run_id, true);
        state.comparisonHoverRunId = run.evaluation_run_id;
        applyComparisonHighlight(run.evaluation_run_id);
        showComparisonPointPanel(run, row, value, metricKey, false);
        if (!runIsSelected(run.evaluation_run_id)) {
          showPreviewLabel(
            svg,
            `comparison:${run.evaluation_run_id}`,
            chart,
            xScale(Number(row.epoch)),
            yScale(Number(value)),
            comparisonRunLabel(run, metricKey, row),
          );
        }
      });
      point.addEventListener("blur", () => {
        setRunPreview(run.evaluation_run_id, false);
        state.comparisonHoverRunId = null;
        removePreviewLabel(svg, `comparison:${run.evaluation_run_id}`);
        applyComparisonHighlight(null);
        hideComparisonPointPanel();
      });
      point.addEventListener("click", (event) => {
        event.stopPropagation();
        selectRunFromInteraction(run.evaluation_run_id);
      });
      svg.appendChild(point);
    });
    if (selected) {
      const [lastRow, lastValue] = curve[curve.length - 1];
      const x = xScale(Number(lastRow.epoch));
      const y = yScale(Number(lastValue));
      labelTopRight(svg, chart, x, y, `${specificRunLabel(run)}: ${formatHistoryMetric(metricKey, lastRow[metricKey])}`);
    }
  });
  svg.querySelectorAll(".curve-point").forEach((point) => {
    const selectPoint = () => {
      selectRunFromInteraction(point.dataset.runId);
    };
    point.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectPoint();
      }
    });
  });
  renderComparisonModels(runs);
}

function link(url, label) {
  if (!url || !label) {
    return h(label || "n/a");
  }

  return `<a href="${h(url)}" target="_blank" rel="noreferrer">${h(label)}</a>`;
}

function safeMarkdownUrl(url) {
  const value = String(url || "").trim();
  if (/^https?:\/\//i.test(value) || value.startsWith("#") || value.startsWith("./") || value.startsWith("../") || value.startsWith("articles/")) {
    return value;
  }
  if (!value.startsWith("//") && !/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    return value;
  }

  return "#";
}

function markdownLinkAttributes(url) {
  return /^https?:\/\//i.test(url) ? ' target="_blank" rel="noreferrer"' : "";
}

function markdownInline(value) {
  return h(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const safeUrl = safeMarkdownUrl(url);

      return `<a href="${h(safeUrl)}"${markdownLinkAttributes(safeUrl)}>${label}</a>`;
    });
}

function flushMarkdownParagraph(output, lines) {
  if (!lines.length) {
    return;
  }
  output.push(`<p>${markdownInline(lines.join(" "))}</p>`);
  lines.length = 0;
}

function flushMarkdownList(output, items) {
  if (!items.length) {
    return;
  }
  output.push(`<ul>${items.map((item) => `<li>${markdownInline(item)}</li>`).join("")}</ul>`);
  items.length = 0;
}

function articleFigureMarkup(figure) {
  if (!figure?.src) {
    return "";
  }
  const alt = h(figure.alt || figure.title || "Article figure");
  const darkSrc = figure.dark_src || figure.darkSrc;
  const imageMarkup = darkSrc
    ? `
      <img class="article-figure-image article-figure-light" src="${h(figure.src)}" alt="${alt}" loading="lazy" decoding="async">
      <img class="article-figure-image article-figure-dark" src="${h(darkSrc)}" alt="${alt}" loading="lazy" decoding="async">
    `
    : `<img class="article-figure-image" src="${h(figure.src)}" alt="${alt}" loading="lazy" decoding="async">`;

  return `
    <figure class="article-figure">
      ${imageMarkup}
    </figure>
  `;
}

function articleFigureMap(figures) {
  return new Map((figures || []).map((figure) => [String(figure.id), figure]));
}

function renderMarkdown(markdown, figures = new Map()) {
  const output = [];
  const paragraph = [];
  const list = [];
  let code = null;
  String(markdown || "").split(/\r?\n/).forEach((line) => {
    const fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      if (code) {
        output.push(`<pre><code>${h(code.lines.join("\n"))}</code></pre>`);
        code = null;
      } else {
        flushMarkdownParagraph(output, paragraph);
        flushMarkdownList(output, list);
        code = { language: fence[1], lines: [] };
      }
      return;
    }
    if (code) {
      code.lines.push(line);
      return;
    }
    if (!line.trim()) {
      flushMarkdownParagraph(output, paragraph);
      flushMarkdownList(output, list);
      return;
    }
    const figure = line.match(/^\{\{(?:figure|chart):([a-z0-9_-]+)\}\}$/i);
    if (figure) {
      flushMarkdownParagraph(output, paragraph);
      flushMarkdownList(output, list);
      output.push(articleFigureMarkup(figures.get(figure[1])));
      return;
    }
    const heading = line.match(/^(#{2,4})\s+(.+)$/);
    if (heading) {
      flushMarkdownParagraph(output, paragraph);
      flushMarkdownList(output, list);
      output.push(`<h${heading[1].length}>${markdownInline(heading[2])}</h${heading[1].length}>`);
      return;
    }
    const item = line.match(/^-\s+(.+)$/);
    if (item) {
      flushMarkdownParagraph(output, paragraph);
      list.push(item[1]);
      return;
    }
    flushMarkdownList(output, list);
    paragraph.push(line.trim());
  });
  flushMarkdownParagraph(output, paragraph);
  flushMarkdownList(output, list);
  if (code) {
    output.push(`<pre><code>${h(code.lines.join("\n"))}</code></pre>`);
  }

  return output.join("");
}

function articleById(id) {
  return state.articles.find((article) => article.id === id) || null;
}

function activeArticle() {
  const current = articleById(state.currentArticleId);
  if (current) {
    return current;
  }
  const first = state.articles[0] || null;
  state.currentArticleId = first?.id || null;

  return first;
}

function relatedArticleRuns(article) {
  const ids = new Set(article.run_ids || []);

  return state.data.evaluations.filter((run) => ids.has(run.evaluation_run_id));
}

function renderArticleRunLinks(article) {
  const runs = relatedArticleRuns(article);
  if (!runs.length) {
    return "";
  }

  return `
    <section class="article-related">
      <h2>Related Runs</h2>
      <table>
        <tbody>
          ${runs.map((run) => `
            <tr>
              <td><a href="#run/${h(encodeURIComponent(run.evaluation_run_id))}">${h(run.architecture_label)}</a><br><span>${h(run.dataset_label)}</span></td>
              <td>${h(formatPercent(run.score))}</td>
              <td>${link(run.training_url, "training")}</td>
              <td>${link(run.evaluation_url, "evaluation")}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </section>
  `;
}

function renderArticleModelReferences(article) {
  const references = article.model_references || [];
  if (!references.length) {
    return "";
  }

  return `
    <section class="article-related">
      <h2>Related Trained Models</h2>
      <table>
        <tbody>
          ${references.map((reference) => `
            <tr>
              <td><a href="${h(reference.href || "#")}">${h(reference.name)}</a><br><span>${h(reference.dataset || "")}</span></td>
              <td>${Number.isFinite(reference.score) ? h(formatPercent(reference.score)) : h(reference.score || "")}</td>
              <td>${reference.training_href ? `<a href="${h(reference.training_href)}">training</a>` : ""}</td>
              <td>${reference.evaluation_href ? `<a href="${h(reference.evaluation_href)}">evaluation</a>` : ""}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </section>
  `;
}

function renderArticlesPage() {
  const container = document.getElementById("articlesPage");
  if (!container) {
    return;
  }
  if (!state.articles.length) {
    container.innerHTML = `<div class="empty">No articles have been added yet.</div>`;
    return;
  }
  const article = activeArticle();
  container.innerHTML = `
    <div class="articles-layout">
      <aside class="article-index">
        <nav aria-label="Article list">
          ${state.articles.map((item) => `
            <a class="${item.id === article.id ? "active" : ""}" href="#article/${h(encodeURIComponent(item.id))}">
              <strong>${h(item.title)}</strong>
              <span>${h(formatDate(item.date))}</span>
            </a>
          `).join("")}
        </nav>
      </aside>
      <article class="article-document">
        <p class="article-kicker">${h(article.kind || "Article")}</p>
        <h1>${h(article.title)}</h1>
        <p class="article-summary">${h(article.summary || "")}</p>
        <div class="article-meta">
          <span>${h(formatDate(article.date))}</span>
          ${article.author ? `<span>${h(article.author)}</span>` : ""}
          ${article.markdown ? `<a href="${h(article.markdown)}" target="_blank" rel="noreferrer">Markdown source</a>` : ""}
        </div>
        <div class="article-body">${renderMarkdown(article.content, articleFigureMap(article.figures || article.charts))}</div>
        ${renderArticleRunLinks(article)}
        ${renderArticleModelReferences(article)}
      </article>
    </div>
  `;
}

function evaluationBundles() {
  return state.evaluationExamples?.bundles || [];
}

function evaluationExampleDatasetIds() {
  const byDataset = state.dataManifest?.evaluation_examples_by_dataset || {};
  const ids = Object.keys(byDataset);

  return ids.length ? ids : state.data.benchmarks;
}

function evaluationBundleLabel(bundle) {
  return `${bundle.dataset_label} / ${bundle.architecture_label} / ${formatPercent(bundle.score)} / ${bundle.evaluation_run_id}`;
}

function evaluationArchitectureMatches(item) {
  return item.architecture_class === state.evaluationArchitecture;
}

function evaluationArchitectures(dataset = state.evaluationDataset) {
  const datasets = new Set(evaluationExampleDatasetIds());
  const selectedDataset = dataset && datasets.has(dataset) ? dataset : defaultBenchmark();

  return state.data.architecture_classes
    .filter((architecture) => state.data.evaluations.some((run) => (
      datasets.has(run.dataset) && run.dataset === selectedDataset && run.architecture_class === architecture
    )));
}

function evaluationF1Value(item) {
  return Number(item.triplet_f1 ?? item.score ?? 0);
}

function defaultEvaluationArchitecture(dataset = state.evaluationDataset) {
  const datasets = new Set(evaluationExampleDatasetIds());
  const selectedDataset = dataset && datasets.has(dataset) ? dataset : defaultBenchmark();
  const candidates = state.data.evaluations
    .filter((run) => datasets.has(run.dataset))
    .filter((run) => !selectedDataset || run.dataset === selectedDataset)
    .sort((a, b) => evaluationF1Value(b) - evaluationF1Value(a) || (b.score || 0) - (a.score || 0));

  return candidates[0]?.architecture_class || evaluationArchitectures(selectedDataset)[0] || null;
}

function ensureEvaluationArchitectureSelection() {
  if (!evaluationArchitectures(state.evaluationDataset).includes(state.evaluationArchitecture)) {
    state.evaluationArchitecture = defaultEvaluationArchitecture(state.evaluationDataset);
  }
}

function evaluationDatasets() {
  const datasets = new Set(evaluationExampleDatasetIds());

  return orderedBenchmarks(state.data.benchmarks.filter((dataset) => (
    datasets.has(dataset) && state.data.evaluations.some((run) => run.dataset === dataset)
  )));
}

function ensureEvaluationDatasetSelection() {
  if (!evaluationDatasets().includes(state.evaluationDataset)) {
    state.evaluationDataset = defaultEvaluationDataset();
    state.evaluationRunId = "best";
  }
  ensureEvaluationArchitectureSelection();
}

function bestEvaluationBundle(dataset) {
  const candidates = evaluationBundles()
    .filter((bundle) => bundle.dataset === dataset && evaluationArchitectureMatches(bundle))
    .sort((a, b) => (b.score || 0) - (a.score || 0) || (b.triplet_f1 || 0) - (a.triplet_f1 || 0));

  return candidates[0] || null;
}

function selectedEvaluationBundles() {
  ensureEvaluationDatasetSelection();
  const dataset = state.evaluationDataset;
  if (state.evaluationRunId !== "best") {
    return evaluationBundles().filter((bundle) => bundle.evaluation_run_id === state.evaluationRunId && evaluationArchitectureMatches(bundle));
  }
  const best = bestEvaluationBundle(dataset);

  return best ? [best] : [];
}

function evaluationMetricValue(example, metric = state.evaluationSortMetric) {
  return Number(example.metrics?.[metric] || 0);
}

function evaluationRows() {
  const direction = state.evaluationSortDirection === "asc" ? 1 : -1;

  return selectedEvaluationBundles()
    .flatMap((bundle) => bundle.examples.map((example) => ({ bundle, example })))
    .sort((left, right) => {
      const delta = evaluationMetricValue(left.example) - evaluationMetricValue(right.example);

      return delta * direction || String(left.example.image_id).localeCompare(String(right.example.image_id));
    });
}

function evaluationRunOptions() {
  ensureEvaluationDatasetSelection();
  const bundles = evaluationBundles()
    .filter((bundle) => bundle.dataset === state.evaluationDataset && evaluationArchitectureMatches(bundle))
    .sort((a, b) => String(a.dataset).localeCompare(String(b.dataset)) || (b.score || 0) - (a.score || 0));

  return [
    ["best", "Best run for dataset"],
    ...bundles.map((bundle) => [bundle.evaluation_run_id, evaluationBundleLabel(bundle)]),
  ];
}

function readableLabel(value) {
  if (value == null) {
    return "unknown";
  }
  const textValue = String(value);
  const objectMatch = textValue.match(/^object_(.+)$/);
  if (objectMatch) {
    return `object ${objectMatch[1]}`;
  }
  const relationMatch = textValue.match(/^rel_(.+)$/);
  if (relationMatch) {
    return `relation ${relationMatch[1]}`;
  }

  return textValue.replaceAll("_", " ");
}

function relationLabel(relation) {
  return [
    `subject: ${readableLabel(relation.subject_label || relation.subject)}`,
    `predicate: ${readableLabel(relation.predicate)}`,
    `object: ${readableLabel(relation.object_label || relation.object)}`,
  ].join(" | ");
}

function colorForText(value) {
  const palette = ["#b05a48", "#33857f", "#496f9a", "#8a6b3f", "#7a668e", "#60845e", "#9a5872", "#58737f"];
  const textValue = String(value || "unknown");
  let hash = 0;
  for (let index = 0; index < textValue.length; index += 1) {
    hash = (hash * 31 + textValue.charCodeAt(index)) >>> 0;
  }

  return palette[hash % palette.length];
}

function graphPositions(ids) {
  const positions = new Map();
  const columns = Math.ceil(Math.sqrt(Math.max(ids.length, 1)));
  const rows = Math.ceil(Math.max(ids.length, 1) / columns);
  ids.forEach((id, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const cellWidth = 1 / columns;
    const cellHeight = 1 / rows;
    const width = Math.min(cellWidth * 0.58, 0.22);
    const height = Math.min(cellHeight * 0.42, 0.16);
    const centerX = column * cellWidth + cellWidth / 2;
    const centerY = row * cellHeight + cellHeight / 2;
    positions.set(String(id), [centerX - width / 2, centerY - height / 2, centerX + width / 2, centerY + height / 2]);
  });

  return positions;
}

function relationIds(relations) {
  const ids = new Set();
  relations.forEach((relation) => {
    ids.add(String(relation.subject));
    ids.add(String(relation.object));
  });

  return [...ids];
}

function boxForExampleNode(example, fallbackPositions, id) {
  const node = (example.nodes || []).find((item) => String(item.id) === String(id));
  const box = node?.bbox_normalized;
  if (Array.isArray(box) && box.length >= 4) {
    return box.map(Number);
  }

  return fallbackPositions.get(String(id)) || [0.42, 0.42, 0.58, 0.58];
}

function relationPreviewPanel(example, relations, title, panelId) {
  const ids = relationIds(relations);
  const fallbackPositions = graphPositions(ids);
  const arrowId = `${safeDomId(panelId)}-arrow`;
  const imageWidth = Number(example.image_width) || 4;
  const imageHeight = Number(example.image_height) || 3;
  const imageRatio = imageWidth / Math.max(imageHeight, 1);
  const fitClass = imageRatio >= (16 / 9) ? " image-fit-wide" : " image-fit-tall";
  const aspectRatio = imageWidth > 0 && imageHeight > 0 ? ` style="--image-aspect: ${imageWidth} / ${imageHeight}; aspect-ratio: ${imageWidth} / ${imageHeight};"` : "";
  const image = example.image_url
    ? `<img src="${h(example.image_url)}" alt="${h(example.file_name || example.image_id)}" loading="lazy">`
    : `<div class="evaluation-image-placeholder" aria-label="Image unavailable"><span>Image unavailable</span></div>`;
  const lines = relations.map((relation, index) => {
    const subject = boxForExampleNode(example, fallbackPositions, relation.subject);
    const object = boxForExampleNode(example, fallbackPositions, relation.object);
    const x1 = (subject[0] + subject[2]) / 2;
    const y1 = (subject[1] + subject[3]) / 2;
    const x2 = (object[0] + object[2]) / 2;
    const y2 = (object[1] + object[3]) / 2;
    const color = colorForText(relation.predicate_id || relation.predicate);

    return `<line class="relation-line" data-relation-index="${index}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${h(color)}" stroke-opacity="${index < 4 ? "0.86" : "0.34"}" stroke-width="${index < 4 ? "0.006" : "0.003"}" marker-end="url(#${h(arrowId)})"><title>${h(relationLabel(relation))}</title></line>`;
  }).join("");
  const nodeIds = new Set(ids);
  const nodesById = new Map((example.nodes || []).map((node) => [String(node.id), node]));
  const boxes = [...nodeIds]
    .map((nodeId) => {
      const node = nodesById.get(String(nodeId)) || { id: nodeId, label: nodeId };
      const box = boxForExampleNode(example, fallbackPositions, nodeId);
      const color = colorForText(node.category_id || node.label || nodeId);
      const relationIndexes = relations
        .map((relation, index) => [relation, index])
        .filter(([relation]) => String(relation.subject) === String(nodeId) || String(relation.object) === String(nodeId))
        .map(([, index]) => index)
        .join(" ");

      return `<rect class="relation-node" data-relation-indexes="${h(relationIndexes)}" x="${box[0]}" y="${box[1]}" width="${Math.max(box[2] - box[0], 0.01)}" height="${Math.max(box[3] - box[1], 0.01)}" fill="none" stroke="${h(color)}" stroke-opacity="0.9" stroke-width="0.004"><title>${h(readableLabel(node.label || nodeId))}</title></rect>`;
    })
    .join("");
  const relationList = relations.length
    ? relations.map((relation, index) => `
        <li data-relation-list-item="${index}">
          <button type="button" class="relation-selector" data-relation-select="${index}" aria-pressed="false">
            ${h(relationLabel(relation))}${relation.score == null ? "" : ` <span>${h(formatPercent(relation.score))}</span>`}
          </button>
        </li>
      `).join("")
    : `<li class="muted">No relations selected for display.</li>`;

  return `
    <section class="evaluation-preview-panel" data-relation-panel>
      <h3>${h(title)}</h3>
      <div class="evaluation-image${fitClass}"${aspectRatio}>
        <div class="evaluation-image-inner">
          ${image}
          <svg class="relation-overlay" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <marker id="${h(arrowId)}" viewBox="0 0 3 3" refX="2.7" refY="1.5" markerWidth="3" markerHeight="3" orient="auto" markerUnits="strokeWidth">
                <path d="M 0 0 L 3 1.5 L 0 3 z" fill="context-stroke"></path>
              </marker>
            </defs>
            ${lines}${boxes}
          </svg>
        </div>
      </div>
      <ol>${relationList}</ol>
    </section>
  `;
}

function evaluationExampleCard(row, index) {
  const example = row.example;
  const bundle = row.bundle;
  const metrics = example.metrics || {};
  const basePanelId = `${bundle.evaluation_run_id || bundle.training_run_id}-${example.image_id}-${index}`;

  return `
    <article class="evaluation-example">
      <header>
        <div>
          <h2>${h(example.image_id)}</h2>
          <p>${h(bundle.dataset_label)} / ${h(bundle.architecture_label)} / ${h(example.file_name || "no file name")}</p>
          <p class="evaluation-compact-metrics">
            F1 ${h(formatPercent(metrics.triplet_f1))}
          </p>
        </div>
        <dl>
          <div><dt>F1</dt><dd>${h(formatPercent(metrics.triplet_f1))}</dd></div>
          <div><dt>P/R</dt><dd>${h(formatPercent(metrics.triplet_precision))} / ${h(formatPercent(metrics.triplet_recall))}</dd></div>
          <div><dt>Counts</dt><dd>${h(formatNumber(metrics.correct_count, 0))} / ${h(formatNumber(metrics.predicted_count, 0))} / ${h(formatNumber(metrics.ground_truth_count, 0))}</dd></div>
          <div class="metric-detail"><dt>Loss</dt><dd>${h(formatNumber(metrics.loss, 4))}</dd></div>
        </dl>
      </header>
      <div class="evaluation-preview-grid">
        ${relationPreviewPanel(example, example.prediction || [], "Prediction", `${basePanelId}-prediction`)}
        ${relationPreviewPanel(example, example.ground_truth || [], "Ground truth", `${basePanelId}-ground-truth`)}
      </div>
    </article>
  `;
}

function setRelationPanelHighlight(panel, index) {
  const activeIndexes = new Set((panel.dataset.activeRelations || "").split(" ").filter(Boolean));
  if (activeIndexes.has(index)) {
    activeIndexes.delete(index);
  } else {
    activeIndexes.add(index);
  }

  if (activeIndexes.size === 0) {
    delete panel.dataset.activeRelations;
  } else {
    panel.dataset.activeRelations = [...activeIndexes].sort((a, b) => Number(a) - Number(b)).join(" ");
  }

  panel.querySelectorAll("[data-relation-select]").forEach((button) => {
    const active = activeIndexes.has(button.dataset.relationSelect);
    const listItem = button.closest("li");
    button.setAttribute("aria-pressed", String(active));
    listItem?.classList.toggle("is-active", active);
    listItem?.classList.toggle("is-muted", activeIndexes.size > 0 && !active);
  });
  panel.querySelectorAll(".relation-line").forEach((line) => {
    const active = activeIndexes.has(line.dataset.relationIndex);
    line.classList.toggle("is-active", active);
    line.classList.toggle("is-muted", activeIndexes.size > 0 && !active);
  });
  panel.querySelectorAll(".relation-node").forEach((node) => {
    const indexes = (node.dataset.relationIndexes || "").split(" ").filter(Boolean);
    const active = indexes.some((nodeIndex) => activeIndexes.has(nodeIndex));
    node.classList.toggle("is-active", active);
    node.classList.toggle("is-muted", activeIndexes.size > 0 && !active);
  });
}

function bindEvaluationRelationHighlights(container) {
  container.querySelectorAll("[data-relation-panel]").forEach((panel) => {
    panel.querySelectorAll("[data-relation-select]").forEach((button) => {
      button.addEventListener("click", () => setRelationPanelHighlight(panel, button.dataset.relationSelect));
    });
  });
}

function defaultEvaluationSortDirection(metric) {
  return metric === "loss" ? "asc" : "desc";
}

function evaluationSortButtonLabel(metric, label) {
  return {
    triplet_f1: "F1",
    triplet_precision: "Precision",
    triplet_recall: "Recall",
    macro_f1: "Macro F1",
    ground_truth_count: "GT",
    predicted_count: "Pred",
    correct_count: "Correct",
  }[metric] || label;
}

function bindDetailsPopover(selector, openKey, controllerKey) {
  if (state[controllerKey]) {
    state[controllerKey].abort();
    state[controllerKey] = null;
  }
  const details = document.querySelector(selector);
  if (!details) {
    return;
  }
  const controller = new AbortController();
  state[controllerKey] = controller;
  details.addEventListener("toggle", () => {
    state[openKey] = details.open;
  }, { signal: controller.signal });
  document.addEventListener("pointerdown", (event) => {
    if (!details.open || details.contains(event.target)) {
      return;
    }
    state[openKey] = false;
    details.open = false;
  }, { signal: controller.signal });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !details.open) {
      return;
    }
    state[openKey] = false;
    details.open = false;
  }, { signal: controller.signal });
}

function bindEvaluationControls() {
  bindDetailsPopover(".evaluation-model-filter", "evaluationModelFilterOpen", "evaluationModelFilterController");
  bindDetailsPopover(".evaluation-settings", "evaluationSettingsOpen", "evaluationSettingsController");
  document.querySelectorAll("[data-evaluation-dataset]").forEach((button) => {
    button.addEventListener("click", () => {
      state.evaluationDataset = button.dataset.evaluationDataset;
      state.evaluationArchitecture = defaultEvaluationArchitecture(state.evaluationDataset);
      state.evaluationRunId = "best";
      state.evaluationVisibleCount = 30;
      renderEvaluationPage();
    });
  });
  const runSelect = document.getElementById("evaluationRunSelect");
  if (runSelect) {
    runSelect.addEventListener("change", () => {
      state.evaluationRunId = runSelect.value;
      state.evaluationVisibleCount = 30;
      state.evaluationModelFilterOpen = true;
      renderEvaluationPage();
    });
  }
  const architectureSelect = document.getElementById("evaluationArchitectureSelect");
  if (architectureSelect) {
    architectureSelect.addEventListener("change", () => {
      state.evaluationArchitecture = architectureSelect.value;
      state.evaluationDataset = defaultEvaluationDataset();
      state.evaluationRunId = "best";
      state.evaluationVisibleCount = 30;
      state.evaluationModelFilterOpen = true;
      renderEvaluationPage();
    });
  }
  document.querySelectorAll("[data-evaluation-sort-metric]").forEach((button) => {
    button.addEventListener("click", () => {
      const metric = button.dataset.evaluationSortMetric;
      if (state.evaluationSortMetric === metric) {
        state.evaluationSortDirection = state.evaluationSortDirection === "desc" ? "asc" : "desc";
      } else {
        state.evaluationSortMetric = metric;
        state.evaluationSortDirection = defaultEvaluationSortDirection(metric);
      }
      renderEvaluationPage();
    });
  });
  document.querySelectorAll("[data-evaluation-images-per-row]").forEach((button) => {
    button.addEventListener("click", () => {
      state.evaluationImagesPerRow = Number(button.dataset.evaluationImagesPerRow);
      state.evaluationSettingsOpen = true;
      renderEvaluationPage();
    });
  });
  const more = document.getElementById("evaluationLoadMore");
  if (more) {
    more.addEventListener("click", () => {
      state.evaluationVisibleCount += 30;
      renderEvaluationPage();
    });
  }
}

function evaluationExamplesReady() {
  return state.evaluationExamples
    && state.evaluationExamplesCacheKey === manifestCacheKey()
    && state.evaluationExamplesDataset === state.evaluationDataset;
}

function ensureEvaluationExamplesLoaded() {
  ensureEvaluationDatasetSelection();
  const cacheKey = manifestCacheKey();
  const dataset = state.evaluationDataset;
  if (evaluationExamplesReady() || state.evaluationExamplesPromise || !state.dataManifest) {
    return;
  }
  state.evaluationExamples = null;
  state.evaluationExamplesDataset = dataset;
  state.evaluationExamplesLoading = true;
  state.evaluationExamplesError = null;
  state.evaluationExamplesErrorKey = null;
  state.evaluationExamplesPromise = loadEvaluationExamples(dataset)
    .then((examples) => {
      state.evaluationExamples = examples;
      state.evaluationExamplesCacheKey = cacheKey;
      state.evaluationExamplesDataset = dataset;
    })
    .catch((error) => {
      state.evaluationExamplesError = error;
      state.evaluationExamplesErrorKey = cacheKey;
    })
    .finally(() => {
      state.evaluationExamplesLoading = false;
      state.evaluationExamplesPromise = null;
      renderEvaluationPage();
    });
}

function bindEvaluationRetry(container) {
  const retry = container.querySelector("#evaluationExamplesRetry");
  if (!retry) {
    return;
  }
  retry.addEventListener("click", () => {
    state.evaluationExamplesError = null;
    state.evaluationExamplesErrorKey = null;
    ensureEvaluationExamplesLoaded();
    renderEvaluationPage();
  });
}

function renderEvaluationPage() {
  const container = document.getElementById("evaluationsPage");
  if (!container || state.page !== "evaluations") {
    return;
  }
  ensureEvaluationDatasetSelection();
  if (!evaluationExamplesReady()) {
    ensureEvaluationExamplesLoaded();
    const error = state.evaluationExamplesErrorKey === manifestCacheKey() ? state.evaluationExamplesError : null;
    container.innerHTML = error
      ? `<div class="empty">Could not load W&B evaluation examples: ${h(error.message)} <button id="evaluationExamplesRetry" class="details-toggle" type="button">retry</button></div>`
      : `<div class="empty">Loading W&B evaluation examples...</div>`;
    bindEvaluationRetry(container);

    return;
  }
  const rows = evaluationRows();
  const visible = rows.slice(0, state.evaluationVisibleCount);
  const architectureOptions = evaluationArchitectures().map((architecture) => `<option value="${h(architecture)}" ${state.evaluationArchitecture === architecture ? "selected" : ""}>${h(architectureLabel(architecture))}</option>`).join("");
  const datasetButtons = evaluationDatasets().map((dataset) => `
    <button type="button" data-evaluation-dataset="${h(dataset)}" class="${state.evaluationDataset === dataset ? "active" : ""}">
      ${h(benchmarkLabel(dataset))}
    </button>
  `).join("");
  const runOptions = evaluationRunOptions().map(([value, label]) => `<option value="${h(value)}" ${state.evaluationRunId === value ? "selected" : ""}>${h(label)}</option>`).join("");
  const sortButtons = evaluationMetricOptions.map(([value, label]) => {
    const active = state.evaluationSortMetric === value;
    const marker = active ? (state.evaluationSortDirection === "asc" ? " ↑" : " ↓") : "";

    return `<button type="button" data-evaluation-sort-metric="${h(value)}" class="${active ? "active" : ""}">${h(evaluationSortButtonLabel(value, label))}${marker}</button>`;
  }).join("");
  const gridColumns = evaluationGridOptions.includes(Number(state.evaluationImagesPerRow)) ? Number(state.evaluationImagesPerRow) : 1;
  const gridButtons = evaluationGridOptions.map((count) => `
    <button type="button" data-evaluation-images-per-row="${count}" class="${gridColumns === count ? "active" : ""}">
      ${count}
    </button>
  `).join("");
  container.innerHTML = `
    <div class="evaluation-toolbar">
      <div class="benchmark-switch">${datasetButtons}</div>
      <div class="evaluation-toolbar-right">
        <div class="evaluation-sortbar">
          <span>Sort</span>
          ${sortButtons}
        </div>
        <details class="evaluation-settings" ${state.evaluationSettingsOpen ? "open" : ""}>
          <summary>settings</summary>
          <div class="evaluation-controls evaluation-settings-panel">
            <span>Images per row</span>
            <div class="evaluation-grid-options">${gridButtons}</div>
          </div>
        </details>
        <span class="evaluation-toolbar-separator" aria-hidden="true">|</span>
        <details class="evaluation-model-filter" ${state.evaluationModelFilterOpen ? "open" : ""}>
          <summary>model: ${h(architectureLabel(state.evaluationArchitecture))}</summary>
          <div class="evaluation-controls">
            <label>
              Model
              <select id="evaluationArchitectureSelect">${architectureOptions}</select>
            </label>
            <label>
              Run
              <select id="evaluationRunSelect">${runOptions}</select>
            </label>
          </div>
        </details>
      </div>
    </div>
    <div class="evaluation-list" data-columns="${gridColumns}" style="--evaluation-columns: ${gridColumns}">${visible.map(evaluationExampleCard).join("")}</div>
    ${visible.length < rows.length ? `<button id="evaluationLoadMore" class="details-toggle evaluation-load-more" type="button">Load more</button>` : ""}
  `;
  bindEvaluationControls();
  bindEvaluationRelationHighlights(container);
}

function detailItems(run) {
  return [
    ["Dataset", run.dataset],
    ["Architecture", run.architecture],
    ["Architecture Class", run.architecture_class],
    ["Architecture Version", run.architecture_version],
    ["Architecture Lineage", run.architecture_lineage],
    ["Exact Lineage", run.architecture_exact_lineage],
    ["Version Score Rank", run.version_lineage_score_rank],
    ["Exact Score Rank", run.exact_lineage_score_rank],
    ["Experiment", run.experiment_id],
    ["Stage", run.stage],
    ["Metric Target", run.metric_target],
    ["Training Run", link(run.training_url, run.training_run_id)],
    ["Evaluation Run", link(run.evaluation_url, run.evaluation_run_id)],
    ["Parent Run", run.lineage?.parent_wandb_run_id],
    ["Macro F1", formatPercent(run.score)],
    ["Triplet F1", formatPercent(run.triplet_f1)],
    ["Precision", formatPercent(run.triplet_precision)],
    ["Recall", formatPercent(run.triplet_recall)],
    ["Validation Loss", formatNumber(run.val_loss, 4)],
    ["Validation Accuracy", formatPercent(run.val_accuracy)],
    ["Training Epochs", formatNumber(run.training_epochs, 0)],
    ["Epochs Completed", formatNumber(run.epochs_completed, 0)],
    ["Best Epoch", formatNumber(run.best_epoch, 0)],
    ["Checkpoint Epoch", formatNumber(run.checkpoint_epoch, 0)],
    ["Checkpoint File", run.checkpoint_file],
    ["Compute Wall Time", formatMinutes(run.compute_minutes)],
    ["Compute CPU Seconds", formatNumber(run.compute_cpu_seconds, 1)],
    ["Evaluation Seconds", formatNumber(run.evaluation_seconds, 1)],
    ["Training Created", formatDate(run.training_created_at)],
    ["Evaluation Created", formatDate(run.created_at)],
    ["Verified At", formatDate(run.verified_at)],
    ["Examples", formatNumber(run.examples, 0)],
    ["Predicates", formatNumber(run.predicate_count, 0)],
    ["Categories", formatNumber(run.category_count, 0)],
    ["Selection", run.selection_mode],
    ["Threshold", formatNumber(run.threshold, 3)],
    ["Top K", formatNumber(run.selected_top_k, 0)],
    ["Architecture SHA", run.architecture_sha256],
    ["Bundle SHA", run.source_bundle_sha256],
    ["Train Split SHA", run.dataset_split_hashes?.train_data?.sha256],
    ["Val Split SHA", run.dataset_split_hashes?.val_data?.sha256],
    ["Eval Split SHA", run.dataset_split_hashes?.evaluation_files?.[0]?.sha256],
    ["Protocol", run.verification_protocol],
  ];
}

function detailValue(value) {
  if (typeof value === "string" && value.startsWith("<a ")) {
    return value;
  }

  return h(value == null || value === "" ? "n/a" : value);
}

function technicalDetails(run) {
  return `
    <details open>
      <summary>${h(resultTitle(run))} technical metadata</summary>
      <table>
        <tbody>
          ${detailItems(run).map(([label, value]) => `
            <tr>
              <td>${h(label)}</td>
              <td>${detailValue(value)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </details>
  `;
}

function lineageKey(run) {
  return run.architecture_exact_lineage || run.architecture_lineage;
}

function lineageRuns(run) {
  const key = lineageKey(run);

  return state.data.evaluations
    .filter((item) => lineageKey(item) === key)
    .sort((a, b) => timestamp(a) - timestamp(b));
}

function timelineTooltip(run) {
  return [
    resultTitle(run),
    `${run.dataset_label} / ${run.architecture_lineage_label || run.architecture_label}`,
    `Macro F1 ${formatPercent(run.score)}`,
    `Triplet F1 ${formatPercent(run.triplet_f1)}`,
    `Epochs ${formatNumber(run.training_epochs, 0)}`,
    `Compute ${formatMinutes(run.compute_minutes)}`,
  ].join(" | ");
}

function attachmentLinks(run) {
  const modelPage = modelPageMetadata(run);
  const modelLinks = [
    [modelPage.pdf_label || "Model PDF", modelPage.pdf || modelPage.paper_pdf],
    [modelPage.html_label || "Model HTML", modelPage.html || modelPage.paper_html],
    [modelPage.url_label || "Model Link", modelPage.url || modelPage.paper_url],
    [modelPage.code_label || "Code", modelPage.code_url],
  ];
  const referenceLinks = Array.isArray(modelPage.references)
    ? modelPage.references.map((item) => [item.label || item.title || "Reference", item.url || item.href])
    : [];

  return [
    ...modelLinks,
    ...referenceLinks,
    ["PDF", run.research_pdf || run.paper_pdf || run.attachment_pdf],
    ["HTML", run.research_html || run.paper_html || run.attachment_html],
    ["Result", run.research_url || run.paper_url || run.attachment_url],
    ["Hugging Face", run.huggingface_url],
    ["Code", run.code_url],
    ["Evaluation Images", evaluationBrowserHash(run)],
    ["W&B Evaluation", run.evaluation_url],
    ["W&B Training", run.training_url],
  ].filter(([label, value]) => value && label !== "Minimal architecture reference check");
}

function renderModelPageNotes(run) {
  const modelPage = modelPageMetadata(run);
  const body = modelPage.text || modelPage.notes;
  const references = Array.isArray(modelPage.references)
    ? modelPage.references.filter((item) => (item.url || item.href) && (item.label || item.title) !== "Minimal architecture reference check")
    : [];
  if (!body && !references.length) {
    return "";
  }

  return `
    <section class="run-section model-page-notes">
      <h2>${h(modelPage.section_title || "Model Notes")}</h2>
      ${body ? `<div class="article-body">${renderMarkdown(body)}</div>` : ""}
      ${references.length ? `
        <div class="resource-links">
          ${references.map((item) => `<a class="resource-link" href="${h(safeMarkdownUrl(item.url || item.href))}"${markdownLinkAttributes(safeMarkdownUrl(item.url || item.href))}>${h(item.label || item.title || "Reference")}</a>`).join("")}
        </div>
      ` : ""}
    </section>
  `;
}

function renderAttachment(run) {
  const links = attachmentLinks(run);
  const modelPage = modelPageMetadata(run);
  const embedded = modelPage.html || modelPage.paper_html || modelPage.pdf || modelPage.paper_pdf || run.research_html || run.paper_html || run.attachment_html || run.research_pdf || run.paper_pdf || run.attachment_pdf;
  const buttons = links
    .map(([label, value]) => `<a class="resource-link" href="${h(value)}"${String(value).startsWith("#") ? "" : ` target="_blank" rel="noreferrer"`}>${h(label)}</a>`)
    .join("");
  if (!links.length) {
    return `<p class="muted">No PDF, HTML, or external result attachment has been exported for this run.</p>`;
  }
  if (embedded) {
    return `
      <div class="resource-links">${buttons}</div>
      <iframe class="attachment-frame" src="${h(embedded)}" title="Research attachment"></iframe>
    `;
  }

  return `<div class="resource-links">${buttons}</div>`;
}

function runArchitectureDatasets(run) {
  return orderedBenchmarks([...new Set(state.data.evaluations
    .filter((item) => item.architecture_class === run.architecture_class)
    .map((item) => item.dataset))]);
}

function runArchitectureDatasetLabel(dataset) {
  return benchmarkLabel(dataset);
}

function runArchitectureDataset(run) {
  const datasets = runArchitectureDatasets(run);
  if (!state.runDataset || !datasets.includes(state.runDataset)) {
    state.runDataset = datasets.includes(run.dataset) ? run.dataset : datasets[0] || run.dataset;
  }

  return state.runDataset;
}

function runArchitectureRuns(run) {
  const dataset = runArchitectureDataset(run);

  return state.data.evaluations
    .filter((item) => item.architecture_class === run.architecture_class)
    .filter((item) => item.dataset === dataset)
    .sort((a, b) => timestamp(a) - timestamp(b) || byScore(a, b));
}

function renderRunArchitectureTable(run) {
  const container = document.getElementById("runArchitecturePreview");
  const rows = runArchitectureRuns(run);
  const preview = rows.find((item) => item.evaluation_run_id === state.runPreviewId) || rows[rows.length - 1] || run;
  state.runPreviewId = preview.evaluation_run_id;
  container.innerHTML = `
    <table>
      <colgroup>
        <col class="run-preview-col-benchmark">
        <col class="run-preview-col-metric">
        <col class="run-preview-col-metric">
        <col class="run-preview-col-metric">
        <col class="run-preview-col-metric">
        <col class="run-preview-col-epochs">
        <col class="run-preview-col-compute">
        <col class="run-preview-col-date">
      </colgroup>
      <thead>
        <tr>
          <th>Benchmark</th>
          <th class="num">Macro F1</th>
          <th class="num">Triplet F1</th>
          <th class="num">Precision</th>
          <th class="num">Recall</th>
          <th class="num">Epochs</th>
          <th class="num">Compute</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${h(preview.dataset_label)}</td>
          <td class="num">${h(formatPercent(preview.score))}</td>
          <td class="num">${h(formatPercent(preview.triplet_f1))}</td>
          <td class="num">${h(formatPercent(preview.triplet_precision))}</td>
          <td class="num">${h(formatPercent(preview.triplet_recall))}</td>
          <td class="num">${h(formatNumber(preview.training_epochs, 0))}</td>
          <td class="num">${h(formatMinutes(preview.compute_minutes))}</td>
          <td>${h(formatDateShort(preview.created_at))}</td>
        </tr>
      </tbody>
    </table>
  `;
}

function drawRunArchitecturePlot(run) {
  const svg = document.getElementById("runArchitecturePlot");
  clearSvg(svg, "0 0 1100 360");
  const rows = runArchitectureRuns(run);
  if (!rows.length) {
    text(svg, 550, 180, "No architecture history matches this dataset", "plot-label", "middle");
    return;
  }
  const directKey = lineageKey(run);
  const chart = { left: 82, right: 1060, top: 36, bottom: 292 };
  const [minTime, maxTime] = timeDomain(rows);
  const [yMin, yMax] = yDomain(rows);
  const xScale = (value) => chart.left + ((value - minTime) / (maxTime - minTime)) * (chart.right - chart.left);
  const yScale = (value) => chart.bottom - ((value - yMin) / (yMax - yMin)) * (chart.bottom - chart.top);

  for (let i = 0; i <= 5; i += 1) {
    const y = chart.top + ((chart.bottom - chart.top) / 5) * i;
    const value = yMax - ((yMax - yMin) / 5) * i;
    line(svg, chart.left, y, chart.right, y);
    text(svg, chart.left - 12, y + 4, `${value.toFixed(0)}%`, "axis-text", "end");
  }
  const dayCount = Math.max(1, Math.round((maxTime - minTime) / dayMs));
  const tickCount = Math.min(dayCount, 5);
  for (let i = 0; i <= tickCount; i += 1) {
    const day = Math.round((dayCount / tickCount) * i);
    const time = minTime + day * dayMs;
    text(svg, xScale(time), chart.bottom + 28, formatAxisDate(time), "axis-text", "middle");
  }
  line(svg, chart.left, chart.bottom, chart.right, chart.bottom, "axis-line");
  line(svg, chart.left, chart.top, chart.left, chart.bottom, "axis-line");
  text(svg, (chart.left + chart.right) / 2, chart.bottom + 54, "RELEASE DATE", "axis-text", "middle");
  text(svg, 24, (chart.top + chart.bottom) / 2, metricLabel(state.chartMetric).toUpperCase(), "axis-text", "middle").setAttribute("transform", `rotate(-90 24 ${(chart.top + chart.bottom) / 2})`);

  const direct = rows.filter((item) => lineageKey(item) === directKey);
  if (direct.length > 1) {
    const points = direct.map((item) => `${xScale(plotDayTimestamp(item))},${yScale(metricPlotValue(item) || 0)}`).join(" ");
    svg.appendChild(svgEl("polyline", { points, fill: "none", stroke: "var(--accent)", "stroke-width": 2.4 }));
  }
  rows.forEach((item) => {
    const directRun = lineageKey(item) === directKey;
    const selected = item.evaluation_run_id === state.runPreviewId;
    const x = xScale(plotDayTimestamp(item));
    const y = yScale(metricPlotValue(item) || 0);
    const point = svgEl("circle", {
      cx: x,
      cy: y,
      r: selected ? 6 : directRun ? 5 : 4,
      fill: directRun ? "var(--accent)" : "var(--dim)",
      opacity: directRun ? 1 : 0.42,
      stroke: selected ? "var(--text)" : "none",
      "stroke-width": selected ? 1.5 : 0,
      class: "architecture-point",
      tabindex: 0,
      "data-run-id": item.evaluation_run_id,
    });
    svg.appendChild(point);
  });
  svg.querySelectorAll(".architecture-point").forEach((point) => {
    point.addEventListener("click", () => {
      state.runPreviewId = point.dataset.runId;
      drawRunArchitecturePlot(run);
      renderRunArchitectureTable(run);
    });
  });
}

function bindRunArchitectureSection(run) {
  document.querySelectorAll("[data-run-dataset]").forEach((button) => {
    button.addEventListener("click", () => {
      state.runDataset = button.dataset.runDataset;
      state.runPreviewId = null;
      renderRunArchitectureTable(run);
      drawRunArchitecturePlot(run);
      document.querySelectorAll("[data-run-dataset]").forEach((item) => item.classList.toggle("active", item.dataset.runDataset === state.runDataset));
    });
  });
  renderRunArchitectureTable(run);
  drawRunArchitecturePlot(run);
}

function evaluationBrowserHash(run) {
  const params = new URLSearchParams({
    architecture: run.architecture_class,
    dataset: run.dataset,
    run: "best",
  });

  return `#evaluations?${params.toString()}`;
}

function runDatasetButtons(run, datasets, activeDataset) {
  return datasets.map((dataset) => `
    <button
      type="button"
      data-run-dataset="${h(dataset)}"
      class="${dataset === activeDataset ? "active" : ""}"
    >
      ${h(runArchitectureDatasetLabel(dataset))}
    </button>
  `).join("");
}

function renderRunPage() {
  const container = document.getElementById("runDetailPage");
  if (!container) {
    return;
  }
  const run = currentRun();
  if (!run) {
    container.innerHTML = `<div class="empty">Run not found in this dashboard export.</div>`;
    return;
  }
  const timeline = lineageRuns(run);
  const archMeta = architectureMetadata(run);
  const pageMeta = sitePage("run");
  const architectureDatasets = runArchitectureDatasets(run);
  const activeDataset = runArchitectureDataset(run);
  container.innerHTML = `
    <div class="run-page">
      <article class="run-main">
        <h1>${h(resultTitle(run))}</h1>
        <p class="run-subtitle">${h(formatDate(run.created_at))} / ${h(run.dataset_label)} / ${h(run.architecture_lineage_label || run.architecture_label)}</p>
        <p class="run-description">${h(resultDescription(run))}</p>
        ${archMeta.description ? `<p class="architecture-description"><strong>${h(archMeta.title || run.architecture_class_label)}.</strong> ${h(archMeta.description)}</p>` : ""}
        ${renderModelPageNotes(run)}
        <section class="run-section">
          <div class="run-section-heading">
            <div>
              <h2>${h(pageMeta.architecture_history_title || "Architecture Evolution")}</h2>
              <p>${h(pageMeta.architecture_history_description || "Direct lineage is highlighted; related versions of the same architecture class remain visible for context.")}</p>
            </div>
            <div class="benchmark-switch run-dataset-switch">${runDatasetButtons(run, architectureDatasets, activeDataset)}</div>
          </div>
          <div class="plot-area plot-run">
            <svg id="runArchitecturePlot" role="img" aria-label="Architecture performance over time"></svg>
          </div>
          <div id="runArchitecturePreview" class="plain-table run-preview"></div>
        </section>
        <section class="run-section">
          <h2>Result Attachments</h2>
          ${renderAttachment(run)}
        </section>
      </article>
      <aside class="lineage-timeline">
        <h2>Direct Lineage</h2>
        <p>Exact implementation lineage</p>
        <ol>
          ${timeline.map((item) => `
            <li class="${item.evaluation_run_id === run.evaluation_run_id ? "active" : ""}">
              <button
                type="button"
                data-run-id="${h(item.evaluation_run_id)}"
                data-tooltip="${h(timelineTooltip(item))}"
                title="${h(timelineTooltip(item))}"
                aria-label="${h(timelineTooltip(item))}"
              >
                ${h(formatTimelineDate(item.created_at))}
              </button>
            </li>
          `).join("")}
        </ol>
      </aside>
    </div>
  `;
  container.querySelectorAll(".lineage-timeline button").forEach((button) => {
    button.addEventListener("click", () => {
      location.hash = `run/${encodeURIComponent(button.dataset.runId)}`;
    });
  });
  bindRunArchitectureSection(run);
}

function runTableColgroup(includeRank = true) {
  return `
      <colgroup>
        ${includeRank ? `<col class="run-table-col-rank">` : ""}
        <col class="run-table-col-model">
        <col class="run-table-col-benchmark">
        <col class="run-table-col-metric">
        <col class="run-table-col-metric">
        <col class="run-table-col-epochs">
        <col class="run-table-col-compute">
        <col class="run-table-col-date">
        <col class="run-table-col-result">
        <col class="run-table-col-metadata">
      </colgroup>`;
}

function tableRows(runs, includeRank = true) {
  return runs.map((run, index) => {
    const open = state.expandedRunId === run.evaluation_run_id;
    const selected = runIsSelected(run.evaluation_run_id);
    const resultHref = `#run/${encodeURIComponent(run.evaluation_run_id)}`;

    return `
      <tr class="run-row ${selected ? "is-selected" : ""}" data-row-run-id="${h(run.evaluation_run_id)}" tabindex="0" aria-selected="${selected ? "true" : "false"}">
        ${includeRank ? `<td class="num run-rank-cell">${index + 1}</td>` : ""}
        <td class="run-model-cell"><strong>${h(run.architecture_label)}</strong><span class="muted">${h(run.architecture_lineage_label || run.architecture_exact_lineage_label)}</span></td>
        <td class="run-dataset-cell">${h(run.dataset_label)}</td>
        <td class="num">${h(formatPercent(run.score))}</td>
        <td class="num">${h(formatPercent(run.triplet_f1))}</td>
        <td class="num">${h(formatNumber(run.training_epochs, 0))}</td>
        <td class="num">${h(formatMinutes(run.compute_minutes))}</td>
        <td class="run-date-cell">${h(formatDateShort(run.created_at))}</td>
        <td class="run-result-cell"><a class="result-link" href="${h(resultHref)}">result</a></td>
        <td class="run-metadata-cell"><button class="details-toggle" type="button" data-run-id="${h(run.evaluation_run_id)}">${open ? "hide" : "metadata"}</button></td>
      </tr>
      ${open ? `
        <tr class="inline-detail">
          <td colspan="${includeRank ? 10 : 9}">${technicalDetails(run)}</td>
        </tr>
      ` : ""}
    `;
  }).join("");
}

function bindRows(container) {
  container.querySelectorAll(".run-row").forEach((row) => {
    const context = row.closest("#comparisonTable") ? "comparison" : "models";
    const selectRow = (event) => {
      if (event.target.closest("a, button, input, select, summary, details")) {
        return;
      }
      selectRunFromInteraction(row.dataset.rowRunId, context);
    };
    row.addEventListener("mouseenter", () => {
      setRunPreview(row.dataset.rowRunId, true);
      if (context === "comparison") {
        showComparisonRunPreview(row.dataset.rowRunId);
      } else {
        showModelRunPreview(row.dataset.rowRunId);
      }
    });
    row.addEventListener("mouseleave", () => {
      setRunPreview(row.dataset.rowRunId, false);
      if (context === "comparison") {
        hideComparisonRunPreview(row.dataset.rowRunId);
      } else {
        hideModelRunPreview(row.dataset.rowRunId);
      }
    });
    row.addEventListener("click", selectRow);
    row.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      event.preventDefault();
      selectRow(event);
    });
  });
  container.querySelectorAll(".details-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const run = state.data.evaluations.find((item) => item.evaluation_run_id === button.dataset.runId);
      if (run) {
        setExpanded(run);
      }
    });
  });
}

function renderModelTable() {
  const runs = sortedTableRuns(selectedRuns());
  const container = document.getElementById("modelTable");
  if (!runs.length) {
    container.innerHTML = `<div class="empty">No model results match the filters.</div>`;
    return;
  }
  container.innerHTML = `
    <table class="run-table">
      ${runTableColgroup()}
      <thead>
        <tr>
          ${sortableHeader("rank", "Rank", "num")}
          ${sortableHeader("architecture_label", "Model")}
          ${sortableHeader("dataset_label", "Benchmark")}
          ${sortableHeader("score", "Macro F1", "num")}
          ${sortableHeader("triplet_f1", "Triplet F1", "num")}
          ${sortableHeader("training_epochs", "Epochs", "num")}
          ${sortableHeader("compute_minutes", "Compute", "num")}
          ${sortableHeader("created_at", "Date")}
          ${sortableHeader("result_title", "Result")}
          <th>Metadata</th>
        </tr>
      </thead>
      <tbody>${tableRows(runs)}</tbody>
    </table>
  `;
  bindTable(container);
}

function renderComparisonTable() {
  const rows = sortedTableRuns(selectedRuns());
  const container = document.getElementById("comparisonTable");
  if (!rows.length) {
    container.innerHTML = `<div class="empty">No evaluated runs match the current filters.</div>`;
    return;
  }
  container.innerHTML = `
    <table class="run-table">
      ${runTableColgroup()}
      <thead>
        <tr>
          ${sortableHeader("rank", "Rank", "num")}
          ${sortableHeader("architecture_label", "Model")}
          ${sortableHeader("dataset_label", "Benchmark")}
          ${sortableHeader("score", "Macro F1", "num")}
          ${sortableHeader("triplet_f1", "Triplet F1", "num")}
          ${sortableHeader("training_epochs", "Epochs", "num")}
          ${sortableHeader("compute_minutes", "Compute", "num")}
          ${sortableHeader("created_at", "Date")}
          ${sortableHeader("result_title", "Result")}
          <th>Metadata</th>
        </tr>
      </thead>
      <tbody>${tableRows(rows)}</tbody>
    </table>
  `;
  bindTable(container);
}

function renderTables() {
  renderModelTable();
  renderComparisonTable();
}

function render() {
  renderFilters();
  renderChartControls();
  renderPageMetadata();
  renderBenchmarkSwitches();
  renderModelPlot();
  renderComparisonPlot();
  renderTables();
  renderRunPage();
  renderEvaluationPage();
  renderArticlesPage();
}

async function loadCurrentDataManifest() {
  if (!currentDataManifestPromise) {
    currentDataManifestPromise = fetch(freshLocalUrl("data/current.json"), { cache: "no-store" })
      .then((response) => {
        if (!response.ok) {
          return {};
        }

        return response.json();
      })
      .catch(() => ({}));
  }

  return currentDataManifestPromise;
}

async function loadDashboardData() {
  const response = await fetch(manifestAssetUrl("evaluations_url", "data/evaluations.json"), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load dashboard data: ${response.status}`);
  }

  return response.json();
}

async function loadArticles() {
  const response = await fetch(freshLocalUrl("data/articles.json"), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load articles data: ${response.status}`);
  }
  const articles = await response.json();

  return Promise.all(articles.map(async (article) => {
    const markdownResponse = await fetch(freshLocalUrl(article.markdown), { cache: "no-store" });
    if (!markdownResponse.ok) {
      throw new Error(`Could not load article markdown: ${article.markdown}`);
    }

    return { ...article, content: await markdownResponse.text() };
  }));
}

async function loadEvaluationExamples(dataset) {
  const byDataset = state.dataManifest?.evaluation_examples_by_dataset || {};
  const url = byDataset[dataset] || state.dataManifest?.evaluation_examples_url || "data/evaluation_examples.json";
  const response = await fetch(snapshotLocalUrl(url, manifestCacheKey()), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load evaluation examples: ${response.status}`);
  }

  return response.json();
}

initTheme();
initFilterControls();
initComparisonModelsToggle();
initPopupDismissal();
initNavigation();
Promise.all([loadCurrentDataManifest(), loadArticles()])
  .then(async ([manifest, articles]) => {
    state.dataManifest = manifest;
    const data = await loadDashboardData();

    return [data, articles];
  })
  .then(([data, articles]) => {
    state.data = data;
    state.articles = articles;
    state.benchmark = defaultBenchmark();
    state.evaluationDataset = state.evaluationDataset || defaultEvaluationDataset();
    document.getElementById("wandbProjectLink").href = data.wandb_project_url || "#";
    render();
  })
  .catch((error) => {
    document.querySelector("main").innerHTML = `<section class="page page-readable active"><div class="empty">${h(error.message)}</div></section>`;
  });
