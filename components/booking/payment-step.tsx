"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeft, CreditCard, Lock, Shield } from "lucide-react"
import { differenceInDays } from "date-fns"
import { loadStripe } from "@stripe/stripe-js"
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js"
import type { BookingData } from "./booking-flow"
import { createBookingWithCheckout } from "@/lib/actions/checkout"
import { createPayPalCheckout } from "@/lib/actions/paypal"
import { PaymentMethodSelector } from "./payment-method-selector"

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

interface PaymentStepProps {
  bookingData: BookingData
  onComplete: (bookingId: string) => void
  onBack: () => void
}

export function PaymentStep({ bookingData, onComplete, onBack }: PaymentStepProps) {
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [bookingId, setBookingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "paypal">("stripe")
  const [finalAmount, setFinalAmount] = useState(0)
  const completedRef = useRef(false)

  const nights = differenceInDays(bookingData.checkOut, bookingData.checkIn)
  const roomsTotal = bookingData.rooms.reduce((sum, room) => sum + room.pricePerNight * room.quantity * nights, 0)
  const extrasTotal = bookingData.extras.reduce((sum, extra) => sum + extra.price * extra.quantity, 0)
  const subtotal = roomsTotal + extrasTotal
  const tax = subtotal * 0.13
  const total = subtotal + tax

  useEffect(() => {
    setFinalAmount(total)
  }, [total])

  const handlePaymentMethodChange = (method: "stripe" | "paypal", amount: number) => {
    setPaymentMethod(method)
    setFinalAmount(amount)
  }

  const fetchClientSecret = useCallback(async () => {
    try {
      const result = await createBookingWithCheckout({
        checkIn: bookingData.checkIn.toISOString().split("T")[0],
        checkOut: bookingData.checkOut.toISOString().split("T")[0],
        guestsCount: bookingData.guests,
        rooms: bookingData.rooms.map((room) => ({
          roomId: room.roomId,
          bedId: room.bedId,
          pricePerNight: room.pricePerNight,
        })),
        services: bookingData.extras.map((extra) => ({
          serviceId: extra.serviceId,
          quantity: extra.quantity,
          priceAtBooking: extra.price,
          scheduledDate: extra.date,
        })),
        specialRequests: bookingData.guestInfo?.specialRequests,
        guestInfo: {
          email: bookingData.guestInfo?.email || "",
          fullName: `${bookingData.guestInfo?.firstName || ""} ${bookingData.guestInfo?.lastName || ""}`.trim(),
          phone: bookingData.guestInfo?.phone,
          nationality: bookingData.guestInfo?.nationality,
        },
      })

      setBookingId(result.bookingId)
      return result.clientSecret
    } catch (err) {
      console.error("Error creating booking:", err)
      setError("Error al crear la reserva. Por favor intenta de nuevo.")
      throw err
    }
  }, [bookingData])

  const handlePayPalCheckout = async () => {
    try {
      setError(null)
      // First create the booking
      const result = await createBookingWithCheckout({
        checkIn: bookingData.checkIn.toISOString().split("T")[0],
        checkOut: bookingData.checkOut.toISOString().split("T")[0],
        guestsCount: bookingData.guests,
        rooms: bookingData.rooms.map((room) => ({
          roomId: room.roomId,
          bedId: room.bedId,
          pricePerNight: room.pricePerNight,
        })),
        services: bookingData.extras.map((extra) => ({
          serviceId: extra.serviceId,
          quantity: extra.quantity,
          priceAtBooking: extra.price,
          scheduledDate: extra.date,
        })),
        specialRequests: bookingData.guestInfo?.specialRequests,
        guestInfo: {
          email: bookingData.guestInfo?.email || "",
          fullName: `${bookingData.guestInfo?.firstName || ""} ${bookingData.guestInfo?.lastName || ""}`.trim(),
          phone: bookingData.guestInfo?.phone,
          nationality: bookingData.guestInfo?.nationality,
        },
      })

      // Then create PayPal order
      const paypalResult = await createPayPalCheckout(result.bookingId)

      // Redirect to PayPal
      if (paypalResult.approveUrl) {
        window.location.href = paypalResult.approveUrl
      }
    } catch (err) {
      console.error("Error creating PayPal checkout:", err)
      setError("Error al procesar el pago con PayPal. Por favor intenta de nuevo.")
    }
  }

  const handleCheckoutComplete = useCallback(() => {
    if (bookingId && !completedRef.current) {
      completedRef.current = true
      onComplete(bookingId)
    }
  }, [bookingId, onComplete])

  useEffect(() => {
    if (!showCheckout || paymentMethod === "paypal") return

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "checkout.session.completed") {
        handleCheckoutComplete()
      }
    }
    window.addEventListener("message", handleMessage)
    return () => window.removeEventListener("message", handleMessage)
  }, [showCheckout, paymentMethod, handleCheckoutComplete])

  const handleProceedToPayment = () => {
    if (!acceptTerms) return

    if (paymentMethod === "paypal") {
      handlePayPalCheckout()
    } else {
      setShowCheckout(true)
    }
  }

  if (showCheckout && paymentMethod === "stripe") {
    return (
      <div className="space-y-6">
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="font-heading text-xl flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Pago Seguro
            </CardTitle>
          </CardHeader>
          <CardContent>
            {error ? (
              <div className="text-center py-8">
                <p className="text-destructive mb-4">{error}</p>
                <Button
                  onClick={() => {
                    setError(null)
                    setShowCheckout(false)
                  }}
                >
                  Intentar de nuevo
                </Button>
              </div>
            ) : (
              <div id="checkout" className="min-h-[400px]">
                <EmbeddedCheckoutProvider
                  stripe={stripePromise}
                  options={{ fetchClientSecret, onComplete: handleCheckoutComplete }}
                >
                  <EmbeddedCheckout />
                </EmbeddedCheckoutProvider>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => setShowCheckout(false)}>
            <ArrowLeft className="mr-2 w-4 h-4" />
            Volver
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Order Summary Card */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="font-heading text-xl flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            Resumen del Pago
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Booking Details */}
          <div className="space-y-3">
            <h4 className="font-medium text-foreground">Alojamiento</h4>
            {bookingData.rooms.map((room, idx) => (
              <div key={idx} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {room.roomName} x {room.quantity} ({nights} noches)
                </span>
                <span className="font-medium">${(room.pricePerNight * room.quantity * nights).toFixed(2)}</span>
              </div>
            ))}
          </div>

          {bookingData.extras.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium text-foreground">Extras & Servicios</h4>
              {bookingData.extras.map((extra, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    {extra.serviceName} x {extra.quantity}
                  </span>
                  <span className="font-medium">${(extra.price * extra.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}

          <hr className="border-border" />

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">IVA (13%)</span>
              <span className="font-medium">${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg pt-2 border-t">
              <span className="font-semibold">Total Base</span>
              <span className="font-bold text-primary">${total.toFixed(2)}</span>
            </div>
          </div>

          <hr className="border-border" />

          <PaymentMethodSelector totalAmount={total} onMethodChange={handlePaymentMethodChange} />

          {/* Security Notice */}
          <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
            <Shield className="w-5 h-5 text-primary flex-shrink-0" />
            <p className="text-sm text-muted-foreground">
              Tu pago está protegido con encriptación SSL. Procesamos pagos de forma segura.
            </p>
          </div>

          {/* Terms */}
          <div className="flex items-start gap-3">
            <Checkbox
              id="terms"
              checked={acceptTerms}
              onCheckedChange={(checked) => setAcceptTerms(checked as boolean)}
            />
            <label htmlFor="terms" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
              Acepto los{" "}
              <a href="/terminos" className="text-primary hover:underline">
                Términos de Servicio
              </a>{" "}
              y la{" "}
              <a href="/cancelacion" className="text-primary hover:underline">
                Política de Cancelación
              </a>
            </label>
          </div>

          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 w-4 h-4" />
          Volver
        </Button>
        <Button onClick={handleProceedToPayment} disabled={!acceptTerms} size="lg" className="min-w-[200px]">
          <Lock className="mr-2 w-4 h-4" />
          {paymentMethod === "paypal" ? "Pagar con PayPal" : `Pagar $${finalAmount.toFixed(2)}`}
        </Button>
      </div>
    </div>
  )
}
