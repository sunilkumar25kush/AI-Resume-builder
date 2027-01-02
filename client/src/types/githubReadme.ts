export type GithubReadmeTemplateId =
  | "shady-creation-backend"
  | "anandhan-monochrome"
  | "kkyago-manga-noir"
  | "mohabbat-tokyo-ghoul"
  | "edson-persona-crimson"
  | "claude-data-wave"
  | "crimson-code-matrix"
  | "dore-void-rice"
  | "gruvbox-eva-telemetry"
  | "pixel-skull-hacker"
  | "custom";

export interface ReadmeVisualElementCapabilities {
  resize?: boolean;
  align?: boolean;
  position?: boolean;
  remove?: boolean;
  opacity?: boolean;
  background?: boolean;
  spacing?: boolean;
}

export interface ReadmeVisualElement {
  id: string;
  label: string;
  kind: "banner" | "illustration" | "divider" | "footer" | "badge_art";
  url: string;
  defaultUrl: string;
  alt: string;
  width?: string;
  height?: string;
  align?: "left" | "center" | "right";
  visible: boolean;
  spacing?: "compact" | "normal" | "relaxed";
  opacity?: number;
  background?: string;
  position?: "top" | "left" | "center" | "right" | "bottom";
  capabilities?: ReadmeVisualElementCapabilities;
}

export interface ReadmePresetAssetMeta {
  id: string;
  name: string;
  url: string;
  category: "banners" | "illustrations" | "dividers";
  description: string;
}

export interface ReadmeAssetItem {
  _id: string;
  url: string;
  publicId?: string;
  filename: string;
  originalName?: string;
  mimetype: string;
  size: number;
  storage?: "cloudinary" | "local";
  createdAt: string;
}

export interface GithubReadmeProfile {
  name?: string;
  headline?: string;
  bio?: string;
  githubUsername?: string;
  location?: string;
  portfolioUrl?: string;
  currentRole?: string;
  currentWork?: string;
  learning?: string;
  askMeAbout?: string;
  funFact?: string;
  email?: string;
}

export interface GithubReadmeStatsConfig {
  showGithubStats?: boolean;
  showStreakStats?: boolean;
  showTopLangs?: boolean;
  showTrophies?: boolean;
  showActivityGraph?: boolean;
  statsTheme?: string;
}

export interface GithubReadmeSkill {
  name: string;
  category?: string;
  badgeColor?: string;
  icon?: string;
}

export interface GithubReadmeSocial {
  platform: string;
  username?: string;
  url: string;
}

export interface GithubReadmeProject {
  title: string;
  description?: string;
  link?: string;
  stars?: string;
  tech?: string;
}

export type GithubReadmeSectionType =
  | "header"
  | "intro"
  | "about"
  | "skills"
  | "socials"
  | "stats"
  | "trophies"
  | "graph"
  | "top_langs"
  | "projects"
  | "experience"
  | "education"
  | "certifications"
  | "achievements"
  | "competitive"
  | "contact"
  | "custom";

export interface GithubReadmeSection {
  id: string;
  type: GithubReadmeSectionType;
  title: string;
  enabled: boolean;
  customMarkdown?: string;
  data?: Record<string, any>;
}

export interface GithubReadmeExperience {
  role: string;
  company: string;
  period: string;
  description: string;
}

export interface GithubReadmeEducation {
  degree: string;
  institution: string;
  year: string;
}

export interface GithubReadmeCompetitive {
  leetcodeUsername?: string;
  codeforcesUsername?: string;
  hackerrankUsername?: string;
}

export interface GithubReadmeSettings {
  headerStyle?: "wave" | "typing" | "capsule" | "minimal" | "ascii" | "badges" | "slice";
  layout?: "standard" | "compact" | "centered" | "two-column";
  badgesStyle?: "flat" | "flat-square" | "for-the-badge" | "plastic";
  accentColor?: string;
  fontScale?: "compact" | "standard" | "editorial";
  sectionSpacing?: "compact" | "normal" | "relaxed";
  canvasStyle?: "dark" | "light";
}

