import type {
  GithubReadme,
  GithubReadmeSection,
  GithubReadmeSettings,
  GithubReadmeSkill,
  ReadmeVisualElement,
} from "@/types";
import { getDefaultVisualElements } from "./templates/assetsCatalog";

export interface CompileReadmeOptions {
  interactiveIds?: boolean;
}

/** Map of skill names to verified skillicons.dev slugs */
export const SKILL_ICON_SLUGS: Record<string, string> = {
  javascript: "js",
  js: "js",
  typescript: "ts",
  ts: "ts",
  react: "react",
  "next.js": "nextjs",
  nextjs: "nextjs",
  vue: "vue",
  angular: "angular",
  "node.js": "nodejs",
  nodejs: "nodejs",
  express: "express",
  "express.js": "express",
  python: "py",
  fastapi: "fastapi",
  flask: "flask",
  django: "django",
  go: "go",
  golang: "go",
  rust: "rust",
  java: "java",
  "c++": "cpp",
  cpp: "cpp",
  c: "c",
  "c#": "cs",
  csharp: "cs",
  kotlin: "kotlin",
  html: "html",
  html5: "html",
  css: "css",
  css3: "css",
  tailwind: "tailwind",
  tailwindcss: "tailwind",
  bootstrap: "bootstrap",
  sass: "sass",
  mongodb: "mongodb",
  postgres: "postgres",
  postgresql: "postgres",
  mysql: "mysql",
  sqlite: "sqlite",
  redis: "redis",
  supabase: "supabase",
  firebase: "firebase",
  docker: "docker",
  kubernetes: "kubernetes",
  aws: "aws",
  gcp: "gcp",
  git: "git",
  github: "github",
  gitlab: "gitlab",
  linux: "linux",
  "arch linux": "arch",
  arch: "arch",
  nginx: "nginx",
  figma: "figma",
  postman: "postman",
  dart: "dart",
  flutter: "flutter",
  vscode: "vscode",
  "vs code": "vscode",
  "android studio": "androidstudio",
  android: "androidstudio",
  gradle: "gradle",
  bash: "bash",
  graphql: "graphql",
  redux: "redux",
  webpack: "webpack",
  vite: "vite",
  jest: "jest",
  matlab: "matlab",
  r: "r",
  swift: "swift",
  ubuntu: "ubuntu",
  neovim: "neovim",
  vim: "vim",
  threejs: "threejs",
  pytorch: "pytorch",
  tensorflow: "tensorflow",
  opencv: "opencv",
  vercel: "vercel",
  prisma: "prisma",
  sklearn: "sklearn",
  "scikit-learn": "sklearn",
  anaconda: "anaconda",
  nix: "nix",
  npm: "npm",
  dotnet: "dotnet",
  ".net": "dotnet",
};

/** Map of shields.io tech badge colors */
export const TECH_BADGE_COLORS: Record<string, string> = {
  C: "00599C?logo=c&logoColor=white",
  CSS3: "1572B6?logo=css3&logoColor=white",
  Dart: "0175C2?logo=dart&logoColor=white",
  HTML5: "E34F26?logo=html5&logoColor=white",
  Java: "ED8B00?logo=openjdk&logoColor=white",
  JavaScript: "F7DF1E?logo=javascript&logoColor=black",
  Kotlin: "7F52FF?logo=kotlin&logoColor=white",
  Android: "3DDC84?logo=android&logoColor=black",
  "Jetpack Compose": "4285F4?logo=jetpackcompose&logoColor=white",
  Python: "3776AB?logo=python&logoColor=white",
  TypeScript: "3178C6?logo=typescript&logoColor=white",
  Go: "00ADD8?logo=go&logoColor=white",
  Rust: "181717?logo=rust&logoColor=white",
  React: "20232A?logo=react&logoColor=61DAFB",
  "Next.js": "000000?logo=nextdotjs&logoColor=white",
  TailwindCSS: "06B6D4?logo=tailwindcss&logoColor=white",
  "Node.js": "339933?logo=nodedotjs&logoColor=white",
  FastAPI: "009688?logo=fastapi&logoColor=white",
  MongoDB: "47A248?logo=mongodb&logoColor=white",
  PostgreSQL: "4169E1?logo=postgresql&logoColor=white",
  Redis: "DC382D?logo=redis&logoColor=white",
  Docker: "2496ED?logo=docker&logoColor=white",
  Kubernetes: "326CE5?logo=kubernetes&logoColor=white",
  Linux: "181717?logo=linux&logoColor=FCC624",
  Bash: "121011?logo=gnubash&logoColor=white",
  Neovim: "57A143?logo=neovim&logoColor=white",
  PyTorch: "EE4C2C?logo=pytorch&logoColor=white",
  TensorFlow: "FF6F00?logo=tensorflow&logoColor=white",
  Git: "F05032?logo=git&logoColor=white",
  GitHub: "181717?logo=github&logoColor=white",
  Gradle: "02303A?logo=gradle&logoColor=white",
};

/** Resolve active visual elements merged with doc overrides */
export function resolveVisualElements(doc: Partial<GithubReadme>): ReadmeVisualElement[] {
  const templateId = doc.template || "shady-creation-backend";
  const defaults = getDefaultVisualElements(templateId, {
    bannerUrl: doc.bannerUrl,
    gifUrl: doc.gifUrl,
  });
  const saved = Array.isArray(doc.visualElements) ? doc.visualElements : [];
  if (saved.length === 0) return defaults;

  const byId = new Map(saved.map((el) => [el.id, el]));
  const merged = defaults.map((def) => {
    const custom = byId.get(def.id);
    if (!custom) return def;
    return {
      ...def,
      ...custom,
      defaultUrl: custom.defaultUrl || def.defaultUrl,
      capabilities: { ...def.capabilities, ...(custom.capabilities || {}) },
    };
  });
  // Include any user-added extra visual elements not in defaults
  saved.forEach((el) => {
    if (!defaults.some((d) => d.id === el.id)) merged.push(el);
  });
  return merged;
}

function getVisualElement(elements: ReadmeVisualElement[], id: string): ReadmeVisualElement | undefined {
  return elements.find((el) => el.id === id);
}

function normalizeDimAttr(val?: string): string {
  if (!val) return "";
  const trimmed = val.trim();
  if (/^\d+px$/i.test(trimmed)) return trimmed.slice(0, -2);
  return trimmed;
}

