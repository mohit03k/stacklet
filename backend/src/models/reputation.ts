import mongoose from "mongoose";

const reputationSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  questionId: { type: String, required: true },
  answerId: { type: String, required: true },
  points: { type: Number, required: true },
  reason: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model("reputation", reputationSchema);
