import { Router } from "express";
import { AskAnswer, deleteanswer, acceptAnswer } from "../controllers/answers.js";
import auth from "../middleware/auth.js";

const router = Router()

router.post("/postanswer/:id", auth, AskAnswer)
router.delete("/delete/:id", auth, deleteanswer)
router.patch("/accept/:id", auth, acceptAnswer)
export default router;