function renderVisualImgTag(el: ReadmeVisualElement | undefined, interactiveIds?: boolean): string {
  if (!el || el.visible === false || !el.url) return "";
  const attrs: string[] = [`src="${el.url}"`];
  const wAttr = normalizeDimAttr(el.width);
  const hAttr = normalizeDimAttr(el.height);
  if (wAttr) attrs.push(`width="${wAttr}"`);
  if (hAttr && hAttr !== "auto") attrs.push(`height="${hAttr}"`);
  attrs.push(`alt="${(el.alt || el.label || "Visual").replace(/"/g, "&quot;")}"`);

  const styles: string[] = [];
  if (typeof el.opacity === "number" && el.opacity < 100) {
    styles.push(`opacity:${(el.opacity / 100).toFixed(2)}`);
  }
  if (el.background) {
    styles.push(`background-color:${el.background}`, "border-radius:8px", "padding:4px");
  }
  if (el.spacing === "compact") styles.push("margin:2px 0");
  if (el.spacing === "relaxed") styles.push("margin:16px 0");
  if (styles.length > 0) attrs.push(`style="${styles.join(";")}"`);

  const imgHtml = `<img ${attrs.join(" ")} />`;
  if (interactiveIds) {
    return `<span data-visual-id="${el.id}" data-visual-label="${(el.label || el.id).replace(/"/g, "&quot;")}">${imgHtml}</span>`;
  }
  return imgHtml;
}

function renderVisualBlock(el: ReadmeVisualElement | undefined, interactiveIds?: boolean): string[] {
  if (!el || el.visible === false || !el.url) return [];
  const align = el.align || "center";
  const imgTag = renderVisualImgTag(el, interactiveIds);
  const out = [`<div align="${align}">`, `  ${imgTag}`, `</div>`];
  if (el.spacing === "relaxed") out.push("");
  return out;
}

/** Default section items for each template */
export function getDefaultSections(template = "shady-creation-backend"): GithubReadmeSection[] {
  if (template === "shady-creation-backend") {
    return [
      { id: "sec_header", type: "header", title: "Profile Header", enabled: true },
      { id: "sec_about", type: "about", title: "About Me", enabled: true },
      { id: "sec_socials", type: "socials", title: "Connect", enabled: true },
      { id: "sec_skills", type: "skills", title: "Tech Stack", enabled: true },
      { id: "sec_stats", type: "stats", title: "GitHub Stats", enabled: true },
      { id: "sec_graph", type: "graph", title: "Activity Graph", enabled: true },
      { id: "sec_projects", type: "projects", title: "Featured Projects", enabled: false },
    ];
  }

  if (template === "anandhan-monochrome") {
    return [
      { id: "sec_header", type: "header", title: "Profile Header", enabled: true },
      { id: "sec_about", type: "about", title: "About Me", enabled: true },
      { id: "sec_socials", type: "socials", title: "Connect", enabled: true },
      { id: "sec_skills", type: "skills", title: "Tech Stack", enabled: true },
      { id: "sec_stats", type: "stats", title: "GitHub Stats", enabled: true },
      { id: "sec_top_langs", type: "top_langs", title: "Most Used Languages", enabled: true },
      { id: "sec_graph", type: "graph", title: "Commit Activity", enabled: true },
      {
        id: "sec_philosophy",
        type: "custom",
        title: "Philosophy",
        enabled: true,
        customMarkdown: '"If you have a procedure with 10 parameters, you probably missed some."\n— Alan Perlis',
      },
      { id: "sec_projects", type: "projects", title: "Featured Projects", enabled: false },
    ];
  }

  if (template === "kkyago-manga-noir") {
    return [
      { id: "sec_header", type: "header", title: "Hero Banner", enabled: true },
      { id: "sec_about", type: "about", title: "Know About Me", enabled: true },
      { id: "sec_projects", type: "projects", title: "Top Projects (built to avoid manual labor)", enabled: true },
      { id: "sec_skills", type: "skills", title: "Tech Stack", enabled: true },
      { id: "sec_socials", type: "socials", title: "Connect", enabled: true },
      { id: "sec_graph", type: "graph", title: "Contribution", enabled: true },
    ];
  }

  if (template === "mohabbat-tokyo-ghoul") {
    return [
      { id: "sec_header", type: "header", title: "Kaneki Banner & Greeting", enabled: true },
      { id: "sec_about", type: "about", title: "About me", enabled: true },
      { id: "sec_stats", type: "stats", title: "Stats & Companion", enabled: true },
      { id: "sec_graph", type: "graph", title: "3D Calendar & Graph", enabled: true },
      { id: "sec_skills", type: "skills", title: "Languages-Frameworks-Tools", enabled: true },
      { id: "sec_competitive", type: "competitive", title: "Competitive programming", enabled: true },
    ];
  }

  if (template === "edson-persona-crimson") {
    return [
      { id: "sec_header", type: "header", title: "Persona Banner", enabled: true },
      { id: "sec_about", type: "about", title: "Who Am I?", enabled: true },
      { id: "sec_socials", type: "socials", title: "You can Click here", enabled: true },
      { id: "sec_graph", type: "graph", title: "My Contributions", enabled: true },
      { id: "sec_skills", type: "skills", title: "My Tech Stack", enabled: true },
      { id: "sec_projects", type: "projects", title: "Pinned Showcase", enabled: true },
    ];
  }

  return [
    { id: "sec_header", type: "header", title: "Profile Header", enabled: true },
    { id: "sec_about", type: "about", title: "About Me", enabled: true },
    { id: "sec_skills", type: "skills", title: "Skills & Tech Stack", enabled: true },
    { id: "sec_projects", type: "projects", title: "Featured Projects", enabled: true },
    { id: "sec_stats", type: "stats", title: "GitHub Statistics", enabled: true },
    { id: "sec_graph", type: "graph", title: "Contribution Graph", enabled: true },
    { id: "sec_socials", type: "socials", title: "Social Links", enabled: true },
    { id: "sec_experience", type: "experience", title: "Work Experience", enabled: false },
    { id: "sec_education", type: "education", title: "Education", enabled: false },
    { id: "sec_custom", type: "custom", title: "Notes / Philosophy", enabled: false },
  ];
}

