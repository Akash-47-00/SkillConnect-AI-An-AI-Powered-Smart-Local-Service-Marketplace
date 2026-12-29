import { Router } from "express";
import { createCategory } from "../controllers/categoryController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

// Every admin route requires an Admin token
router.use(authenticate, authorize("Admin"));

router.post("/categories", createCategory);

export default router;
