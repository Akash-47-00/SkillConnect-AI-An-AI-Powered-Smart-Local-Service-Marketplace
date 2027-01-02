import { Router } from "express";
import { createBooking, myBookings, incomingRequests, updateBookingStatus } from "../controllers/bookingController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/", authenticate, authorize("Customer"), createBooking);
router.get("/my", authenticate, authorize("Customer"), myBookings);
router.get("/requests", authenticate, authorize("Provider"), incomingRequests);
router.patch("/:id/status", authenticate, authorize("Customer", "Provider"), updateBookingStatus);

export default router;
