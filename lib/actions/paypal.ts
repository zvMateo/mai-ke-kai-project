"use server"

import { createAdminClient } from "@/lib/supabase/admin"
import { createPayPalOrder, capturePayPalOrder, refundPayPalPayment } from "@/lib/paypal"
import { revalidatePath } from "next/cache"

export async function createPayPalCheckout(bookingId: string) {
  const supabase = createAdminClient()

  const { data: booking, error } = await supabase
    .from("bookings")
    .select(`
      *,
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

  console.log("[v0] PayPal checkout - booking fetch:", { bookingId, found: !!booking, error })

  if (error || !booking) {
    throw new Error("Booking not found")
  }

  // Create PayPal order with 10% surcharge
  const surchargeAmount = booking.total_amount * 0.1
  const orderAmount = booking.total_amount + surchargeAmount
  const order = await createPayPalOrder({
    amount: orderAmount,
    currency: "USD",
    bookingId: booking.id,
    description: `Mai Ke Kai - Reserva #${booking.id}`,
  })

  console.log("[v0] PayPal order created:", { orderId: order.id })

  // Store PayPal order ID in booking
  await supabase
    .from("bookings")
    .update({
      paypal_order_id: order.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId)

  return {
    orderId: order.id,
    approveUrl: order.links.find((link: any) => link.rel === "approve")?.href,
  }
}

export async function capturePayPalCheckout(orderId: string) {
  const supabase = await createAdminClient()

  // Find booking by PayPal order ID
  const { data: booking } = await supabase.from("bookings").select("*").eq("paypal_order_id", orderId).single()

  if (!booking) {
    throw new Error("Booking not found for PayPal order")
  }

  // Capture payment
  const capture = await capturePayPalOrder(orderId)

  // Update booking with payment info
  const captureAmount = Number.parseFloat(capture.purchase_units[0].payments.captures[0].amount.value)

  await supabase
    .from("bookings")
    .update({
      status: "confirmed",
      payment_status: "paid",
      paid_amount: captureAmount,
      paypal_capture_id: capture.purchase_units[0].payments.captures[0].id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", booking.id)

  revalidatePath("/admin/bookings")
  return { success: true, bookingId: booking.id }
}

export async function refundPayPalBooking(bookingId: string, amount?: number) {
  const supabase = await createAdminClient()

  const { data: booking } = await supabase.from("bookings").select("*").eq("id", bookingId).single()

  if (!booking?.paypal_capture_id) {
    throw new Error("No PayPal payment to refund")
  }

  const refundAmount = amount || booking.paid_amount

  await refundPayPalPayment(booking.paypal_capture_id, refundAmount)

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
  return { success: true }
}
