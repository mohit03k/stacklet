import mongoose from "mongoose";
import user from "../models/auth.js";
import reputation from "../models/reputation.js";

export async function awardProfileBonus(userId: string) {
  await mongoose.connection.transaction(async session => {
    // Claim the bonus only once, and only while all required fields are complete.
    const account = await user.findOneAndUpdate({
      _id: userId,
      profileBonusAwarded: { $ne: true },
      name: /\S/, about: /\S/, tags: { $elemMatch: { $regex: /\S/ } },
      email: /\S/, phone: /^\+[1-9]\d{7,14}$/,
      emailVerified: true, phoneVerified: true,
    }, {
      $set: { profileBonusAwarded: true }, $inc: { reputation: 10 },
    }, { new: true, session });
    if (!account) return;
    await reputation.create([{ userId, points: 10, reason: "Completed profile" }], { session });
  });
}