export interface GithubReadme {
  _id: string;
  id?: string;
  userId: string;
  title: string;
  status: "draft" | "published";
  template: GithubReadmeTemplateId;
  sourceOption: "template" | "ai" | "scratch" | "import";
  content: string;
  profile: GithubReadmeProfile;
  statsConfig: GithubReadmeStatsConfig;
  skills: GithubReadmeSkill[];
  socialLinks: GithubReadmeSocial[];
  projects: GithubReadmeProject[];
  sections?: GithubReadmeSection[];
  visualElements?: ReadmeVisualElement[];
  experience?: GithubReadmeExperience[];
  education?: GithubReadmeEducation[];
  certifications?: string[];
  achievements?: string[];
  competitive?: GithubReadmeCompetitive;
  bannerUrl?: string;
  gifUrl?: string;
  settings: GithubReadmeSettings;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGithubReadmeInput {
  title: string;
  template?: GithubReadmeTemplateId;
  sourceOption?: "template" | "ai" | "scratch" | "import";
  content?: string;
  profile?: Partial<GithubReadmeProfile>;
  statsConfig?: Partial<GithubReadmeStatsConfig>;
  skills?: GithubReadmeSkill[];
  socialLinks?: GithubReadmeSocial[];
  projects?: GithubReadmeProject[];
  sections?: GithubReadmeSection[];
  visualElements?: ReadmeVisualElement[];
  experience?: GithubReadmeExperience[];
  education?: GithubReadmeEducation[];
  certifications?: string[];
  achievements?: string[];
  competitive?: GithubReadmeCompetitive;
  bannerUrl?: string;
  gifUrl?: string;
  settings?: Partial<GithubReadmeSettings>;
}

export interface UpdateGithubReadmeInput {
  title?: string;
  template?: GithubReadmeTemplateId;
  status?: "draft" | "published";
  content?: string;
  profile?: Partial<GithubReadmeProfile>;
  statsConfig?: Partial<GithubReadmeStatsConfig>;
  skills?: GithubReadmeSkill[];
  socialLinks?: GithubReadmeSocial[];
  projects?: GithubReadmeProject[];
  sections?: GithubReadmeSection[];
  visualElements?: ReadmeVisualElement[];
  experience?: GithubReadmeExperience[];
  education?: GithubReadmeEducation[];
  certifications?: string[];
  achievements?: string[];
  competitive?: GithubReadmeCompetitive;
  bannerUrl?: string;
  gifUrl?: string;
  settings?: Partial<GithubReadmeSettings>;
}

export interface GenerateReadmeAiInput {
  prompt?: string;
  resumeId?: string;
  githubUsername?: string;
  template?: GithubReadmeTemplateId;
  tone?: "professional" | "creative" | "minimal" | "hacker";
}

export interface ImportReadmeInput {
  markdown: string;
  title?: string;
}

export interface GithubProfileData {
  username: string;
  name: string;
  bio: string;
  avatarUrl: string;
  location: string;
  company: string;
  blog: string;
  twitter: string;
  email: string;
  followers: number;
  following: number;
  publicRepos: number;
  totalStars: number;
  totalForks: number;
  topLanguages: { language: string; count: number }[];
  projects: {
    title: string;
    description: string;
    link: string;
    stars: string;
    forks: string;
    tech: string;
    topics?: string[];
    homepage?: string;
  }[];
  profileUrl: string;
}

export interface AiAssistReadmeInput {
  action?: string;
  instruction?: string;
  currentDoc?: Partial<GithubReadme>;
}

export interface ReadmeTemplateMeta {
  id: GithubReadmeTemplateId;
  name: string;
  category: "all" | "developer" | "minimal" | "gaming" | "dashboard" | "specialized" | "creative" | "academic" | "cyberpunk";
  description: string;
  badge: string;
  previewUrl?: string;
  thumbnailUrl?: string;
  sourceType?: "reference" | "creative";
  headerStyle: GithubReadmeSettings["headerStyle"];
  statsTheme: string;
  badgesStyle: GithubReadmeSettings["badgesStyle"];
  tags?: string[];
  accentColor?: string;
  features?: string[];
}

export interface GithubRepoCheckResult {
  repoExists: boolean;
  readmeExists: boolean;
  defaultBranch?: string;
  sha?: string | null;
  repoUrl?: string;
}

export interface PublishProfileReadmeInput {
  username: string;
  content: string;
  token?: string;
  commitMessage?: string;
  sha?: string | null;
  branch?: string;
  createRepoIfMissing?: boolean;
}

export interface PublishProfileReadmeResult {
  success: boolean;
  repoUrl: string;
  fileUrl: string;
  commitUrl?: string;
  sha?: string;
}

export interface ValidationIssue {
  id: string;
  type: "error" | "warning" | "info";
  title: string;
  description: string;
  fixSuggestion?: string;
}

export interface ValidationReport {
  isValid: boolean;
  canExport: boolean;
  issues: ValidationIssue[];
  stats: {
    characters: number;
    words: number;
    lines: number;
    sectionsCount: number;
    imageCount: number;
    badgeCount: number;
    linkCount: number;
  };
}
