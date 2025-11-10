"use strict";
import { getRackService, ocuparEspacioService, liberarEspacioService } from "../services/rack.service.js";
import { handleErrorClient, handleErrorServer, handleSuccess } from "../handlers/responseHandlers.js";

export async function getRack(req, res) {
  try {
    const [rack, errorRack] = await getRackService();

    if (errorRack) return handleErrorClient(res, 404, errorRack);

    handleSuccess(res, 200, "Bicicletero encontrado", rack);
  } catch (error) {
    handleErrorServer(res, 500, error.message);
  }
}

export async function ocuparEspacio(req, res) {
  try {
    const { numeroEspacio, bicicletaId, usuarioId } = req.body;

    if (!numeroEspacio || !bicicletaId || !usuarioId) {
      return handleErrorClient(res, 400, "Faltan datos requeridos: numeroEspacio, bicicletaId, usuarioId");
    }

    const [rack, errorRack] = await ocuparEspacioService(numeroEspacio, bicicletaId, usuarioId);

    if (errorRack) return handleErrorClient(res, 400, errorRack);

    handleSuccess(res, 200, "Espacio ocupado correctamente", rack);
  } catch (error) {
    handleErrorServer(res, 500, error.message);
  }
}

export async function liberarEspacio(req, res) {
  try {
    const { numeroEspacio } = req.body;

    if (!numeroEspacio && numeroEspacio !== 0) {
      console.log("Falta el numero de espacio");
      return handleErrorClient(res, 400, "Falta el numero de espacio");
    }

    const [rack, errorRack] = await liberarEspacioService(numeroEspacio);

    if (errorRack) {
      console.log("Error desde liberarEspacioService:", errorRack);
      return handleErrorClient(res, 400, errorRack);
    }

    //console.log("Espacio liberado exitosamente");
    handleSuccess(res, 200, "Espacio liberado correctamente", rack);
  } catch (error) {
    console.error("Error en controller liberarEspacio:", error);
    handleErrorServer(res, 500, error.message);
  }
}