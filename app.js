const IMAGES = [
  {
    name: "asynqmon",
    version: "0.7.1",
    upstream: "hibiken/asynqmon",
    issueLabel: "#292",
    issueUrl: "https://github.com/hibiken/asynqmon/issues/292",
  },
  {
    name: "citus",
    version: "15.0.0",
    upstream: "citusdata/citus",
    issueLabel: "#309",
    issueUrl: "https://github.com/citusdata/docker/issues/309",
  },
  {
    name: "druid",
    version: "39.0.0",
    upstream: "apache/druid",
    issueLabel: "#11820",
    issueUrl: "https://github.com/apache/druid/issues/11820",
  },
  {
    name: "kustomize",
    version: "5.8.3",
    upstream: "kubernetes-sigs/kustomize",
    issueLabel: "#5729",
    issueUrl: "https://github.com/kubernetes-sigs/kustomize/issues/5729",
  },
  {
    name: "mailhog",
    version: "1.0.1",
    upstream: "mailhog/MailHog",
    issueLabel: "#378",
    issueUrl: "https://github.com/mailhog/MailHog/pull/378",
  },
  {
    name: "mediacms",
    version: "9.10.3",
    upstream: "mediacms-io/mediacms",
    issueLabel: "#1565",
    issueUrl: "https://github.com/mediacms-io/mediacms/pull/1565",
  },
  {
    name: "mongo-gui",
    version: "0.0.21",
    upstream: "arunbandari/mongo-gui",
    issueLabel: "#135",
    issueUrl: "https://github.com/arunbandari/mongo-gui/issues/135",
  },
  {
    name: "pastefy",
    version: "7.2.7",
    upstream: "interaapps/pastefy",
    issueLabel: "#133",
    issueUrl: "https://github.com/interaapps/pastefy/pull/133",
  },
  {
    name: "postgis",
    version: "17.4",
    upstream: "postgis/docker-postgis",
    issueLabel: "#216",
    issueUrl: "https://github.com/postgis/docker-postgis/issues/216",
  },
  {
    name: "spectral",
    version: "6.17.1",
    upstream: "stoplightio/spectral",
    issueLabel: "#2636",
    issueUrl: "https://github.com/stoplightio/spectral/issues/2636",
  },
  {
    name: "swagger-converter",
    version: "1.0.5",
    upstream: "swagger-api/swagger-converter",
    issueLabel: "#95",
    issueUrl: "https://github.com/swagger-api/swagger-converter/pull/95",
  },
  {
    name: "traefik-jwt-decode",
    version: "0.0.44",
    upstream: "SimonSchneider/traefik-jwt-decode",
    issueLabel: "#44",
    issueUrl: "https://github.com/SimonSchneider/traefik-jwt-decode/issues/44",
  },
];

const grid = document.getElementById("image-grid");
const emptyState = document.getElementById("empty-state");
const searchInput = document.getElementById("image-search");
const imageCount = document.getElementById("image-count");

imageCount.textContent = String(IMAGES.length);

function renderImages(filter = "") {
  const query = filter.trim().toLowerCase();
  const filtered = IMAGES.filter(
    (img) =>
      img.name.toLowerCase().includes(query) ||
      img.upstream.toLowerCase().includes(query) ||
      img.version.toLowerCase().includes(query)
  );

  grid.innerHTML = "";
  emptyState.classList.toggle("hidden", filtered.length > 0);

  for (const img of filtered) {
    const pullCmd = `docker pull ghcr.io/arm-oci/${img.name}:latest`;
    const card = document.createElement("article");
    card.className = "image-card";
    card.innerHTML = `
      <div class="card-top">
        <a class="card-title" href="https://github.com/ARM-oci/arm-oci/tree/main/projects/${img.name}" target="_blank" rel="noopener noreferrer">${img.name}</a>
        <span class="version-tag">v${img.version}</span>
      </div>
      <div class="card-meta">
        <span>Upstream: <a href="https://github.com/${img.upstream}" target="_blank" rel="noopener noreferrer">${img.upstream}</a></span>
        <span>ARM64: <a href="${img.issueUrl}" target="_blank" rel="noopener noreferrer">${img.issueLabel}</a></span>
      </div>
      <div class="pull-box">
        <code title="${pullCmd}">${pullCmd}</code>
        <button type="button" class="copy-btn" data-cmd="${pullCmd}">Copy</button>
      </div>
    `;
    grid.appendChild(card);
  }
}

grid.addEventListener("click", async (event) => {
  const btn = event.target.closest(".copy-btn");
  if (!btn) return;
  const cmd = btn.getAttribute("data-cmd");
  try {
    await navigator.clipboard.writeText(cmd);
    btn.textContent = "Copied";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = "Copy";
      btn.classList.remove("copied");
    }, 1600);
  } catch {
    btn.textContent = "Error";
  }
});

searchInput.addEventListener("input", (event) => {
  renderImages(event.target.value);
});

renderImages();
