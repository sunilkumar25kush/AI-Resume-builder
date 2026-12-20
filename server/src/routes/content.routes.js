import { Router } from "express";

import { fetchPublicContent } from "../controllers/content.controller.js";

const router = Router();

router.get("/public", fetchPublicContent);

export default router;