/** Render a single skill badge */
export function renderSkillBadge(name: string, style = "for-the-badge", fallbackColor = "6366F1"): string {
  const matchKey = Object.keys(TECH_BADGE_COLORS).find(
    (k) => k.toLowerCase() === name.toLowerCase(),
  );
  const colorAndLogo = matchKey
    ? TECH_BADGE_COLORS[matchKey]
    : `${fallbackColor}?logo=code&logoColor=white`;
  return `<img src="https://img.shields.io/badge/${encodeURIComponent(name)}-${colorAndLogo}&style=${style}" alt="${name}" />`;
}

/** Render monochrome dark shield matching Kkyago reference */
function renderMonochromeShield(name: string, bgHex = "161b22"): string {
  const slug = SKILL_ICON_SLUGS[name.toLowerCase().trim()] || name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return `<img src="https://img.shields.io/badge/${encodeURIComponent(name.toUpperCase())}-${bgHex}?style=for-the-badge&logo=${encodeURIComponent(slug)}&logoColor=white" alt="${name}" />`;
}

/** Render skillicons.dev squircle icon row */
export function renderSkillIconsUrl(skills: GithubReadmeSkill[], theme = "dark", perLine = 12): string {
  const slugs = skills
    .map((s) => SKILL_ICON_SLUGS[s.name.toLowerCase().trim()])
    .filter(Boolean);
  const resolved = slugs.length > 0 ? slugs : ["js", "ts", "react", "nextjs", "nodejs", "py", "docker", "git"];
  const unique = Array.from(new Set(resolved)).join(",");
  return `https://skillicons.dev/icons?i=${unique}&theme=${theme}&perline=${perLine}`;
}

/** Build interactive 2-column split table honoring element position (left/right) */
function renderSplitTable(
  textHtml: string,
  visualEl: ReadmeVisualElement | undefined,
  textWidth = "64%",
  artWidth = "36%",
  interactiveIds?: boolean,
): string[] {
  const hasArt = visualEl && visualEl.visible !== false && Boolean(visualEl.url);
  if (!hasArt) {
    return [textHtml, ""];
  }
  const imgTag = renderVisualImgTag(visualEl, interactiveIds);
  const artCell = `    <td width="${artWidth}" align="${visualEl.align || "center"}" valign="middle">\n      ${imgTag}\n    </td>`;
  const textCell = `    <td width="${textWidth}" valign="middle" align="left">\n      ${textHtml}\n    </td>`;
  const isLeft = visualEl.position === "left";
  return [
    `<table border="0" data-layout="borderless" width="100%">`,
    `  <tr>`,
    isLeft ? artCell : textCell,
    isLeft ? textCell : artCell,
    `  </tr>`,
    `</table>`,
    "",
  ];
}

