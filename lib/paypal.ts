import "server-only"

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET
const PAYPAL_MODE = process.env.PAYPAL_MODE || "sandbox"
const PAYPAL_API_URL = PAYPAL_MODE === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com"

interface PayPalAccessToken {
  access_token: string
  expires_in: number
}

async function getAccessToken(): Promise<string> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    throw new Error(
      "PayPal credentials not configured. Please add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET to environment variables.",
    )
  }

  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString("base64")

  const response = await fetch(`${PAYPAL_API_URL}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  })

  if (!response.ok) {
    const errorBody = await response.text()
    console.error("PayPal authentication failed:", {
      status: response.status,
      statusText: response.statusText,
    })
    throw new Error(`Failed to get PayPal access token: ${response.status}`)
  }

  const data: PayPalAccessToken = await response.json()
  return data.access_token
}

export async function createPayPalOrder(params: {
  amount: number
  currency?: string
  bookingId: string
  description: string
}) {
  const accessToken = await getAccessToken()

  // Add 10% surcharge for PayPal as per requirements
  const amountWithSurcharge = params.amount * 1.1

  const response = await fetch(`${PAYPAL_API_URL}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: params.bookingId,
          description: params.description,
          amount: {
            currency_code: params.currency || "USD",
            value: amountWithSurcharge.toFixed(2),
            breakdown: {
              item_total: {
                currency_code: params.currency || "USD",
                value: params.amount.toFixed(2),
              },
              handling: {
                currency_code: params.currency || "USD",
                value: (amountWithSurcharge - params.amount).toFixed(2),
              },
            },
          },
        },
      ],
      application_context: {
        brand_name: "Mai Ke Kai Surf House",
        landing_page: "NO_PREFERENCE",
        user_action: "PAY_NOW",
        return_url: `${process.env.NEXT_PUBLIC_BASE_URL}/booking/confirmation?provider=paypal`,
        cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/booking?payment=cancelled`,
      },
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`PayPal order creation failed: ${error}`)
  }

  const order = await response.json()
  return order
}

export async function capturePayPalOrder(orderId: string) {
  const accessToken = await getAccessToken()

  const response = await fetch(`${PAYPAL_API_URL}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`PayPal capture failed: ${error}`)
  }

  const capture = await response.json()
  return capture
}

export async function refundPayPalPayment(captureId: string, amount: number) {
  const accessToken = await getAccessToken()

  const response = await fetch(`${PAYPAL_API_URL}/v2/payments/captures/${captureId}/refund`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: {
        currency_code: "USD",
        value: amount.toFixed(2),
      },
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`PayPal refund failed: ${error}`)
  }

  const refund = await response.json()
  return refund
}
