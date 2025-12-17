"use server"

import { createClient } from "@/lib/supabase/server"
import { stripe } from "@/lib/stripe"
import { revalidatePath } from "next/cache"

// Create Stripe checkout session for booking
export async function createCheckoutSession(bookingId: string) {
  const supabase = await createClient()

  // Get booking details
  const { data: booking, error } = await supabase
    .from("bookings")
    .select(`
      *,
      users (email, full_name),
      booking_rooms (
        price_per_night,
        rooms (name)
      ),
      booking_services (
        quantity,
        price_at_booking,
        services (name)
      )
    `)
    .eq("id", bookingId)
    .single()

  if (error || !booking) {
    console.error("Error fetching booking:", error)
    throw new Error("Booking not found")
  }

  // Calculate nights
  const nights = Math.ceil(
    (new Date(booking.check_out).getTime() - new Date(booking.check_in).getTime()) / (1000 * 60 * 60 * 24),
  )

  // Build line items
  const lineItems: any[] = []

  // Add room line items
  booking.booking_rooms?.forEach((br: any) => {
    lineItems.push({
      price_data: {
        currency: "usd",
        product_data: {
          name: `${br.rooms.name} - ${nights} noches`,
          description: `Check-in: ${booking.check_in}, Check-out: ${booking.check_out}`,
        },
        unit_amount: Math.round(br.price_per_night * nights * 100),
      },
      quantity: 1,
    })
  })

  // Add service line items
  booking.booking_services?.forEach((bs: any) => {
    lineItems.push({
      price_data: {
        currency: "usd",
        product_data: {
          name: bs.services.name,
        },
        unit_amount: Math.round(bs.price_at_booking * 100),
      },
      quantity: bs.quantity,
    })
  })

  // Create Stripe checkout session
  const session = await stripe.checkout.sessions.create({
    ui_mode: "embedded",
    redirect_on_completion: "never",
    line_items: lineItems,
    mode: "payment",
    customer_email: booking.users?.email,
    metadata: {
      booking_id: bookingId,
    },
  })

  return session.client_secret
}

// Create payment intent for manual payments
export async function createPaymentIntent(bookingId: string, amount?: number) {
  const supabase = await createClient()

  const { data: booking } = await supabase
    .from("bookings")
    .select("total_amount, paid_amount")
    .eq("id", bookingId)
    .single()

  if (!booking) throw new Error("Booking not found")

  const amountToPay = amount || booking.total_amount - booking.paid_amount

  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(amountToPay * 100),
    currency: "usd",
    metadata: {
      booking_id: bookingId,
    },
  })

  // Update booking with payment intent ID
  await supabase.from("bookings").update({ stripe_payment_intent_id: paymentIntent.id }).eq("id", bookingId)

  return {
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
  }
}

// Record manual payment (cash, transfer, etc.)
export async function recordManualPayment(bookingId: string, amount: number, method: string) {
  const supabase = await createClient()

  const { data: booking } = await supabase
    .from("bookings")
    .select("paid_amount, total_amount, status")
    .eq("id", bookingId)
    .single()

  if (!booking) throw new Error("Booking not found")

  const newPaidAmount = booking.paid_amount + amount
  const paymentStatus = newPaidAmount >= booking.total_amount ? "paid" : "partial"
  const newStatus = booking.status === "pending_payment" && paymentStatus === "paid" ? "confirmed" : booking.status

  const { error } = await supabase
    .from("bookings")
    .update({
      paid_amount: newPaidAmount,
      payment_status: paymentStatus,
      status: newStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId)

  if (error) {
    console.error("Error recording payment:", error)
    throw new Error("Failed to record payment")
  }

  revalidatePath("/admin/bookings")
  return { success: true, newPaidAmount, paymentStatus }
}

// Process refund
export async function processRefund(bookingId: string, amount?: number) {
  const supabase = await createClient()

  const { data: booking } = await supabase
    .from("bookings")
    .select("stripe_payment_intent_id, paid_amount")
    .eq("id", bookingId)
    .single()

  if (!booking?.stripe_payment_intent_id) {
    throw new Error("No payment to refund")
  }

  const refundAmount = amount || booking.paid_amount

  const refund = await stripe.refunds.create({
    payment_intent: booking.stripe_payment_intent_id,
    amount: Math.round(refundAmount * 100),
  })

  const newPaidAmount = booking.paid_amount - refundAmount

  await supabase
    .from("bookings")
    .update({
      paid_amount: newPaidAmount,
      payment_status: newPaidAmount <= 0 ? "refunded" : "partial",
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId)

  revalidatePath("/admin/bookings")
  return { success: true, refundId: refund.id }
}
