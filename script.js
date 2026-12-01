const API_BASE = "https://portfolio-api-three-black.vercel.app/api/v1";
const ITSON_IDS = ["268975", "00000268975"];

const projectsGrid = document.getElementById("projects-grid");
const projectsStatus = document.getElementById("projects-status");
const modal = document.getElementById("project-modal");
const modalBody = document.getElementById("modal-body");
const modalClose = document.getElementById("modal-close");

let allProjects = [];

document.addEventListener("DOMContentLoaded", () => {
  initVanta();
  initAOS();
  initNavbar();
  initCopyEmail();
  initModal();
  setCurrentYear();
  fetchPublicProjects();
});

function initVanta() {
  if (typeof VANTA !== "undefined" && VANTA.HALO) {
    VANTA.HALO({
      el: "#vanta-bg",
      mouseControls: true,
      touchControls: true,
      gyroControls: false,
      minHeight: 200.0,
      minWidth: 200.0,
      baseColor: 0x1a0b2e,
      backgroundColor: 0x090913,
      amplitudeFactor: 1.4,
      size: 1.25
    });
  }
}

function initAOS() {
  if (typeof AOS !== "undefined") {
    AOS.init({
      duration: 750,
      once: true,
      offset: 60
    });
  }
}

function initNavbar() {
  const navbar = document.getElementById("navegacion");
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");

  if (navbar) {
    window.addEventListener("scroll", () => {
      navbar.classList.toggle("scrolled", window.scrollY > 30);
    });
  }

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("active");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }
}

function initCopyEmail() {
  const copyBtn = document.getElementById("copy-email-btn");
  const emailEl = document.getElementById("email-text");
  if (!copyBtn || !emailEl) return;

  const emailText = emailEl.textContent.trim();

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(emailText);
      copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copiado';
      setTimeout(() => {
        copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copiar';
      }, 2000);
    } catch {
      copyBtn.textContent = "Error al copiar";
    }
  });
}

function setCurrentYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

function escapeHTML(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function extractImageUrl(item) {
  if (typeof item === "string") return item.trim();
  if (item && typeof item === "object") {
    return String(item.url || item.src || item.secure_url || "").trim();
  }
  return "";
}

function normalizeProject(raw) {
  let images = [];
  if (Array.isArray(raw.images)) {
    images = raw.images.map(extractImageUrl).filter(Boolean);
  } else if (raw.image) {
    const url = extractImageUrl(raw.image);
    if (url) images = [url];
  } else if (raw.imageUrl) {
    const url = extractImageUrl(raw.imageUrl);
    if (url) images = [url];
  }

  let technologies = [];
  if (Array.isArray(raw.technologies)) {
    technologies = raw.technologies.map((t) => String(t).trim()).filter(Boolean);
  } else if (typeof raw.technologies === "string") {
    technologies = raw.technologies
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }

  return {
    id: String(raw._id || raw.id || Math.random().toString(36).slice(2)),
    title: raw.title || raw.name || "Proyecto sin título",
    description: raw.description || "Sin descripción disponible.",
    technologies,
    repository: raw.repository || raw.repoUrl || raw.github || "",
    liveUrl: raw.liveUrl || raw.demoUrl || raw.url || "",
    images
  };
}

function extractProjectsArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.projects)) return payload.projects;
  if (payload && Array.isArray(payload.data)) return payload.data;
  if (payload && Array.isArray(payload.result)) return payload.result;
  return [];
}

function renderLoadingState() {
  projectsStatus.innerHTML = "";
  projectsGrid.innerHTML = Array.from({ length: 3 })
    .map(() => '<div class="skeleton-card" aria-hidden="true"></div>')
    .join("");
}

async function requestById(itsonId) {
  const response = await fetch(
    `${API_BASE}/publicProjects/${encodeURIComponent(itsonId)}`,
    { method: "GET" }
  );

  if (!response.ok) {
    throw new Error(`Estado HTTP ${response.status} para ID ${itsonId}`);
  }

  const payload = await response.json();
  return extractProjectsArray(payload);
}

