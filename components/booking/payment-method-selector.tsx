"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { CreditCard, Wallet } from "lucide-react"
import { cn } from "@/lib/utils"

interface PaymentMethodSelectorProps {
  totalAmount: number
  onMethodChange: (method: "stripe" | "paypal", finalAmount: number) => void
}

export function PaymentMethodSelector({ totalAmount, onMethodChange }: PaymentMethodSelectorProps) {
  const [selectedMethod, setSelectedMethod] = useState<"stripe" | "paypal">("stripe")

  const paypalSurcharge = totalAmount * 0.1
  const paypalTotal = totalAmount + paypalSurcharge

  const handleMethodChange = (method: "stripe" | "paypal") => {
    setSelectedMethod(method)
    const finalAmount = method === "paypal" ? paypalTotal : totalAmount
    onMethodChange(method, finalAmount)
  }

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-foreground">Método de Pago</h3>

      <RadioGroup value={selectedMethod} onValueChange={(v) => handleMethodChange(v as "stripe" | "paypal")}>
        <div className="grid gap-3">
          {/* Stripe Option */}
          <Label
            htmlFor="stripe"
            className={cn("cursor-pointer", selectedMethod === "stripe" && "ring-2 ring-primary ring-offset-2")}
          >
            <Card className="border-2 transition-all hover:border-primary/50">
              <CardContent className="flex items-center gap-4 p-4">
                <RadioGroupItem value="stripe" id="stripe" />
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <CreditCard className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">Tarjeta de Crédito/Débito</p>
                    <p className="text-sm text-muted-foreground">Pago seguro con Stripe</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-foreground">${totalAmount.toFixed(2)}</p>
                    <p className="text-xs text-green-600 font-medium">Sin recargo</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Label>

          {/* PayPal Option */}
          <Label
            htmlFor="paypal"
            className={cn("cursor-pointer", selectedMethod === "paypal" && "ring-2 ring-primary ring-offset-2")}
          >
            <Card className="border-2 transition-all hover:border-primary/50">
              <CardContent className="flex items-center gap-4 p-4">
                <RadioGroupItem value="paypal" id="paypal" />
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-12 h-12 rounded-lg bg-[#0070BA]/10 flex items-center justify-center">
                    <Wallet className="w-6 h-6 text-[#0070BA]" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">PayPal</p>
                    <p className="text-sm text-muted-foreground">Paga con tu cuenta PayPal</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-foreground">${paypalTotal.toFixed(2)}</p>
                    <p className="text-xs text-amber-600 font-medium">+10% recargo</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Label>
        </div>
      </RadioGroup>

      {selectedMethod === "paypal" && (
        <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
          <div className="text-amber-600 text-sm">
            ℹ️ PayPal incluye un recargo del 10% (${paypalSurcharge.toFixed(2)}) por costos de procesamiento.
          </div>
        </div>
      )}
    </div>
  )
}
