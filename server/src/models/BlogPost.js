import mongoose from "mongoose";

const blogSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 120 },
    heading: { type: String, required: true, trim: true, maxlength: 180 },
    level: { type: Number, enum: [2, 3], default: 2 },
    paragraphs: {
      type: [String],
      default: [],
    },
  },
  { _id: false },
);

const blogPostSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 140,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    seoTitle: {
      type: String,
      trim: true,
      maxlength: 180,
      default: "",
    },
    metaDescription: {
      type: String,
      trim: true,
      maxlength: 320,
      default: "",
    },
    featuredImage: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    featuredImageAlt: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    author: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      default: "ResumeBuddy Editorial",
    },
    authorRole: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Engineering Career Research Team",
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    readingTime: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "5 min read",
    },
    sections: {
      type: [blogSectionSchema],
      default: [],
    },
    relatedCta: {
      label: { type: String, trim: true, maxlength: 120, default: "Check your resume ATS compatibility" },
      to: { type: String, trim: true, maxlength: 200, default: "/ats-resume-checker" },
    },
    publishedAt: {
      type: Date,
      default: null,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

blogPostSchema.index({ status: 1, publishedAt: -1 });
blogPostSchema.index({ status: 1, category: 1, publishedAt: -1 });

export const BlogPost = mongoose.model("BlogPost", blogPostSchema);
