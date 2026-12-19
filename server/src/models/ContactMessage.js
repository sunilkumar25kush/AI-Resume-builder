import mongoose from "mongoose";

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    topic: {
      type: String,
      required: true,
      enum: [
        "General Question",
        "ATS & Resume Support",
        "Portfolio & Export",
        "Bug Report",
        "Data & Account Request",
      ],
      default: "General Question",
    },
    subject: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    ipHash: { type: String, default: "" },
    status: {
      type: String,
      enum: ["new", "in_progress", "reviewed", "resolved", "archived"],
      default: "new",
    },
    adminNotes: { type: String, default: "", trim: true, maxlength: 2000 },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const ContactMessage = mongoose.model("ContactMessage", contactMessageSchema);
