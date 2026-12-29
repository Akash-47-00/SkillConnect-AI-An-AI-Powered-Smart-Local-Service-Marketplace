import { Router } from "express";
import { getMyProfile, updateMyProfile, listProviders, getProvider } from "../controllers/providerController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

// Provider's own profile (must be declared before "/:id")
router.get("/profile", authenticate, authorize("Provider"), getMyProfile);
router.put("/profile", authenticate, authorize("Provider"), updateMyProfile);

// Search and view providers (any logged-in user)
router.get("/", authenticate, listProviders);
router.get("/:id", authenticate, getProvider);

export default router;
