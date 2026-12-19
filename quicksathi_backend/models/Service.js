import mongoose from "mongoose";

const packageSchema = new mongoose.Schema({
  title: { type: String, required: true },
  price: { type: Number, required: true },
  features: [{ type: String }],
  image: { type: String, default: "" },
  // Rentals only: the price covers this many km; each km beyond costs extraKmRate (services/pricing.js).
  includedKm: { type: Number, min: 0, default: 0 },
  extraKmRate: { type: Number, min: 0, default: 0 },
});

const faqSchema = new mongoose.Schema({
  question: { type: String, required: true },
  answer: { type: String, required: true },
});

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

const providerRefSchema = new mongoose.Schema({
  provider: { type: mongoose.Schema.Types.ObjectId, ref: "Provider" },
  name: { type: String, required: true },
  rating: { type: Number, default: 0 },
  experience: { type: String, default: "" },
  location: { type: String, default: "" },
  startingPrice: { type: Number, default: 0 },
  image: { type: String, default: "" },
});

const serviceSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: [true, "Service name is required"],
      trim: true,
    },
    shortDescription: {
      type: String,
      default: "",
    },
    fullDescription: {
      type: String,
      default: "",
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    categoryName: {
      type: String,
      required: true,
    },
    thumbnail: {
      type: String,
      default: "",
    },
    bannerImage: {
      type: String,
      default: "",
    },
    gallery: [{ type: String }],
    startingPrice: {
      type: Number,
      required: true,
    },
    priceUnit: {
      type: String,
      default: "per service",
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    experience: {
      type: String,
      default: "",
    },
    available: {
      type: Boolean,
      default: true,
    },
    serviceMode: {
      type: String,
      enum: ["ON_SITE", "AT_HOME", "RENTAL", "REMOTE"],
      default: "ON_SITE",
    },
    tags: [{ type: String }],
    featured: {
      type: Boolean,
      default: false,
    },
    // Per-kilometre rate for a RENTAL service WITHOUT packages (trip price = distance × perKmRate).
    // Packaged rentals use each package's includedKm / extraKmRate instead.
    perKmRate: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Allotted time for the provider's live service timer (minutes). Bookings copy it at creation.
    durationMinutes: {
      type: Number,
      min: 15,
      max: 1440,
    },
    // Cities where this service is available.
    // Empty array = "Available Everywhere" (shows in all city filters).
    cities: [{ type: String, trim: true }],
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved", // admin-created services are auto-approved
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
      default: "",
    },
    packages: [packageSchema],
    faqs: [faqSchema],
    reviews: [reviewSchema],
    providers: [providerRefSchema],
  },
  {
    timestamps: true,
  }
);

// Text index for search
serviceSchema.index({ name: "text", shortDescription: "text", tags: "text" });

const Service = mongoose.model("Service", serviceSchema);
export default Service;
