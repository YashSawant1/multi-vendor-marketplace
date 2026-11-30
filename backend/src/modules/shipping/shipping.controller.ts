
import type { Request, Response } from "express";
import {
  createShipment,
  getCustomerShipments,
  getSellerShipments,
  updateShipment,
} from "./shipping.service.js";
import type { ShippingActor } from "./shipping.types.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";

function getActor(req: Request): ShippingActor {
  const user = req.user;

  if (!user) {
    throw new Error("Authenticated user context is missing.");
  }

  return {
    userId: user.userId,
    role: user.role,
    sellerId: user.sellerId,
  };
}

export const createShipmentController = async (
  req: Request,
  res: Response
) => {
  try {
    const actor = getActor(req);
    const shipment = await createShipment(actor, req.body);

    res.status(201).json({
      message: "Shipment created successfully",
      data: shipment,
    });
  } catch (error) {
    res.status(400).json({
      message: error instanceof Error ? error.message : "Unable to create shipment",
    });
  }
};

export const updateShipmentController = async (
  req: Request,
  res: Response
) => {
  try {
    const actor = getActor(req);

    const shipment = await updateShipment(
      actor,
      String(req.params.shipmentId),
      req.body
    );

    res.status(200).json({
      message: "Shipment updated successfully",
      data: shipment,
    });
  } catch (error) {
    res.status(400).json({
      message: error instanceof Error ? error.message : "Unable to update shipment",
    });
  }
};

export const customerShipmentsController = async (
  req: Request,
  res: Response
) => {
  try {
    const actor = getActor(req);

    const shipments = await getCustomerShipments(
      String(actor.userId),
      req.query.orderId ? Number(req.query.orderId) : undefined
    );

    res.status(200).json({
      data: shipments,
    });
  } catch (error) {
    res.status(400).json({
      message: error instanceof Error ? error.message : "Unable to get shipments",
    });
  }
};

export const sellerShipmentsController = async (
  req: Request,
  res: Response
) => {
  try {
    const actor = getActor(req);
    const shipments = await getSellerShipments(actor);

    res.status(200).json({
      data: shipments,
    });
  } catch (error) {
    res.status(400).json({
      message: error instanceof Error ? error.message : "Unable to get shipments",
    });
  }
};
