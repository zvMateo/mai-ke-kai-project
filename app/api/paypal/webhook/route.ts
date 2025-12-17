import { headers } from "next/headers"
import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { sendBookingConfirmation, sendStaffBookingAlert } from "@/lib/email"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

async function addLoyaltyPointsForBooking(userId: string, bookingId: string, totalAmount: number) {
  const pointsToAdd = Math.floor(totalAmount / 10)

  if (pointsToAdd <= 0) return

  try {
    const { data: user } = await supabaseAdmin.from("users").select("loyalty_points, role").eq("id", userId).single()

    if (!user) return

    if (user.role === "guest") {
      await supabaseAdmin
        .from("users")
        .update({ loyalty_points: (user.loyalty_points || 0) + pointsToAdd })
        .eq("id", userId)

      await supabaseAdmin.from("loyalty_transactions").insert({
        user_id: userId,
        points: pointsToAdd,
        description: `Earned from booking #${bookingId.slice(0, 8)}`,
        booking_id: bookingId,
      })

      console.log(`[Loyalty] Added ${pointsToAdd} points to user ${userId} for booking ${bookingId}`)
    }
  } catch (error) {
    console.error("[Loyalty] Error adding points:", error)
  }
}

export async function POST(request: Request) {
  const body = await request.json()
  const headersList = await headers()

  try {
    const eventType = body.event_type

    switch (eventType) {
      case "CHECKOUT.ORDER.APPROVED": {
        const orderId = body.resource.id
        console.log(`PayPal order approved: ${orderId}`)
        break
      }

      case "PAYMENT.CAPTURE.COMPLETED": {
        const captureId = body.resource.id
        const orderId = body.resource.supplementary_data?.related_ids?.order_id

        if (orderId) {
          const { data: booking } = await supabaseAdmin
            .from("bookings")
            .select(`
              *,
              users (email, full_name),
              booking_rooms (rooms (name))
            `)
            .eq("paypal_order_id", orderId)
            .single()

          if (booking) {
            await supabaseAdmin
              .from("bookings")
              .update({
                status: "confirmed",
                payment_status: "paid",
                paypal_capture_id: captureId,
                paid_amount: booking.total_amount,
                updated_at: new Date().toISOString(),
              })
              .eq("id", booking.id)

            if (booking.user_id) {
              await addLoyaltyPointsForBooking(booking.user_id, booking.id, booking.total_amount)
            }

            try {
              await sendBookingConfirmation({
                to: booking.users.email,
                bookingId: booking.id,
                guestName: booking.users.full_name || "Guest",
                checkIn: booking.check_in,
                checkOut: booking.check_out,
                roomNames: booking.booking_rooms.map((br: any) => br.rooms.name),
                total: booking.total_amount,
                paymentStatus: "paid",
              })
            } catch (emailError) {
              console.error("[PayPal Webhook] Failed to send confirmation email:", emailError)
            }

            try {
              await sendStaffBookingAlert({
                bookingId: booking.id,
                guestName: booking.users.full_name || "Guest",
                guestEmail: booking.users.email,
                checkIn: booking.check_in,
                checkOut: booking.check_out,
                roomNames: booking.booking_rooms.map((br: any) => br.rooms.name),
                total: booking.total_amount,
                source: "PayPal",
              })
            } catch (emailError) {
              console.error("[PayPal Webhook] Failed to send staff alert:", emailError)
            }

            console.log(`Booking ${booking.id} confirmed via PayPal`)
          }
        }
        break
      }

      case "PAYMENT.CAPTURE.REFUNDED": {
        console.log("PayPal refund processed")
        break
      }
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    console.error("PayPal webhook error:", err)
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 })
  }
}
