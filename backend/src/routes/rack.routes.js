"use strict";
import { Router } from "express";
import { getRack, ocuparEspacio, liberarEspacio } from "../controllers/rack.controller.js";
import { authenticateJwt } from "../middlewares/authentication.middleware.js";

const router = Router();

router.get("/", authenticateJwt, getRack);
router.post("/ocupar-espacio", authenticateJwt, ocuparEspacio);
router.post("/liberar-espacio", authenticateJwt, liberarEspacio);

export default router;