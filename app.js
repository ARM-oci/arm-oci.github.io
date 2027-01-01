let IMAGES = [];

let activeCategory = "all";
let activeCli = "docker";
let sortKey = "name";
let sortDir = 1;
let expandedName = null;

const tbody = document.getElementById("registry-body");
const emptyRow = document.getElementById("empty-row");
const searchInput = document.getElementById("search");
const specCount = document.getElementById("spec-count");
const matchCount = document.getElementById("match-count");
const themeToggle = document.getElementById("theme-toggle");
const heroCmd = document.getElementById("hero-cmd");
const heroCopy = document.getElementById("hero-copy");
const verifySnippet = document.getElementById("verify-snippet");
const verifyCopy = document.getElementById("verify-copy");

function updateTabCounts() {
  const counts = { all: IMAGES.length, data: 0, devops: 0, apps: 0 };
  for (const img of IMAGES) counts[img.cat] = (counts[img.cat] || 0) + 1;

  document.querySelectorAll("#cat-tabs .tab").forEach((tab) => {
    const cat = tab.dataset.cat;
    const base = tab.textContent.replace(/\s*\(\d+\)$/, "");
    tab.textContent = `${base} (${counts[cat] || 0})`;
  });
}

function updateCliSnippets() {
  const pull = `${activeCli} pull ghcr.io/arm-oci/postgis:latest`;
  heroCmd.textContent = pull;
  heroCopy.setAttribute("data-cmd", pull);

  const verify = `# Verify SLSA build provenance\ngh attestation verify oci://ghcr.io/arm-oci/postgis:latest \\\n  --owner ARM-oci\n\n# Confirm linux/arm64 manifest\n${activeCli} manifest inspect ghcr.io/arm-oci/postgis:latest`;
  verifySnippet.textContent = verify;
  verifyCopy.setAttribute("data-cmd", verify);
}

