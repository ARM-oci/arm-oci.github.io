const IMAGES = [
  {
    name: "asynqmon",
    desc: "Web UI for monitoring Asynq Redis task queues",
    cat: "devops",
    version: "0.7.1",
    upstream: "hibiken/asynqmon",
    issueLabel: "#292",
    issueUrl: "https://github.com/hibiken/asynqmon/issues/292",
  },
  {
    name: "citus",
    desc: "Distributed PostgreSQL extension",
    cat: "data",
    version: "15.0.0",
    upstream: "citusdata/citus",
    issueLabel: "#309",
    issueUrl: "https://github.com/citusdata/docker/issues/309",
  },
  {
    name: "druid",
    desc: "Real-time analytical database",
    cat: "data",
    version: "39.0.0",
    upstream: "apache/druid",
    issueLabel: "#11820",
    issueUrl: "https://github.com/apache/druid/issues/11820",
  },
  {
    name: "kustomize",
    desc: "Kubernetes native configuration management",
    cat: "devops",
    version: "5.8.3",
    upstream: "kubernetes-sigs/kustomize",
    issueLabel: "#5729",
    issueUrl: "https://github.com/kubernetes-sigs/kustomize/issues/5729",
  },
  {
    name: "mailhog",
    desc: "Email and SMTP testing tool for developers",
    cat: "devops",
    version: "1.0.1",
    upstream: "mailhog/MailHog",
    issueLabel: "PR #378",
    issueUrl: "https://github.com/mailhog/MailHog/pull/378",
  },
  {
    name: "mediacms",
    desc: "Self-hosted video and media CMS",
    cat: "apps",
    version: "9.10.3",
    upstream: "mediacms-io/mediacms",
    issueLabel: "PR #1565",
    issueUrl: "https://github.com/mediacms-io/mediacms/pull/1565",
  },
  {
    name: "mongo-gui",
    desc: "Lightweight web interface for MongoDB",
    cat: "data",
    version: "0.0.21",
    upstream: "arunbandari/mongo-gui",
    issueLabel: "#135",
    issueUrl: "https://github.com/arunbandari/mongo-gui/issues/135",
  },
  {
    name: "pastefy",
    desc: "Self-hosted code paste and snippet server",
    cat: "apps",
    version: "7.2.7",
    upstream: "interaapps/pastefy",
    issueLabel: "PR #133",
    issueUrl: "https://github.com/interaapps/pastefy/pull/133",
  },
  {
    name: "postgis",
    desc: "Spatial and geographic objects for PostgreSQL",
    cat: "data",
    version: "17.4",
    upstream: "postgis/docker-postgis",
    issueLabel: "#216",
    issueUrl: "https://github.com/postgis/docker-postgis/issues/216",
  },
  {
    name: "spectral",
    desc: "OpenAPI, AsyncAPI, and JSON Schema linter",
    cat: "devops",
    version: "6.17.1",
    upstream: "stoplightio/spectral",
    issueLabel: "#2636",
    issueUrl: "https://github.com/stoplightio/spectral/issues/2636",
  },
  {
    name: "swagger-converter",
    desc: "Convert Swagger 1.2 specs to Swagger 2.0",
    cat: "devops",
    version: "1.0.5",
    upstream: "swagger-api/swagger-converter",
    issueLabel: "PR #95",
    issueUrl: "https://github.com/swagger-api/swagger-converter/pull/95",
  },
  {
    name: "traefik-jwt-decode",
    desc: "Traefik forward-auth JWT decoding service",
    cat: "devops",
    version: "0.0.44",
    upstream: "SimonSchneider/traefik-jwt-decode",
    issueLabel: "#44",
    issueUrl: "https://github.com/SimonSchneider/traefik-jwt-decode/issues/44",
  },
];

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

specCount.textContent = `${IMAGES.length} images`;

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
    tr.innerHTML = `
      <td class="caret-cell">${isOpen ? "▾" : "▸"}</td>
      <td>
        <span class="img-name">${img.name}</span>
        <span class="img-desc">${img.desc}</span>
      </td>
      <td class="ver">${img.version}</td>
      <td><a href="https://github.com/${img.upstream}" target="_blank" rel="noopener noreferrer">${img.upstream}</a></td>
      <td class="mono"><a href="${img.issueUrl}" target="_blank" rel="noopener noreferrer">${img.issueLabel}</a></td>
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

syncThemeLabel();
updateTabCounts();
updateCliSnippets();
render();
