import type { Request, Response } from "express";
import mongoose from "mongoose";
import user from "../models/auth.js";
import question from "../models/question.js";

export const getBookmarks = async (req: Request, res: Response) => {
  try {
    const account = await user.findById(req.userid).select("bookmarks");
    if (!account) return res.status(404).json({ message: "User not found" });
    const questions = await question.find({ _id: { $in: account.bookmarks } }).sort({ askedon: -1 });
    res.status(200).json({ data: questions });
  } catch {
    res.status(500).json({ message: "Could not load bookmarks" });
  }
};

export const saveBookmark = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { saved } = req.body ?? {};
  if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id) || typeof saved !== "boolean") {
    return res.status(400).json({ message: "Invalid bookmark" });
  }
  try {
    if (saved && !await question.exists({ _id: id })) return res.status(404).json({ message: "Question not found" });
    const update = saved ? { $addToSet: { bookmarks: id } } : { $pull: { bookmarks: id } };
    const account = await user.findByIdAndUpdate(req.userid, update, { new: true }).select("_id");
    if (!account) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ saved });
  } catch {
    res.status(500).json({ message: "Could not update bookmark" });
  }
};
