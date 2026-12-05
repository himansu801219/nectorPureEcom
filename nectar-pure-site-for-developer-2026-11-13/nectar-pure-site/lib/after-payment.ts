import "server-only";
import { env, features } from "./env";
import { sendOrderEmails } from "./email";
import { attachShipment, isTestOrder, type OrderRecord } from "./orders";
import { createShipment, testShipment } from "./shipping";
import { deductStock } from "./inventory";

/**
 * Runs once for each order, on the call that moved it to "paid": books the delivery
 * and sends the emails. A delivery problem must never block the customer's confirmation,
 * so it is logged and flagged in the shop owner's email for manual shipping.
 */
export async function afterPayment(order: OrderRecord): Promise<void> {
  // Deduct inventory physical stock for this paid order
  await deductStock(order.pouches, order.id, order.channel || "website").catch((err) => {
    console.error(`[inventory] stock deduction failed for ${order.id}:`, (err as Error).message);
  });

  let current = order;
  let deliveryFailed = false;
  // A test order must never book a real parcel, even when the delivery partner is connected.
  const useStandIn = isTestOrder(order) || (!env.isProd && !features.delivery);
  if (useStandIn || features.delivery) {
    try {
      const shipment = useStandIn ? testShipment(order) : await createShipment(order);
      if (shipment) {
        await attachShipment(order.id, shipment);
        current = { ...order, ...shipment };
      }
    } catch (err) {
      deliveryFailed = true;
      console.error(`[delivery] booking failed for ${order.id}:`, (err as Error).message);
    }
  }
  await sendOrderEmails(current, deliveryFailed);
}
