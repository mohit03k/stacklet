import mongoose from "mongoose";
import question from "../models/question.js";
import user from "../models/auth.js";
import reputation from "../models/reputation.js";
import type { Request, Response } from "express";

async function changePoints(userId: string, questionId: string, answerId: string, points: number, reason: string, session: mongoose.ClientSession) {
  const result = await user.updateOne({ _id: userId }, { $inc: { reputation: points } }, { session });
  if (!result.matchedCount) throw new Error("Answer author not found");
  await reputation.create([{ userId, questionId, answerId, points, reason }], { session });
}

// The answer change, points and history are committed together.
export const AskAnswer = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { answerbody } = req.body ?? {};
  if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id) || typeof answerbody !== "string" || !answerbody.trim()) {
    return res.status(400).json({ message: "Enter a valid question and answer" });
  }
  try {
    const result = await mongoose.connection.transaction(async session => {
      const author = await user.findById(req.userid).select("name").session(session);
      if (!author) return { status: 401, message: "Please log in again" };
      const answerId = new mongoose.Types.ObjectId();
      const updated = await question.findByIdAndUpdate(id, {
        $push: { answer: { _id: answerId, answerbody: answerbody.trim(), useranswer: author.name, userId: req.userid } },
        $inc: { numberOfAnswer: 1 },
      }, { new: true, session });
      if (!updated) return { status: 404, message: "Question not found" };
      await changePoints(req.userid, id, String(answerId), 5, "Posted an answer", session);
      return { status: 200, data: updated };
    });
    res.status(result.status).json(result.data ? { data: result.data } : { message: result.message });
  } catch {
    res.status(500).json({ message: "Could not post answer" });
  }
};

export const deleteanswer = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { answerid } = req.body ?? {};
  if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id) || typeof answerid !== "string" || !mongoose.Types.ObjectId.isValid(answerid)) {
    return res.status(400).json({ message: "Invalid question or answer ID" });
  }
  try {
    const result = await mongoose.connection.transaction(async session => {
      const post = await question.findById(id).session(session);
      const answer = post?.answer.id(answerid);
      if (!post || !answer || answer.userId !== req.userid) return { status: 403, message: "You can only delete your own answer" };
      if (answer.acceptanceRewarded) {
        await changePoints(req.userid, id, answerid, -10, "Accepted answer bonus removed", session);
      }
      await changePoints(req.userid, id, answerid, -5, "Deleted own answer", session);
      answer.deleteOne();
      post.numberOfAnswer = post.answer.length;
      await post.save({ session });
      return { status: 200, data: post };
    });
    res.status(result.status).json(result.data ? { data: result.data } : { message: result.message });
  } catch {
    res.status(500).json({ message: "Could not delete answer" });
  }
};

export const acceptAnswer = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { answerid, accepted } = req.body ?? {};
  if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id) || typeof answerid !== "string" || !mongoose.Types.ObjectId.isValid(answerid) || typeof accepted !== "boolean") {
    return res.status(400).json({ message: "Invalid question, answer or acceptance status" });
  }
  try {
    const result = await mongoose.connection.transaction(async session => {
      const post = await question.findById(id).session(session);
      const target = post?.answer.id(answerid);
      if (!post || post.userID !== req.userid || !target) return { status: 403, message: "Only the question author can accept an answer" };
      for (const answer of post.answer) {
        const shouldAccept = String(answer._id) === answerid ? accepted : accepted ? false : Boolean(answer.accepted);
        if (shouldAccept === Boolean(answer.accepted)) continue;
        if (answer.userId && shouldAccept) {
          await changePoints(answer.userId, id, String(answer._id), 10, "Answer accepted", session);
          answer.acceptanceRewarded = true;
        } else if (answer.userId && answer.acceptanceRewarded) {
          await changePoints(answer.userId, id, String(answer._id), -10, "Accepted answer bonus removed", session);
          answer.acceptanceRewarded = false;
        }
        answer.accepted = shouldAccept;
      }
      await post.save({ session });
      return { status: 200, data: post };
    });
    res.status(result.status).json(result.data ? { data: result.data } : { message: result.message });
  } catch {
    res.status(500).json({ message: "Could not update accepted answer" });
  }
};

export const voteAnswer = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { answerid, value } = req.body ?? {};
  if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id) || typeof answerid !== "string" || !mongoose.Types.ObjectId.isValid(answerid) || !["upvote", "downvote"].includes(value)) {
    return res.status(400).json({ message: "Invalid answer or vote" });
  }
  try {
    const result = await mongoose.connection.transaction(async session => {
      const post = await question.findById(id).session(session);
      const answer = post?.answer.id(answerid);
      if (!post || !answer || !answer.userId) return { status: 404, message: "Answer not found" };
      if (answer.userId === req.userid) return { status: 403, message: "You cannot vote on your own answer" };
      const hadUpvote = answer.upvote.includes(req.userid);
      const hadDownvote = answer.downvote.includes(req.userid);
      // Clear the previous vote, then add the new one unless it was toggled off.
      answer.upvote = answer.upvote.filter(id => id !== req.userid);
      answer.downvote = answer.downvote.filter(id => id !== req.userid);
      if (value === "upvote" && !hadUpvote) answer.upvote.push(req.userid);
      if (value === "downvote" && !hadDownvote) answer.downvote.push(req.userid);
      const hasDownvote = answer.downvote.includes(req.userid);
      if (hadDownvote !== hasDownvote) {
        await changePoints(answer.userId, id, answerid, hasDownvote ? -2 : 2,
          hasDownvote ? "Answer downvoted" : "Answer downvote removed", session);
      }
      if (answer.upvote.length >= 5 && !answer.upvoteBonusAwarded) {
        await changePoints(answer.userId, id, answerid, 5, "Answer reached 5 upvotes", session);
        answer.upvoteBonusAwarded = true;
      }
      await post.save({ session });
      return { status: 200, data: post };
    });
    res.status(result.status).json(result.data ? { data: result.data } : { message: result.message });
  } catch {
    res.status(500).json({ message: "Could not save answer vote" });
  }
};
