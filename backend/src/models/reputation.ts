import mongoose from "mongoose";

const reputationSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  questionId: { type: String },
  answerId: { type: String },
  points: { type: Number, required: true },
  reason: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model("reputation", reputationSchema);
