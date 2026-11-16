import type { Request, Response } from "express";
import { createHmac, randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import z from "zod";
import user from "../models/auth.js";
import verification from "../models/verification.js";
import { otpDeliveryConfigured, sendOtp } from "../utils/sendOtp.js";

const requestSchema = z.object({
  channel: z.enum(["email", "phone"]),
  contact: z.string().trim().min(1).max(254),
});
const resetSchema = requestSchema.extend({
  code: z.string().regex(/^\d{6}$/),
  password: z.string().min(12).max(72),
});

function hashCode(userId: string, channel: string, target: string, code: string) {
  return createHmac("sha256", process.env.JWT_SECRET!)
    .update(JSON.stringify([userId, channel, "reset-password", target, code])).digest("hex");
}

export const forgotPassword = async (req: Request, res: Response) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Enter your registered email or phone" });
  const { channel, contact } = parsed.data;
  const message = "If that account exists, a reset code has been sent. Check your email or phone.";
  try {
    if (!otpDeliveryConfigured(channel)) return res.status(503).json({ message: `${channel} delivery is not configured` });
    const account = await user.findOne({ [channel]: contact });
    if (!account || account.isSuspended) return res.status(200).json({ message });
    const now = new Date();
    const day = now.toISOString().slice(0, 10);
    // Keep one reset record per account, across both delivery channels.
    await verification.init();
    const filter = { userId: String(account._id), purpose: "reset-password" };
    const previous = await verification.findOne(filter);
    if (previous?.day === day) {
      return res.status(429).json({ message: "You can use this option only one time per day." });
    }
    const code = randomInt(100000, 1000000).toString();
    const codeHash = hashCode(String(account._id), channel, contact, code);
    const fields = { channel, target: contact, codeHash, day, sendCount: 1, attempts: 0, usedAt: null, lastSentAt: now, expiresAt: new Date(now.getTime() + 300000) };
    const saved = previous
      ? await verification.findOneAndUpdate({ _id: previous._id, day: previous.day }, { $set: fields }, { new: true })
      : await verification.create({ ...filter, ...fields });
    if (!saved) return res.status(429).json({ message: "You can use this option only one time per day." });
    try {
      await sendOtp(channel, contact, code, "password-reset");
    } catch {
      await verification.updateOne({ _id: saved._id, codeHash }, { $set: { usedAt: new Date() } });
      return res.status(502).json({ message: "Could not send the reset code. Please contact support." });
    }
    res.status(200).json({ message });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) return res.status(429).json({ message: "You can use this option only one time per day." });
    res.status(500).json({ message: "Could not request password reset" });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  const parsed = resetSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Enter your contact, six-digit code and a password of 12–72 characters" });
  const { channel, contact, code, password } = parsed.data;
  try {
    const account = await user.findOne({ [channel]: contact });
    const invalid = { message: "Invalid or expired code. A code allows up to 5 attempts." };
    if (!account || account.isSuspended) return res.status(400).json(invalid);
    const filter = { userId: String(account._id), channel, target: contact, purpose: "reset-password", usedAt: null, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } };
    const codeHash = hashCode(String(account._id), channel, contact, code);
    const record = await verification.findOneAndUpdate({ ...filter, codeHash }, { $set: { usedAt: new Date() } }, { new: true });
    if (!record) {
      await verification.updateOne(filter, { $inc: { attempts: 1 } });
      return res.status(400).json(invalid);
    }
    const hashed = await bcrypt.hash(password, 12);
    await user.updateOne({ _id: account._id }, { $set: { password: hashed }, $inc: { tokenVersion: 1 } });
    res.status(200).json({ message: "Password reset successfully. Please log in again." });
  } catch {
    res.status(500).json({ message: "Could not reset password. Please contact support." });
  }
};