async function fetchPublicProjects() {
  renderLoadingState();

  let rawList = [];

  for (const id of ITSON_IDS) {
    try {
      const list = await requestById(id);
      if (list.length > 0) {
        rawList = list;
        break;
      }
    } catch (error) {
      console.warn(`No se obtuvieron proyectos con el ID ${id}:`, error);
    }
  }

  allProjects = rawList.map(normalizeProject);

  if (allProjects.length === 0) {
    projectsGrid.innerHTML = "";
    projectsStatus.innerHTML = "";
    return;
  }

  renderProjects(allProjects);
}

function renderProjects(projects) {
  projectsStatus.innerHTML = "";

  projectsGrid.innerHTML = projects
    .map((project, index) => {
      const cover = project.images[0]
        ? `<img src="${escapeHTML(project.images[0])}" alt="Vista previa de ${escapeHTML(project.title)}" loading="lazy">`
        : `<div class="project-placeholder"><i class="fa-solid fa-code"></i></div>`;

      const tagsHTML = project.technologies
        .map((tech) => `<span class="tech-tag">${escapeHTML(tech)}</span>`)
        .join("");

      const repoLink = project.repository
        ? `<a href="${escapeHTML(project.repository)}" target="_blank" rel="noopener noreferrer" class="project-link">
             <i class="fa-brands fa-github"></i> Código
           </a>`
        : "";

      const demoLink = project.liveUrl
        ? `<a href="${escapeHTML(project.liveUrl)}" target="_blank" rel="noopener noreferrer" class="project-link">
             <i class="fa-solid fa-arrow-up-right-from-square"></i> Demo
           </a>`
        : "";

      return `
        <article class="project-card fade-in-card" style="animation-delay: ${(index % 6) * 70}ms">
          <div class="project-image-wrap">${cover}</div>
          <div class="project-body">
            <h3 class="project-title">${escapeHTML(project.title)}</h3>
            <p class="project-desc">${escapeHTML(project.description)}</p>
            <div class="tech-tags">${tagsHTML}</div>
            <div class="project-actions">
              <button type="button" class="project-link" data-project-id="${escapeHTML(project.id)}">
                <i class="fa-regular fa-eye"></i> Detalles
              </button>
              ${repoLink}
              ${demoLink}
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  projectsGrid.querySelectorAll(".project-image-wrap img").forEach((img) => {
    img.addEventListener("error", () => {
      img.parentElement.innerHTML =
        '<div class="project-placeholder"><i class="fa-solid fa-code"></i></div>';
    });
  });

  projectsGrid.querySelectorAll("[data-project-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const project = allProjects.find((p) => p.id === btn.dataset.projectId);
      if (project) openModal(project);
    });
  });
}

function initModal() {
  if (!modal || !modalClose) return;

  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      closeModal();
    }
  });
}

function openModal(project) {
  const galleryHTML = project.images.length
    ? `<div class="modal-gallery">
         ${project.images
           .map((img) => `<img src="${escapeHTML(img)}" alt="${escapeHTML(project.title)}">`)
           .join("")}
       </div>`
    : "";

  const tagsHTML = project.technologies
    .map((tech) => `<span class="tech-tag">${escapeHTML(tech)}</span>`)
    .join("");

  const linksHTML = `
    <div class="project-actions">
      ${
        project.repository
          ? `<a href="${escapeHTML(project.repository)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">
               <i class="fa-brands fa-github"></i> Ver repositorio
             </a>`
          : ""
      }
      ${
        project.liveUrl
          ? `<a href="${escapeHTML(project.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
               <i class="fa-solid fa-arrow-up-right-from-square"></i> Visitar proyecto
             </a>`
          : ""
      }
    </div>
  `;

  modalBody.innerHTML = `
    ${galleryHTML}
    <h2>${escapeHTML(project.title)}</h2>
    <p class="modal-description">${escapeHTML(project.description)}</p>
    <div class="tech-tags">${tagsHTML}</div>
    ${linksHTML}
  `;

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}