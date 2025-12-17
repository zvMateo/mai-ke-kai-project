import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";
import { sendBookingConfirmation, sendStaffBookingAlert } from "@/lib/email";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// NOTE: Loyalty points are now awarded ONLY at check-out (in check-in.ts completeCheckOut)
// This ensures points are given for completed stays, not just payments

export async function POST(request: Request) {
  const body = await request.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event;

  try {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (webhookSecret) {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } else {
      // Development mode: parse directly without verification
      console.warn(
        "[Stripe Webhook] No STRIPE_WEBHOOK_SECRET found, skipping verification"
      );
      event = JSON.parse(body);
    }
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const bookingId = session.metadata?.booking_id;
        const userId = session.metadata?.user_id;

        if (bookingId) {
          const { data: booking } = await supabaseAdmin
            .from("bookings")
            .update({
              status: "confirmed",
              payment_status: "paid",
              paid_amount: session.amount_total / 100,
              stripe_payment_intent_id: session.payment_intent,
              updated_at: new Date().toISOString(),
            })
            .eq("id", bookingId)
            .select(
              `
              *,
              users (email, full_name),
              booking_rooms (rooms (name))
            `
            )
            .single();

          if (booking) {
            // NOTE: Loyalty points are awarded at check-out, not at payment

            // Send confirmation email to guest
            try {
              await sendBookingConfirmation({
                to: booking.users.email,
                bookingId: booking.id,
                guestName: booking.users.full_name || "Guest",
                checkIn: booking.check_in,
                checkOut: booking.check_out,
                roomNames: booking.booking_rooms.map(
                  (br: any) => br.rooms.name
                ),
                total: booking.total_amount,
                paymentStatus: booking.payment_status,
              });
            } catch (emailError) {
              console.error(
                "[Stripe Webhook] Failed to send confirmation email:",
                emailError
              );
            }

            // Send alert to staff
            try {
              await sendStaffBookingAlert({
                bookingId: booking.id,
                guestName: booking.users.full_name || "Guest",
                guestEmail: booking.users.email,
                checkIn: booking.check_in,
                checkOut: booking.check_out,
                roomNames: booking.booking_rooms.map(
                  (br: any) => br.rooms.name
                ),
                total: booking.total_amount,
                source: booking.source || "Direct Booking",
              });
            } catch (emailError) {
              console.error(
                "[Stripe Webhook] Failed to send staff alert:",
                emailError
              );
            }
          }

          console.log(`Booking ${bookingId} confirmed via Stripe`);
        }
        break;
      }

      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object;
        const bookingId = paymentIntent.metadata?.booking_id;

        if (bookingId) {
          const { data: booking } = await supabaseAdmin
            .from("bookings")
            .select("total_amount, paid_amount, status")
            .eq("id", bookingId)
            .single();

          if (booking) {
            const paidAmount = paymentIntent.amount / 100;
            const newPaidAmount = booking.paid_amount + paidAmount;
            const paymentStatus =
              newPaidAmount >= booking.total_amount ? "paid" : "partial";

            await supabaseAdmin
              .from("bookings")
              .update({
                paid_amount: newPaidAmount,
                payment_status: paymentStatus,
                status: paymentStatus === "paid" ? "confirmed" : booking.status,
                updated_at: new Date().toISOString(),
              })
              .eq("id", bookingId);
          }
        }
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object;
        console.log(`Payment failed: ${paymentIntent.id}`);
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object;
        console.log(`Refund processed: ${charge.id}`);
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Error processing Stripe webhook:", err);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}
