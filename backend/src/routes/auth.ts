import { Router } from "express";
import { getAllUsers, getUser, getMe, Login, Signup, updateprofile, verificationRequest, verificationVerify } from "../controllers/auth.js";
import auth from "../middleware/auth.js";

import { forgotPassword, resetPassword } from "../controllers/password.js";

const router = Router()


router.post("/signup", Signup)
router.post("/login", Login)
router.post("/forgot-password", forgotPassword)
router.post("/reset-password", resetPassword)
router.get("/me", auth, getMe)
router.get("/getallusers", getAllUsers)
router.get("/getuser/:id", getUser)
router.patch("/update/:id", auth, updateprofile)
router.patch("/verification/request", auth, verificationRequest)
router.patch("/verification/verify", auth, verificationVerify)

export default router;