/** Compiles full GitHub-compatible markdown from state and visual elements */
export function compileReadmeToMarkdown(
  doc: Partial<GithubReadme>,
  options: CompileReadmeOptions = {},
): string {
  const { interactiveIds = false } = options;
  const profile = doc.profile || { name: "", headline: "", bio: "", githubUsername: "octocat" };
  const stats = doc.statsConfig || {
    showGithubStats: true,
    showStreakStats: true,
    showTopLangs: true,
    showTrophies: false,
    showActivityGraph: true,
    statsTheme: "github_dark",
  };
  const settings: GithubReadmeSettings = doc.settings || {
    headerStyle: "minimal",
    layout: "centered",
    badgesStyle: "for-the-badge",
  };
  const skills = Array.isArray(doc.skills) ? doc.skills : [];
  const socialLinks = Array.isArray(doc.socialLinks) ? doc.socialLinks : [];
  const projects = Array.isArray(doc.projects) ? doc.projects : [];
  const experience = Array.isArray(doc.experience) ? doc.experience : [];
  const education = Array.isArray(doc.education) ? doc.education : [];
  const certifications = Array.isArray(doc.certifications) ? doc.certifications : [];
  const achievements = Array.isArray(doc.achievements) ? doc.achievements : [];
  const sections =
    Array.isArray(doc.sections) && doc.sections.length > 0
      ? doc.sections
      : getDefaultSections(doc.template || "shady-creation-backend");

  const visuals = resolveVisualElements(doc);
  const bannerEl = getVisualElement(visuals, "banner");
  const mascotEl = getVisualElement(visuals, "mascot");
  const secondaryEl = getVisualElement(visuals, "secondary_art");
  const dividerEl = getVisualElement(visuals, "divider");
  const footerEl = getVisualElement(visuals, "footer_art");

  const name = profile.name || "Developer";
  const headline = profile.headline || "Full-Stack Software Engineer";
  const githubUser = profile.githubUsername || "octocat";
  const statsTheme = stats.statsTheme || "github_dark";
  const badgeStyle = settings.badgesStyle || "for-the-badge";
  const accentHex = (settings.accentColor || "#38BDF8").replace(/^#/, "");
  const templateId = doc.template || "shady-creation-backend";
  const spacingSpacer = settings.sectionSpacing === "relaxed" ? ["<br/>"] : [];

  const lines: string[] = [];

  sections.forEach((sec) => {
    if (!sec.enabled) return;

    switch (sec.type) {
      // =================================================
      // HEADER
      // =================================================
      case "header": {
        if (templateId === "shady-creation-backend") {
          lines.push(...renderVisualBlock(bannerEl, interactiveIds), "");
          lines.push(
            `<h1 align="center">Hi 👋, ${name === "Imma Shady" ? "Imma Shady" : name}</h1>`,
            `<p align="center"><b>${profile.currentRole || "Backend Developer"}</b></p>`,
            `<p align="center"><code data-style="plain">${profile.headline || "Just Code Nig"}</code></p>`,
            `<p align="center">${profile.currentWork || "Building reliable backend systems with clean architecture and scalable solutions."}</p>`,
            "",
          );
          break;
        }

        if (templateId === "anandhan-monochrome") {
          const headingText = name === "Anandhan" ? "Howdy,I'm Anandhan" : `Howdy, I'm ${name}`;
          lines.push(...renderVisualBlock(bannerEl, interactiveIds), "");
          lines.push(
            `<h1 align="center">${headingText}</h1>`,
            `<p align="center"><b>${profile.currentRole || "Forward Deployed Engineer"}</b></p>`,
            `<p align="center"><em style="font-size:15px;letter-spacing:0.02em;">${profile.headline || "It laughs lo"}</em></p>`,
            `<p align="center"><sub><em>${profile.currentWork || "I don't build projects — I unleash them, and the stars weep as they burn."}</em></sub></p>`,
          );
          lines.push(...renderVisualBlock(dividerEl, interactiveIds), "");
          break;
        }

        if (templateId === "kkyago-manga-noir") {
          lines.push(...renderVisualBlock(bannerEl, interactiveIds), "");
          lines.push(
            `<p align="center">`,
            `  <img src="https://img.shields.io/badge/STARS-13-0d1117?style=for-the-badge&logo=github&logoColor=white" alt="Stars" />`,
            `  <img src="https://img.shields.io/badge/FORKS-0-0d1117?style=for-the-badge&logo=git&logoColor=white" alt="Forks" />`,
            `  <img src="https://img.shields.io/badge/FOLLOWERS-2-0d1117?style=for-the-badge&logo=github&logoColor=white" alt="Followers" />`,
            `</p>`,
            "",
          );
          break;
        }

        if (templateId === "mohabbat-tokyo-ghoul") {
          lines.push(...renderVisualBlock(bannerEl, interactiveIds), "");
          lines.push(
            `<h1 align="center">🤖 Hi, I'm <span style="color:#3b82f6;">${name}!</span></h1>`,
            `<p align="center">`,
          );
          socialLinks.slice(0, 6).forEach((s) => {
            const pSlug = s.platform.toLowerCase().replace(/[^a-z0-9]/g, "");
            lines.push(
              `  <a href="${s.url}" target="_blank"><img src="https://img.shields.io/badge/${encodeURIComponent(s.platform)}-1a1b27?style=flat-square&logo=${encodeURIComponent(pSlug)}&logoColor=70a5fd" alt="${s.platform}" /></a>`,
            );
          });
          lines.push(`</p>`, "");
          break;
        }

        if (templateId === "edson-persona-crimson") {
          lines.push(...renderVisualBlock(bannerEl, interactiveIds), "");
          lines.push(
            `<p align="center">`,
            `  <img src="https://img.shields.io/badge/%E2%98%86%20STARS-29-dc2626?style=for-the-badge&labelColor=b91c1c" alt="Stars" />`,
            `  <img src="https://img.shields.io/badge/%E2%92%AF%20FORKS-4-dc2626?style=for-the-badge&labelColor=b91c1c" alt="Forks" />`,
            `  <img src="https://img.shields.io/badge/FOLLOWERS-32-dc2626?style=for-the-badge&labelColor=b91c1c" alt="Followers" />`,
            `</p>`,
            "",
          );
          break;
        }

        if (templateId === "claude-data-wave") {
          lines.push(...renderVisualBlock(bannerEl, interactiveIds), "");
          lines.push(
            `<p align="center">`,
            `  <img src="https://img.shields.io/badge/%F0%9F%8E%B5_${encodeURIComponent(name)}-${encodeURIComponent(profile.currentRole || "AI_Builder")}-0a192f?style=for-the-badge&labelColor=0f172a" alt="Now Building" />`,
            `  <img src="https://img.shields.io/badge/%5B_Surfing_the_Data--Wave_%5D-${accentHex}?style=for-the-badge" alt="Data Wave" />`,
            `</p>`,
            "",
            `<h1 align="center">${name}</h1>`,
            `<p align="center"><b>${headline}</b></p>`,
            "",
          );
          lines.push(...renderVisualBlock(dividerEl, interactiveIds), "");
          break;
        }

        if (templateId === "crimson-code-matrix") {
          lines.push(...renderVisualBlock(bannerEl, interactiveIds), "");
          lines.push(
            `<h1 align="center">${name}</h1>`,
            `<p align="center"><b>${profile.currentRole || "QA Automation & Systems Engineer"}</b></p>`,
            `<p align="center"><code>${headline}</code></p>`,
            "",
          );
          lines.push(...renderVisualBlock(dividerEl, interactiveIds), "");
          break;
        }

        if (templateId === "dore-void-rice") {
          lines.push(...renderVisualBlock(bannerEl, interactiveIds), "");
          lines.push(
            `<h1 align="center">${name}</h1>`,
            `<p align="center"><code data-style="plain">${profile.location || "void@linux"} ~ % ${headline}</code></p>`,
            "",
          );
          break;
        }

        if (templateId === "gruvbox-eva-telemetry") {
          const neofetchText = [
            `<p><code><strong style="color:#fabd2f;">${githubUser}@unit01</strong></code></p>`,
            `<p><strong>Role:</strong> ${profile.currentRole || "Systems Engineer"}<br/>`,
            `<strong>Host:</strong> ${profile.location || "Arch Linux x86_64"}<br/>`,
            `<strong>Focus:</strong> ${profile.currentWork || "Performance & Telemetry"}<br/>`,
            `<strong>Stack:</strong> ${profile.learning || "Rust, Go, Linux, Neovim"}</p>`,
            `<p>${profile.bio || ""}</p>`,
          ].join("\n      ");
          lines.push(
            `<h1 align="center">⚡ ${name} — ${headline}</h1>`,
            ...renderSplitTable(neofetchText, mascotEl, "58%", "42%", interactiveIds),
            ...renderVisualBlock(secondaryEl, interactiveIds),
            "",
          );
          break;
        }

        // pixel-skull-hacker & generic custom fallback
        lines.push(...renderVisualBlock(bannerEl, interactiveIds), "");
        lines.push(
          `<h1 align="center">${name}</h1>`,
          `<p align="center"><b>${headline}</b></p>`,
          profile.location ? `<p align="center"><code>📍 ${profile.location}</code></p>` : "",
          "",
        );
        break;
      }

      // =================================================
      // ABOUT / INTRO
      // =================================================
      case "about":
      case "intro": {
        if (templateId === "shady-creation-backend") {
          const paragraphs = (profile.bio || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
          const bodyHtml = paragraphs.length
            ? paragraphs.map((p) => `<p>${p.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")}</p>`).join("\n      ")
            : `<p><strong>${name}</strong>, Here — focused on backend systems and scalable architecture.</p>`;
          lines.push(`<h3 align="center">🚀 ${sec.title || "About Me"}</h3>`, ...renderSplitTable(bodyHtml, mascotEl, "60%", "40%", interactiveIds));
          break;
        }

        if (templateId === "anandhan-monochrome") {
          const paragraphs = (profile.bio || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
          const bodyHtml = paragraphs.length
            ? paragraphs.map((p) => `<p>${p.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")}</p>`).join("\n      ")
            : `<p>${name}, Here — building resilient systems that last.</p>`;
          lines.push(`<h3 align="center">${sec.title || "About Me"}</h3>`, ...renderSplitTable(bodyHtml, mascotEl, "66%", "34%", interactiveIds));
          break;
        }

        if (templateId === "kkyago-manga-noir") {
          const bioHtml = [
            `<h3>Hey there! I'm ${name}</h3>`,
            `<p>${profile.bio || "Information Systems student & Android Interface builder."}</p>`,
          ].join("\n      ");
          lines.push(`<h2 align="center">${sec.title || "Know About Me"}</h2>`, ...renderSplitTable(bioHtml, mascotEl, "68%", "32%", interactiveIds));
          break;
        }

        if (templateId === "mohabbat-tokyo-ghoul") {
          const infoRows = [
            `<tr><td>🎓 <strong>${profile.currentRole || "CSE Student"}</strong></td></tr>`,
            `<tr><td>📍 <strong>Location:</strong> ${profile.location || "Dhaka, Bangladesh"}</td></tr>`,
            `<tr><td>⚡ <strong>Core:</strong> ${profile.askMeAbout || "Open-source contributor"}</td></tr>`,
            `<tr><td>🦀 <strong>Currently building:</strong> ${profile.currentWork || "Rust tools"}</td></tr>`,
            `<tr><td>💻 <strong>Environment:</strong> ${profile.learning || "Arch Linux • Hyprland"}</td></tr>`,
            `<tr><td>💙 <strong>Note:</strong> ${profile.funFact || "Code • Sleep • Sing"}</td></tr>`,
          ].join("\n        ");
          const tableCard = `<table width="100%">\n        ${infoRows}\n      </table>`;
          lines.push(`### ${sec.title || "About me"}`, ...renderSplitTable(tableCard, mascotEl, "72%", "28%", interactiveIds));
          break;
        }

        if (templateId === "edson-persona-crimson") {
          const paragraphs = (profile.bio || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
          const formatted = paragraphs
            .map((p) => `<p>${p.replace(/`([^`]+)`/g, "<code>$1</code>")}</p>`)
            .join("\n      ");
          const rightBio = `<h3 align="center">${sec.title || "Who Am I?"}</h3>\n      ${formatted}`;
          lines.push(...renderSplitTable(rightBio, mascotEl, "62%", "38%", interactiveIds));
          break;
        }

        if (templateId === "dore-void-rice") {
          const leftTerm = [
            `<p><code>Host......... ${githubUser}@void</code><br/>`,
            `<code>Role......... ${profile.currentRole || "Systems Engineer"}</code><br/>`,
            `<code>Shell........ zsh / nvim</code><br/>`,
            `<code>Location..... ${profile.location || "Global"}</code><br/>`,
            `<code>Focus........ ${profile.currentWork || "Minimalist systems"}</code></p>`,
          ].join("");
          const rightTree = `<p><strong>// manifesto.txt</strong></p><p>${profile.bio || ""}</p>`;
          lines.push(
            `### > whoami`,
            `<table border="0" data-layout="borderless" width="100%"><tr><td width="48%" valign="top">${leftTerm}</td><td width="52%" valign="top">${rightTree}</td></tr></table>`,
            "",
          );
          break;
        }

        if (templateId === "gruvbox-eva-telemetry") {
          break; // already rendered alongside Eva-01 in header split
        }

        lines.push(`### 👨‍💻 ${sec.title || "About Me"}`);
        if (profile.bio) lines.push(profile.bio, "");
        const facts: string[] = [];
        if (profile.currentRole) facts.push(`- 💼 **Role:** ${profile.currentRole}`);
        if (profile.currentWork) facts.push(`- 🚀 **Building:** ${profile.currentWork}`);
        if (profile.learning) facts.push(`- 🌱 **Learning:** ${profile.learning}`);
        if (profile.location) facts.push(`- 📍 **Location:** ${profile.location}`);
        if (profile.email) facts.push(`- 📫 **Contact:** [${profile.email}](mailto:${profile.email})`);
        if (facts.length > 0) lines.push(...facts, "");
        break;
      }

      // =================================================
      // SKILLS & TECH STACK
      // =================================================
      case "skills": {
        if (templateId === "shady-creation-backend") {
          const slugs = skills.map((s) => SKILL_ICON_SLUGS[s.name.toLowerCase().trim()]).filter(Boolean);
          const uniqueSlugs = Array.from(new Set(slugs.length > 0 ? slugs : ["py", "fastapi", "postgres", "flask", "docker", "git", "github", "vscode", "html", "css", "c", "aws"]));
          const row1 = uniqueSlugs.slice(0, 12);
          const restRows: string[][] = [];
          for (let i = 12; i < uniqueSlugs.length; i += 12) restRows.push(uniqueSlugs.slice(i, i + 12));
          lines.push(`<h3 align="center">💻 ${sec.title || "Tech Stack"}</h3>`);
          [row1, ...restRows].forEach((row) => {
            lines.push(
              `<p align="center"><a href="https://skillicons.dev"><img src="https://skillicons.dev/icons?i=${row.join(",")}&theme=dark&perline=${row.length}" alt="Tech Stack Icons" /></a></p>`,
            );
          });
          lines.push("");
          break;
        }

        if (templateId === "anandhan-monochrome") {
          const slugs = skills.map((s) => SKILL_ICON_SLUGS[s.name.toLowerCase().trim()]).filter(Boolean);
          const uniqueSlugs = Array.from(
            new Set(
              slugs.length > 0
                ? slugs
                : ["cpp", "html", "js", "py", "vercel", "firebase", "mongodb", "django", "express", "fastapi", "npm", "nextjs", "nodejs", "tailwind", "react", "postgres", "redis", "docker", "linux", "flask", "sqlite", "vscode", "pytorch", "tensorflow", "opencv", "git", "github", "figma", "postman"],
            ),
          );
          lines.push(`<h3 align="center">💻 ${sec.title || "Tech Stack"}</h3>`);
          if (uniqueSlugs.length >= 25) {
            const row1 = uniqueSlugs.slice(0, 10);
            const row2 = uniqueSlugs.slice(10, 19);
            const row3Left = uniqueSlugs.slice(19, 22);
            const row3Right = uniqueSlugs.slice(22, 25);
            const row4Left = uniqueSlugs.slice(25, 28);
            const row4Right = uniqueSlugs.slice(28);
            lines.push(
              `<p align="center"><img src="https://skillicons.dev/icons?i=${row1.join(",")}&theme=dark&perline=${row1.length}" alt="Tech Stack Row 1" /></p>`,
              `<p align="center"><img src="https://skillicons.dev/icons?i=${row2.join(",")}&theme=dark&perline=${row2.length}" alt="Tech Stack Row 2" /></p>`,
              `<p align="center"><img src="https://skillicons.dev/icons?i=${row3Left.join(",")}&theme=dark&perline=${row3Left.length}" alt="Tech Stack Row 3 Left" /><span style="display:inline-block;width:96px;">&nbsp;</span><img src="https://skillicons.dev/icons?i=${row3Right.join(",")}&theme=dark&perline=${row3Right.length}" alt="Tech Stack Row 3 Right" /></p>`,
              `<p align="center"><img src="https://skillicons.dev/icons?i=${row4Left.join(",")}&theme=dark&perline=${row4Left.length}" alt="Tech Stack Row 4 Left" />${row4Right.length > 0 ? `<span style="display:inline-block;width:180px;">&nbsp;</span><img src="https://skillicons.dev/icons?i=${row4Right.join(",")}&theme=dark&perline=${row4Right.length}" alt="Tech Stack Row 4 Right" />` : ""}</p>`,
            );
          } else {
            lines.push(`<p align="center"><img src="https://skillicons.dev/icons?i=${uniqueSlugs.join(",")}&theme=dark&perline=8" alt="Tech Stack" /></p>`);
          }
          lines.push("");
          break;
        }

        if (templateId === "kkyago-manga-noir") {
          const grouped = new Map<string, GithubReadmeSkill[]>();
          skills.forEach((sk) => {
            const cat = sk.category || "Tools";
            if (!grouped.has(cat)) grouped.set(cat, []);
            grouped.get(cat)!.push(sk);
          });
          lines.push(`<h2 align="center">${sec.title || "Tech Stack"}</h2>`, `<table width="100%">`);
          grouped.forEach((items, cat) => {
            const badges = items.map((i) => renderMonochromeShield(i.name, "161b22")).join(" ");
            lines.push(`  <tr><td width="18%" align="center"><strong>${cat}</strong></td><td align="left">${badges}</td></tr>`);
          });
          lines.push(`</table>`, "");
          break;
        }

        if (templateId === "mohabbat-tokyo-ghoul") {
          const iconsUrl = renderSkillIconsUrl(skills, "dark", 7);
          lines.push(
            `<h3 align="center">⚔ ${sec.title || "Languages-Frameworks-Tools"} ⚔</h3>`,
            `<table width="100%"><tr><td align="center"><img src="${iconsUrl}" alt="Languages Frameworks Tools" /></td></tr></table>`,
            "",
          );
          break;
        }

        if (templateId === "edson-persona-crimson") {
          const iconsUrl = renderSkillIconsUrl(skills, "dark", 6);
          const leftCol = [
            `<div align="center"><img src="/readme-assets/edson-ribbon-stack.svg" width="230" alt="My Tech Stack" /></div>`,
            `<p align="center"><img src="${iconsUrl}" alt="Tech Stack Grid" /></p>`,
          ].join("\n      ");
          const rightCol = `<div align="center"><img src="/readme-assets/edson-stats-combo.svg" width="96%" alt="Pinned Project & Streak" /></div>`;
          lines.push(
            `<table border="0" data-layout="borderless" width="100%">`,
            `  <tr>`,
            `    <td width="48%" valign="top" align="center">${leftCol}</td>`,
            `    <td width="52%" valign="top" align="center">${rightCol}</td>`,
            `  </tr>`,
            `</table>`,
            "",
          );
          break;
        }

        // Creative templates Tech Stack
        lines.push(`<h3 align="center">🛠️ ${sec.title || "Tech Stack"}</h3>`, `<p align="center">`);
        if (templateId === "dore-void-rice" || templateId === "pixel-skull-hacker") {
          skills.forEach((sk) => lines.push(`  ${renderMonochromeShield(sk.name, "0d1117")}`));
        } else if (templateId === "gruvbox-eva-telemetry") {
          skills.forEach((sk) => lines.push(`  ${renderSkillBadge(sk.name, "flat-square", "D79921")}`));
        } else {
          skills.forEach((sk) => lines.push(`  ${renderSkillBadge(sk.name, badgeStyle, accentHex)}`));
        }
        lines.push(`</p>`, "");
        break;
      }

      // =================================================
      // SOCIALS
      // =================================================
      case "socials":
      case "contact": {
        if (templateId === "shady-creation-backend" || templateId === "anandhan-monochrome") {
          const iconMap: Record<string, string> = {
            github: "/readme-assets/icon-github.svg",
            linkedin: "/readme-assets/icon-linkedin.svg",
            gmail: "/readme-assets/icon-gmail.svg",
            email: "/readme-assets/icon-gmail.svg",
          };
          lines.push(`<h3 align="center">🤝 ${sec.title || "Connect"}</h3>`, `<p align="center">`);
          socialLinks.forEach((s) => {
            const key = s.platform.toLowerCase().trim();
            const iconPath = iconMap[key];
            if (iconPath) {
              lines.push(`  <a href="${s.url}" target="_blank"><img src="${iconPath}" width="42" height="42" alt="${s.platform}" /></a>&nbsp;`);
            } else {
              lines.push(`  <a href="${s.url}" target="_blank"><img src="https://img.shields.io/badge/${encodeURIComponent(s.platform)}-161B22?style=flat-square&logo=${encodeURIComponent(key)}&logoColor=white" alt="${s.platform}" /></a>&nbsp;`);
            }
          });
          lines.push(`</p>`, "");
          break;
        }

        if (templateId === "edson-persona-crimson") {
          lines.push(`<p align="center"><strong>${sec.title || "You can Click here"}</strong></p>`, `<p align="center">`);
          socialLinks.forEach((s) => {
            const slug = s.platform.toLowerCase().replace(/[^a-z0-9]/g, "");
            lines.push(`  <a href="${s.url}" target="_blank"><img src="https://img.shields.io/badge/${encodeURIComponent(s.platform.toUpperCase())}-dc2626?style=for-the-badge&logo=${encodeURIComponent(slug)}&logoColor=white" alt="${s.platform}" /></a>`);
          });
          lines.push(`</p>`, "");

          // Caution box + right Comic Dagger matching Reference 3!
          const cautionText = (profile.currentWork || "Code is never finished, it only gets better.\nWhat you see here is built with practice, curiosity, and persistence.")
            .split("\n")
            .join("<br/><br/>");
          const cautionHtml = `<blockquote class="gh-readme-blockquote" style="border-left-color:#dc2626;background:rgba(220,38,38,0.08);"><strong style="color:#ef4444;">⚠ Caution</strong><br/><br/>${cautionText}</blockquote>`;
          lines.push(...renderSplitTable(cautionHtml, secondaryEl, "74%", "26%", interactiveIds));
          break;
        }

        if (templateId === "kkyago-manga-noir") {
          lines.push(`<h2 align="center">${sec.title || "Connect"}</h2>`, `<p align="center">`);
          socialLinks.forEach((s) => {
            lines.push(`  <a href="${s.url}" target="_blank">${renderMonochromeShield(s.platform, "161b22")}</a>`);
          });
          lines.push(`</p>`, "");
          break;
        }

        lines.push(`<h3 align="center">📬 ${sec.title || "Connect"}</h3>`, `<p align="center">`);
        socialLinks.forEach((s) => {
          const slug = s.platform.toLowerCase().replace(/[^a-z0-9]/g, "");
          const color = templateId === "gruvbox-eva-telemetry" ? "D79921" : "181717";
          lines.push(`  <a href="${s.url}" target="_blank"><img src="https://img.shields.io/badge/${encodeURIComponent(s.platform)}-${color}?style=${badgeStyle}&logo=${encodeURIComponent(slug)}&logoColor=white" alt="${s.platform}" /></a>`);
        });
        lines.push(`</p>`, "");
        break;
      }

      // =================================================
      // PROJECTS
      // =================================================
      case "projects": {
        if (templateId === "edson-persona-crimson") {
          break; // Pinned repo already inside Bottom Bento in Edson reference
        }

        if (templateId === "kkyago-manga-noir") {
          const itemsHtml = [
            `<p align="left"><strong>${sec.title || "Top Projects"}</strong></p>`,
            ...projects.map((p) => {
              const titleBadge = renderMonochromeShield(p.title, "161b22");
              const linkPrefix = p.link ? `<a href="${p.link}" target="_blank">${titleBadge}</a>` : titleBadge;
              return `<p>${linkPrefix} &nbsp; ${p.description || ""}</p>`;
            }),
          ].join("\n      ");
          lines.push(...renderSplitTable(itemsHtml, secondaryEl, "78%", "22%", interactiveIds));
          break;
        }

        if (projects.length === 0) break;
        lines.push(
          `### 📦 ${sec.title || "Featured Projects"}`,
          `| Repository | Overview | Stack |`,
          `| :--- | :--- | :--- |`,
        );
        projects.forEach((p) => {
          const link = p.link ? `[**${p.title}**](${p.link})` : `**${p.title}**`;
          lines.push(`| ${link} | ${p.description || "—"} | \`${p.tech || "Code"}\` |`);
        });
        lines.push("");
        break;
      }

      // =================================================
      // STATS
      // =================================================
      case "stats": {
        if (templateId === "shady-creation-backend") {
          const usePresetStats = !githubUser || githubUser === "midnightshady" || githubUser === "octocat";
          const statsSrc = usePresetStats
            ? "/readme-assets/shady-stats-card.svg"
            : `https://streak-stats.demolab.com/?user=${githubUser}&theme=github_dark&hide_border=true`;
          lines.push(
            `<h3 align="center">📊 ${sec.title || "GitHub Stats"}</h3>`,
            `<p align="center"><img src="${statsSrc}" width="460" alt="GitHub Stats" /></p>`,
            "",
          );
          break;
        }

        if (templateId === "anandhan-monochrome") {
          const usePresetStats = !githubUser || githubUser === "Anandhan-project" || githubUser === "octocat";
          const statsSrc = usePresetStats
            ? "/readme-assets/anandhan-stats-card.svg"
            : `https://streak-stats.demolab.com/?user=${githubUser}&theme=github_dark&ring=fbbf24&fire=fbbf24`;
          lines.push(
            `<h3 align="center">📊 ${sec.title || "GitHub Stats"}</h3>`,
            `<p align="center"><img src="${statsSrc}" width="495" alt="GitHub Stats" /></p>`,
            "",
          );
          break;
        }

        if (templateId === "mohabbat-tokyo-ghoul") {
          const usePreset = !githubUser || githubUser === "Andrew-Velox" || githubUser === "octocat";
          const statsPanel = usePreset
            ? `<img src="/readme-assets/mohabbat-stats-stack.svg" width="380" alt="Mohabbat GitHub Stats" />`
            : `<img src="https://streak-stats.demolab.com/?user=${githubUser}&theme=tokyonight&hide_border=false" width="380" alt="Streak Stats" />`;
          lines.push(...renderSplitTable(statsPanel, secondaryEl, "60%", "40%", interactiveIds));
          break;
        }

        lines.push(
          `<h3 align="center">📊 ${sec.title || "GitHub Stats"}</h3>`,
          `<p align="center">`,
          `  <img src="https://streak-stats.demolab.com/?user=${githubUser}&background=0d1117&border=30363d&stroke=21262d&ring=${accentHex}&fire=${accentHex}&currStreakLabel=${accentHex}&currStreakNum=ffffff&sideNums=ffffff&sideLabels=c9d1d9&dates=8b949e" width="460" alt="GitHub Streak Stats" />`,
          `</p>`,
          "",
        );
        break;
      }

      // =================================================
      // TOP LANGUAGES
      // =================================================
      case "top_langs": {
        if (templateId === "anandhan-monochrome") {
          lines.push(`<p align="center"><img src="/readme-assets/anandhan-top-langs.svg" width="350" alt="Most Used Languages" /></p>`, "");
          break;
        }
        lines.push(
          `<h3 align="center">📈 ${sec.title || "Most Used Languages"}</h3>`,
          `<p align="center"><img src="/readme-assets/anandhan-top-langs.svg" width="350" alt="Most Used Languages" /></p>`,
          "",
        );
        break;
      }

      // =================================================
      // CONTRIBUTION GRAPH
      // =================================================
      case "graph": {
        if (templateId === "shady-creation-backend") {
          const usePreset = !githubUser || githubUser === "midnightshady" || githubUser === "octocat";
          const graphSrc = usePreset
            ? "/readme-assets/shady-activity-graph.svg"
            : `https://github-readme-activity-graph.vercel.app/graph?username=${githubUser}&theme=github-compact&hide_border=true`;
          lines.push(`<h3 align="center">📈 ${sec.title || "Activity Graph"}</h3>`, `<div align="center"><img src="${graphSrc}" width="94%" alt="Activity Graph" /></div>`, "");
          break;
        }

        if (templateId === "anandhan-monochrome") {
          lines.push(`<h3 align="center">⚔️ ${sec.title || "Commit Activity"}</h3>`, `<div align="center"><img src="/readme-assets/anandhan-snake-grid.svg" width="96%" alt="Commit Activity Grid" /></div>`, "");
          break;
        }

        if (templateId === "kkyago-manga-noir") {
          lines.push(`<h2 align="center">${sec.title || "Contribution"}</h2>`, `<div align="center"><img src="/readme-assets/kkyago-contrib-grid.svg" width="96%" alt="Contribution Graph" /></div>`, "");
          break;
        }

        if (templateId === "mohabbat-tokyo-ghoul") {
          lines.push(`<div align="center"><img src="/readme-assets/mohabbat-contrib-hub.svg" width="96%" alt="3D Calendar and Graph" /></div>`, "");
          break;
        }

        if (templateId === "edson-persona-crimson") {
          lines.push(
            `<div align="center"><img src="/readme-assets/edson-ribbon-contrib.svg" width="260" alt="My Contributions" /></div>`,
            `<div align="center"><img src="/readme-assets/edson-contrib-graph.svg" width="96%" alt="My Contributions Curve" /></div>`,
            "",
          );
          break;
        }

        if (templateId === "dore-void-rice") {
          lines.push(`<h3 align="center">${sec.title || "Activity Grid"}</h3>`, `<div align="center"><img src="/readme-assets/kkyago-contrib-grid.svg" width="95%" alt="Contribution Matrix" /></div>`, "");
          break;
        }

        const useSampleCurve = !githubUser || githubUser === "midnightshady" || githubUser === "octocat";
        const curveSrc = useSampleCurve
          ? templateId === "crimson-code-matrix"
            ? "/readme-assets/edson-contrib-graph.svg"
            : "/readme-assets/shady-activity-graph.svg"
          : `https://github-readme-activity-graph.vercel.app/graph?username=${githubUser}&theme=${statsTheme === "radical" ? "react-dark" : "github-compact"}&hide_border=true`;
        lines.push(
          `<h3 align="center">📈 ${sec.title || "Activity Graph"}</h3>`,
          `<div align="center"><img src="${curveSrc}" width="94%" alt="Activity Graph" /></div>`,
          "",
        );
        break;
      }

      // =================================================
      // COMPETITIVE / WORK / EDU / CUSTOM
      // =================================================
      case "competitive": {
        if (templateId === "mohabbat-tokyo-ghoul") {
          lines.push(
            `<h3 align="center">💻 ${sec.title || "Competitive programming"} 💻</h3>`,
            `<div align="center"><img src="/readme-assets/mohabbat-cp-card.svg" width="92%" alt="Competitive Programming Stats" /></div>`,
            "",
          );
          break;
        }
        break;
      }

      case "experience": {
        if (experience.length === 0) break;
        lines.push(`### 💼 ${sec.title || "Work Experience"}`);
        experience.forEach((e) => lines.push(`- **${e.role}** @ ${e.company} (${e.period})${e.description ? ` — ${e.description}` : ""}`));
        lines.push("");
        break;
      }

      case "education": {
        if (education.length === 0) break;
        lines.push(`### 🎓 ${sec.title || "Education"}`);
        education.forEach((e) => lines.push(`- **${e.degree}**, ${e.institution} (${e.year})`));
        lines.push("");
        break;
      }

      case "certifications": {
        if (certifications.length === 0) break;
        lines.push(`### 📜 ${sec.title || "Certifications"}`);
        certifications.forEach((c) => lines.push(`- ${c}`));
        lines.push("");
        break;
      }

      case "achievements": {
        if (achievements.length === 0) break;
        lines.push(`### 🏆 ${sec.title || "Achievements"}`);
        achievements.forEach((a) => lines.push(`- ${a}`));
        lines.push("");
        break;
      }

      case "custom": {
        if (templateId === "anandhan-monochrome") {
          const rawQuote = (sec.customMarkdown || profile.funFact || '"If you have a procedure with 10 parameters, you probably missed some."\n— Alan Perlis').trim();
          const quoteParts = rawQuote.split(/\r?\n/);
          const quoteLine = quoteParts[0] || rawQuote;
          const authorLine = quoteParts[1] || "- Alan Perlis";
          lines.push(
            `<h3 align="center">⚔️ ${sec.title || "Philosophy"}</h3>`,
            `<table border="0" data-layout="philosophy-box"><tr><td align="left"><p><em>${quoteLine}</em></p><p align="right"><span style="color:#f43f5e;font-style:italic;font-size:13px;">${authorLine.replace(/^—\s*/, "- ")}</span></p></td></tr></table>`,
            "",
          );
          break;
        }
        lines.push(`### 📌 ${sec.title || "Custom Section"}`, sec.customMarkdown || "Custom section content...", "");
        break;
      }

      case "trophies": {
        lines.push(`<h3 align="center">🏆 ${sec.title || "GitHub Trophies"}</h3>`, `<div align="center"><img src="https://github-profile-trophy.vercel.app/?username=${githubUser}&theme=onedark&no-bg=true" alt="Trophies" /></div>`, "");
        break;
      }
    }

    if (spacingSpacer.length) lines.push(...spacingSpacer);
  });

  // Template footers
  if (templateId === "anandhan-monochrome" || templateId === "dore-void-rice" || templateId === "pixel-skull-hacker") {
    lines.push(...renderVisualBlock(footerEl, interactiveIds), "");
  }
  if (templateId === "mohabbat-tokyo-ghoul") {
    lines.push(`<p align="center">Made with 💙 by <a href="https://github.com/${githubUser}">${name}</a></p>`, "");
  }
  if (templateId === "gruvbox-eva-telemetry") {
    lines.push(
      `<p align="center"><code>[ NORMAL ] | ${githubUser}/README.md | utf-8 | unix</code></p>`,
      "",
    );
  }

  return lines.join("\n").trim() + "\n";
}

export default compileReadmeToMarkdown;
