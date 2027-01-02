import mongoose from "mongoose";

const readmeAssetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    url: { type: String, required: true, trim: true, maxlength: 1000 },
    publicId: { type: String, default: "", trim: true, maxlength: 500 },
    filename: { type: String, required: true, trim: true, maxlength: 255 },
    originalName: { type: String, default: "", trim: true, maxlength: 255 },
    mimetype: { type: String, required: true, trim: true, maxlength: 100 },
    size: { type: Number, required: true, min: 0 },
    sha256: { type: String, required: true, trim: true, maxlength: 64 },
    storage: { type: String, enum: ["cloudinary", "local"], default: "local" },
  },
  { timestamps: true },
);

readmeAssetSchema.index({ userId: 1, sha256: 1 });
readmeAssetSchema.index({ userId: 1, createdAt: -1 });

export const ReadmeAsset = mongoose.model("ReadmeAsset", readmeAssetSchema);
export default ReadmeAsset;