function compareVersions(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function render() {
  const q = searchInput.value.trim().toLowerCase();
  const rows = IMAGES.filter((img) => {
    if (activeCategory !== "all" && img.cat !== activeCategory) return false;
    if (!q) return true;
    return (
      img.name.toLowerCase().includes(q) ||
      img.desc.toLowerCase().includes(q) ||
      img.upstream.toLowerCase().includes(q) ||
      img.version.toLowerCase().includes(q)
    );
  }).sort((a, b) => {
    if (sortKey === "version") return compareVersions(a.version, b.version) * sortDir;
    return a[sortKey].localeCompare(b[sortKey]) * sortDir;
  });

  matchCount.textContent =
    rows.length === IMAGES.length
      ? `${IMAGES.length} total`
      : `${rows.length} of ${IMAGES.length}`;

  tbody.innerHTML = "";
  emptyRow.classList.toggle("hidden", rows.length > 0);

  for (const img of rows) {
    const isOpen = expandedName === img.name;
    const refLatest = `ghcr.io/arm-oci/${img.name}:latest`;
    const pullLatest = `${activeCli} pull ${refLatest}`;
    const pullPinned = `${activeCli} pull ghcr.io/arm-oci/${img.name}:${img.version}`;
    const verifyCmd = `gh attestation verify oci://${refLatest} --owner ARM-oci`;

    const tr = document.createElement("tr");
    tr.className = `item-row${isOpen ? " is-open" : ""}`;
    tr.dataset.name = img.name;
    tr.setAttribute("aria-expanded", String(isOpen));
    const upstreamCell = img.upstream
      ? `<a href="https://github.com/${img.upstream}" target="_blank" rel="noopener noreferrer">${img.upstream}</a>`
      : `<span class="muted">—</span>`;
    const issueCell = img.issueUrl
      ? `<a href="${img.issueUrl}" target="_blank" rel="noopener noreferrer">${img.issueLabel || "Issue"}</a>`
      : `<span class="muted">—</span>`;

    tr.innerHTML = `
      <td class="caret-cell">${isOpen ? "▾" : "▸"}</td>
      <td>
        <span class="img-name">${img.name}</span>
        <span class="img-desc">${img.desc}</span>
      </td>
      <td class="ver">${img.version}</td>
      <td>${upstreamCell}</td>
      <td class="mono">${issueCell}</td>
      <td>
        <div class="pull-cell">
          <code>${refLatest}</code>
          <button type="button" class="copy-inline" data-cmd="${pullLatest}">Copy</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);

    if (isOpen) {
      const detail = document.createElement("tr");
      detail.className = "detail-row";
      detail.innerHTML = `
        <td colspan="6">
          <div class="detail-grid">
            <div>
              <span class="detail-label">Pinned version (${activeCli})</span>
              <div class="detail-cmd">
                <code>${pullPinned}</code>
                <button type="button" class="copy-inline" data-cmd="${pullPinned}">Copy</button>
              </div>
            </div>
            <div>
              <span class="detail-label">Verify SLSA attestation</span>
              <div class="detail-cmd">
                <code>${verifyCmd}</code>
                <button type="button" class="copy-inline" data-cmd="${verifyCmd}">Copy</button>
              </div>
            </div>
          </div>
          <div class="detail-links">
            <a href="https://github.com/ARM-oci/arm-oci/tree/main/projects/${img.name}" target="_blank" rel="noopener noreferrer">Dockerfile &amp; test.sh ↗</a>
            <a href="https://github.com/orgs/ARM-oci/packages/container/package/${img.name}" target="_blank" rel="noopener noreferrer">GHCR Package ↗</a>
            <a href="https://github.com/${img.upstream}" target="_blank" rel="noopener noreferrer">Upstream Repo ↗</a>
          </div>
        </td>
      `;
      tbody.appendChild(detail);
    }
  }
}

function syncThemeLabel() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  themeToggle.textContent = isDark ? "Light" : "Dark";
}

document.addEventListener("click", async (event) => {
  const copyBtn = event.target.closest(".copy-inline");
  if (copyBtn) {
    event.stopPropagation();
    const cmd = copyBtn.getAttribute("data-cmd");
    const original = copyBtn.textContent;
    try {
      await navigator.clipboard.writeText(cmd);
      copyBtn.textContent = "Copied";
      copyBtn.classList.add("copied");
      setTimeout(() => {
        copyBtn.textContent = original;
        copyBtn.classList.remove("copied");
      }, 1400);
    } catch {
      copyBtn.textContent = "Failed";
    }
    return;
  }

  const tab = event.target.closest(".tab");
  if (tab) {
    document.querySelectorAll(".tab").forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");
    activeCategory = tab.dataset.cat;
    render();
    return;
  }

  const cliBtn = event.target.closest(".cli-btn");
  if (cliBtn) {
    document.querySelectorAll(".cli-btn").forEach((b) => b.classList.remove("active"));
    cliBtn.classList.add("active");
    activeCli = cliBtn.dataset.cli;
    updateCliSnippets();
    render();
    return;
  }

  const sortBtn = event.target.closest(".sort-btn");
  if (sortBtn) {
    const key = sortBtn.dataset.sort;
    if (sortKey === key) {
      sortDir *= -1;
    } else {
      sortKey = key;
      sortDir = 1;
    }
    document.querySelectorAll(".sort-btn .sort-ind").forEach((el) => (el.textContent = ""));
    sortBtn.querySelector(".sort-ind").textContent = sortDir === 1 ? "↑" : "↓";
    render();
    return;
  }

  const row = event.target.closest("tr.item-row");
  if (row && !event.target.closest("a")) {
    const name = row.dataset.name;
    expandedName = expandedName === name ? null : name;
    render();
  }
});

searchInput.addEventListener("input", render);

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement !== searchInput) {
    event.preventDefault();
    searchInput.focus();
  } else if (event.key === "Escape") {
    if (document.activeElement === searchInput) {
      searchInput.value = "";
      searchInput.blur();
      render();
    } else if (expandedName) {
      expandedName = null;
      render();
    }
  }
});

themeToggle.addEventListener("click", () => {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const next = isDark ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("arm-oci-theme", next);
  syncThemeLabel();
});

async function loadCatalog() {
  try {
    const res = await fetch("images.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    IMAGES = Array.isArray(data) ? data : data.images || [];
  } catch (err) {
    console.error("Failed to load images.json:", err);
    IMAGES = [];
    emptyRow.textContent = "Failed to load images.json. Serve this directory over HTTP (e.g. python3 -m http.server).";
  }
  specCount.textContent = `${IMAGES.length} images`;
  updateTabCounts();
  updateCliSnippets();
  render();
}

syncThemeLabel();
loadCatalog();
