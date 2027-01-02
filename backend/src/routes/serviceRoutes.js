import { Router } from "express";
import { createService, deleteService, listMyServices, listServices, updateService } from "../controllers/serviceController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, listServices);
router.get("/my", authenticate, authorize("Provider"), listMyServices);
router.post("/", authenticate, authorize("Provider"), createService);
router.put("/:id", authenticate, authorize("Provider"), updateService);
router.delete("/:id", authenticate, authorize("Provider"), deleteService);

export default router;
