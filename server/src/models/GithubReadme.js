import mongoose from "mongoose";

const profileSchema = new mongoose.Schema(
  {
    name: { type: String, default: "", trim: true, maxlength: 200 },
    headline: { type: String, default: "", trim: true, maxlength: 300 },
    bio: { type: String, default: "", trim: true, maxlength: 5000 },
    githubUsername: { type: String, default: "", trim: true, maxlength: 100 },
    location: { type: String, default: "", trim: true, maxlength: 200 },
    portfolioUrl: { type: String, default: "", trim: true, maxlength: 500 },
    currentRole: { type: String, default: "", trim: true, maxlength: 200 },
    currentWork: { type: String, default: "", trim: true, maxlength: 500 },
    learning: { type: String, default: "", trim: true, maxlength: 500 },
    askMeAbout: { type: String, default: "", trim: true, maxlength: 500 },
    funFact: { type: String, default: "", trim: true, maxlength: 500 },
    email: { type: String, default: "", trim: true, maxlength: 254 },
  },
  { _id: false },
);

const statsConfigSchema = new mongoose.Schema(
  {
    showGithubStats: { type: Boolean, default: true },
    showStreakStats: { type: Boolean, default: true },
    showTopLangs: { type: Boolean, default: true },
    showTrophies: { type: Boolean, default: false },
    showActivityGraph: { type: Boolean, default: false },
    statsTheme: { type: String, default: "tokyonight", maxlength: 50 },
  },
  { _id: false },
);

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, default: "Languages & Tools", trim: true, maxlength: 100 },
    badgeColor: { type: String, default: "", trim: true, maxlength: 50 },
    icon: { type: String, default: "", trim: true, maxlength: 50 },
  },
  { _id: false },
);

const socialLinkSchema = new mongoose.Schema(
  {
    platform: { type: String, default: "", trim: true, maxlength: 50 },
    username: { type: String, default: "", trim: true, maxlength: 100 },
    url: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, default: "", trim: true, maxlength: 200 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    link: { type: String, default: "", trim: true, maxlength: 1000 },
    stars: { type: String, default: "", trim: true, maxlength: 50 },
    tech: { type: String, default: "", trim: true, maxlength: 200 },
  },
  { _id: false },
);

const sectionItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: String, required: true },
    title: { type: String, default: "" },
    enabled: { type: Boolean, default: true },
    customMarkdown: { type: String, default: "" },
    data: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  },
  { _id: false },
);

const experienceSchema = new mongoose.Schema(
  {
    role: { type: String, default: "", trim: true },
    company: { type: String, default: "", trim: true },
    period: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const educationSchema = new mongoose.Schema(
  {
    degree: { type: String, default: "", trim: true },
    institution: { type: String, default: "", trim: true },
    year: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const visualElementSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 80 },
    label: { type: String, default: "", trim: true, maxlength: 120 },
    kind: {
      type: String,
      enum: ["banner", "illustration", "divider", "footer", "badge_art"],
      default: "illustration",
    },
    url: { type: String, default: "", trim: true, maxlength: 1200 },
    defaultUrl: { type: String, default: "", trim: true, maxlength: 1200 },
    alt: { type: String, default: "", trim: true, maxlength: 300 },
    width: { type: String, default: "", trim: true, maxlength: 40 },
    height: { type: String, default: "", trim: true, maxlength: 40 },
    align: { type: String, enum: ["left", "center", "right"], default: "center" },
    visible: { type: Boolean, default: true },
    spacing: { type: String, enum: ["compact", "normal", "relaxed"], default: "normal" },
    opacity: { type: Number, min: 10, max: 100, default: 100 },
    background: { type: String, default: "", trim: true, maxlength: 40 },
    position: { type: String, enum: ["top", "left", "center", "right", "bottom"], default: "center" },
    capabilities: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  },
  { _id: false },
);

const settingsSchema = new mongoose.Schema(
  {
    headerStyle: {
      type: String,
      enum: ["wave", "typing", "capsule", "minimal", "ascii", "badges", "slice"],
      default: "minimal",
    },
    layout: {
      type: String,
      enum: ["standard", "compact", "centered", "two-column"],
      default: "centered",
    },
    badgesStyle: {
      type: String,
      enum: ["flat", "flat-square", "for-the-badge", "plastic"],
      default: "for-the-badge",
    },
    accentColor: { type: String, default: "", trim: true, maxlength: 30 },
    fontScale: { type: String, enum: ["compact", "standard", "editorial"], default: "standard" },
    sectionSpacing: { type: String, enum: ["compact", "normal", "relaxed"], default: "normal" },
    canvasStyle: { type: String, enum: ["dark", "light"], default: "dark" },
  },
  { _id: false },
);

const githubReadmeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      default: "My GitHub Profile README",
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },
    template: {
      type: String,
      enum: [
        // 2 Kept Reference Templates from Yesterday
        "shady-creation-backend",
        "anandhan-monochrome",
        // Category A: Exact Reference Replicas
        "kkyago-manga-noir",
        "mohabbat-tokyo-ghoul",
        "edson-persona-crimson",
        // Category B: Creative Templates
        "claude-data-wave",
        "crimson-code-matrix",
        "dore-void-rice",
        "gruvbox-eva-telemetry",
        "pixel-skull-hacker",
        // Legacy IDs preserved only so older saved DB documents never fail reads
        "hugo-starry-cyber",
        "sahil-dev-stack",
        "anime-tokyo-ghoul",
        "midnight-shady",
        "joshua-lofi-city",
        "minimal",
        "developer",
        "cyberpunk",
        "creative",
        "academic",
        "modern",
        "developer-tech-stack",
        "modern-dashboard",
        "anime-gaming",
        "minimal-aesthetic",
        "professional",
        "fullstack",
        "frontend",
        "backend",
        "ai-ml",
        "open-source",
        "student",
        "cybersecurity",
        "custom",
      ],
      default: "shady-creation-backend",
    },
    sourceOption: {
      type: String,
      enum: ["template", "ai", "scratch", "import"],
      default: "template",
    },
    content: {
      type: String,
      default: "",
      maxlength: 500000,
    },
    profile: {
      type: profileSchema,
      default: () => ({}),
    },
    statsConfig: {
      type: statsConfigSchema,
      default: () => ({}),
    },
    skills: {
      type: [skillSchema],
      default: [],
    },
    socialLinks: {
      type: [socialLinkSchema],
      default: [],
    },
    projects: {
      type: [projectSchema],
      default: [],
    },
    sections: {
      type: [sectionItemSchema],
      default: [],
    },
    visualElements: {
      type: [visualElementSchema],
      default: [],
    },
    experience: {
      type: [experienceSchema],
      default: [],
    },
    education: {
      type: [educationSchema],
      default: [],
    },
    certifications: {
      type: [String],
      default: [],
    },
    achievements: {
      type: [String],
      default: [],
    },
    competitive: {
      leetcodeUsername: { type: String, default: "" },
      codeforcesUsername: { type: String, default: "" },
      hackerrankUsername: { type: String, default: "" },
    },
    bannerUrl: { type: String, default: "" },
    gifUrl: { type: String, default: "" },
    settings: {
      type: settingsSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  },
);

githubReadmeSchema.index({ userId: 1, createdAt: -1 });

export const GithubReadme = mongoose.model("GithubReadme", githubReadmeSchema);
export default GithubReadme;
