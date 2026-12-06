import { Router } from "express";
import { createService, listServices } from "../controllers/serviceController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, listServices);
router.post("/", authenticate, authorize("Provider"), createService);

export default router;
