import "server-only"
import { Resend } from "resend"

const resend = new Resend(process.env.RESEND_API_KEY)

const FROM_EMAIL = process.env.EMAIL_FROM || "Mai Ke Kai <onboarding@resend.dev>"

interface EmailData {
  to: string
  subject: string
  html: string
}

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function sendEmail(data: EmailData) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[Email] RESEND_API_KEY not configured, skipping email")
    return { success: false, error: "API key not configured" }
  }

  try {
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: data.subject,
      html: data.html,
    })

    console.log(`[Email] Sent: ${data.subject} to ${data.to}`)
    return { success: true, data: result }
  } catch (error) {
    console.error("[Email] Failed to send:", error)
    return { success: false, error }
  }
}

export async function sendBookingConfirmation(params: {
  to: string
  bookingId: string
  guestName: string
  checkIn: string
  checkOut: string
  roomNames: string[]
  total: number
  paymentStatus: string
}) {
  const checkInUrl = `${process.env.NEXT_PUBLIC_BASE_URL || "https://maikekai.com"}/check-in/${params.bookingId}`

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #0E3244; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #5B8A9A 0%, #7DCFB6 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: white; padding: 30px; border: 1px solid #e0e0e0; }
    .button { display: inline-block; background: #5B8A9A; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .details { background: #EEF4FF; padding: 20px; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 8px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin:0;">Pura Vida ${params.guestName}!</h1>
      <p style="margin:10px 0 0 0;">Tu reserva está confirmada</p>
    </div>
    <div class="content">
      <div class="details">
        <p style="margin: 0 0 10px 0;"><strong>Número de Reserva:</strong> #${params.bookingId}</p>
        <p style="margin: 0 0 10px 0;"><strong>Estado de Pago:</strong> ${params.paymentStatus === "paid" ? "✓ Pagado" : params.paymentStatus === "partial" ? "Pago Parcial" : "Pendiente"}</p>
      </div>

      <p>Gracias por elegir Mai Ke Kai Surf House. Estamos emocionados de recibirte en nuestro paraíso surfero en Costa Rica.</p>
      
      <div style="background: white; border: 1px solid #E5E7EB; padding: 20px; border-radius: 8px; margin-top: 20px;">
        <h3 style="margin-top: 0;">Detalles de tu Estadía</h3>
        <table>
          <tr>
            <td style="color: #6B7280;">Check-in:</td>
            <td style="text-align: right; font-weight: bold;">${params.checkIn}</td>
          </tr>
          <tr>
            <td style="color: #6B7280;">Check-out:</td>
            <td style="text-align: right; font-weight: bold;">${params.checkOut}</td>
          </tr>
          <tr>
            <td style="color: #6B7280;">Habitaciones:</td>
            <td style="text-align: right; font-weight: bold;">${params.roomNames.join(", ")}</td>
          </tr>
          <tr style="border-top: 2px solid #E5E7EB;">
            <td style="padding: 12px 0; font-size: 18px; font-weight: bold;">Total:</td>
            <td style="padding: 12px 0; text-align: right; font-size: 20px; font-weight: bold; color: #5B8A9A;">$${params.total.toFixed(2)}</td>
          </tr>
        </table>
      </div>

      <div style="background: #7DCFB6; padding: 20px; border-radius: 8px; margin-top: 30px;">
        <h3 style="margin-top: 0;">Información Importante</h3>
        <ul style="line-height: 1.6;">
          <li>Check-in: 2:00 PM - 8:00 PM</li>
          <li>Check-out: 11:00 AM</li>
          <li>WiFi gratuito disponible</li>
          <li>Desayuno incluido</li>
          <li>Clases de surf y tours disponibles</li>
        </ul>
      </div>

      <div style="text-align:center; margin-top: 20px;">
        <a href="${checkInUrl}" class="button">Completar Check-in Online</a>
      </div>

      <p>Si tienes alguna pregunta, contáctanos:</p>
      <p>📧 reservas@maikekai.com<br>📱 +506 1234-5678</p>
    </div>
    <div class="footer">
      <p>Mai Ke Kai Surf House | Puerto Viejo, Costa Rica<br>
      <a href="https://maikekai.com">www.maikekai.com</a></p>
      <p style="margin-top: 10px;">Pura Vida! 🌊🏄</p>
    </div>
  </div>
</body>
</html>
  `

  return sendEmail({
    to: params.to,
    subject: `Confirmación de Reserva #${params.bookingId} - Mai Ke Kai`,
    html,
  })
}

export async function sendCheckInReminder(params: {
  email: string
  name: string
  checkIn: string
  checkInUrl: string
}) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #0E3244; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #5B8A9A; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: white; padding: 30px; border: 1px solid #e0e0e0; }
    .button { display: inline-block; background: #E07A5F; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin:0;">Tu llegada se acerca!</h1>
    </div>
    <div class="content">
      <p>Hola ${params.name},</p>
      <p>Tu check-in es mañana <strong>${params.checkIn}</strong>. Para que tu llegada sea más rápida, completa tu check-in online ahora:</p>
      
      <div style="text-align:center;">
        <a href="${params.checkInUrl}" class="button">Completar Check-in Online</a>
      </div>

      <p>Nos vemos pronto!<br>El equipo de Mai Ke Kai</p>
    </div>
  </div>
</body>
</html>
  `

  return sendEmail({
    to: params.email,
    subject: "Recordatorio: Completa tu Check-in Online - Mai Ke Kai",
    html,
  })
}

export async function sendStaffCheckInAlert(params: {
  guestName: string
  checkIn: string
  roomType: string
  bookingId: string
}) {
  const html = `
<h2>Nuevo Check-in Completado</h2>
<p><strong>Huésped:</strong> ${params.guestName}</p>
<p><strong>Reserva:</strong> ${params.bookingId}</p>
<p><strong>Check-in:</strong> ${params.checkIn}</p>
<p><strong>Habitación:</strong> ${params.roomType}</p>
<p>El huésped ha completado el check-in online. Revisar detalles en el admin dashboard.</p>
  `

  return sendEmail({
    to: "staff@maikekai.com",
    subject: `Check-in Completado: ${params.guestName} - ${params.bookingId}`,
    html,
  })
}

export async function sendCancellationEmail(params: {
  email: string
  name: string
  bookingId: string
  refundAmount: number
}) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #0E3244; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .content { background: white; padding: 30px; border: 1px solid #e0e0e0; border-radius: 8px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="content">
      <h2>Confirmación de Cancelación</h2>
      <p>Hola ${params.name},</p>
      <p>Tu reserva <strong>#${params.bookingId}</strong> ha sido cancelada exitosamente.</p>
      ${params.refundAmount > 0 ? `<p>Recibirás un reembolso de <strong>$${params.refundAmount.toFixed(2)} USD</strong> en 5-10 días hábiles.</p>` : ""}
      <p>Esperamos verte en otra ocasión!</p>
      <p>Equipo Mai Ke Kai</p>
    </div>
  </div>
</body>
</html>
  `

  return sendEmail({
    to: params.email,
    subject: `Cancelación Confirmada #${params.bookingId} - Mai Ke Kai`,
    html,
  })
}

export async function sendStaffBookingAlert(params: {
  bookingId: string
  guestName: string
  guestEmail: string
  checkIn: string
  checkOut: string
  roomNames: string[]
  total: number
  source: string
}) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #0E3244; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #5B8A9A; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: white; padding: 30px; border: 1px solid #e0e0e0; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 8px 0; }
    .label { color: #6B7280; font-weight: bold; }
    .value { text-align: right; }
    .total-row { border-top: 2px solid #E5E7EB; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin:0;">Nueva Reserva</h1>
      <p style="margin:5px 0 0 0;">#${params.bookingId}</p>
    </div>
    <div class="content">
      <table>
        <tr>
          <td class="label">Canal:</td>
          <td class="value">${params.source}</td>
        </tr>
        <tr>
          <td class="label">Huésped:</td>
          <td class="value">${params.guestName}</td>
        </tr>
        <tr>
          <td class="label">Email:</td>
          <td class="value">${params.guestEmail}</td>
        </tr>
        <tr>
          <td class="label">Check-in:</td>
          <td class="value">${params.checkIn}</td>
        </tr>
        <tr>
          <td class="label">Check-out:</td>
          <td class="value">${params.checkOut}</td>
        </tr>
        <tr>
          <td class="label">Habitaciones:</td>
          <td class="value">${params.roomNames.join(", ")}</td>
        </tr>
        <tr class="total-row">
          <td class="label" style="font-size: 18px;">Total:</td>
          <td class="value" style="font-size: 20px; color: #5B8A9A; font-weight: bold;">$${params.total.toFixed(2)}</td>
        </tr>
      </table>

      <div style="margin-top: 20px; text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_BASE_URL || "https://maikekai.com"}/admin/bookings/${params.bookingId}" 
           style="display: inline-block; background: #5B8A9A; color: white; padding: 12px 24px; 
                  text-decoration: none; border-radius: 6px; font-weight: bold;">
          Ver en Admin Dashboard
        </a>
      </div>
    </div>
  </div>
</body>
</html>
  `

  return sendEmail({
    to: process.env.STAFF_EMAIL || "staff@maikekai.com",
    subject: `Nueva Reserva: ${params.guestName} - #${params.bookingId}`,
    html,
  })
}

export async function sendWelcomeEmail(params: {
  to: string
  name: string
  confirmationUrl: string
}) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #0E3244; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #5B8A9A 0%, #7DCFB6 100%); color: white; padding: 40px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: white; padding: 30px; border: 1px solid #e0e0e0; }
    .button { display: inline-block; background: #5B8A9A; color: white; padding: 14px 40px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: bold; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; }
    .benefits { background: #EEF4FF; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .benefits li { margin: 10px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin:0; font-size: 28px;">Pura Vida ${params.name}!</h1>
      <p style="margin:10px 0 0 0; font-size: 16px;">Bienvenido a Mai Ke Kai Surf House</p>
    </div>
    <div class="content">
      <p>Gracias por unirte a nuestra comunidad de surfistas y viajeros.</p>
      
      <p>Para completar tu registro y comenzar a disfrutar de todos los beneficios, confirma tu email haciendo clic en el botón:</p>

      <div style="text-align: center;">
        <a href="${params.confirmationUrl}" class="button">Confirmar mi Email</a>
      </div>

      <div class="benefits">
        <h3 style="margin-top: 0;">Al crear tu cuenta obtienes:</h3>
        <ul>
          <li><strong>Programa de Puntos</strong> - Acumula puntos con cada reserva y canjéalos por recompensas</li>
          <li><strong>Reservas más rápidas</strong> - Tus datos guardados para futuras reservas</li>
          <li><strong>Historial de estadías</strong> - Acceso a todas tus reservas pasadas y futuras</li>
          <li><strong>Check-in online</strong> - Completa tu check-in antes de llegar</li>
          <li><strong>Ofertas exclusivas</strong> - Acceso a promociones solo para miembros</li>
        </ul>
      </div>

      <p style="font-size: 13px; color: #666;">Si no creaste esta cuenta, puedes ignorar este email.</p>
    </div>
    <div class="footer">
      <p>Mai Ke Kai Surf House | Tamarindo, Costa Rica<br>
      <a href="https://maikekai.com" style="color: #5B8A9A;">www.maikekai.com</a></p>
      <p style="margin-top: 10px;">Pura Vida! 🌊🏄</p>
    </div>
  </div>
</body>
</html>
  `

  return sendEmail({
    to: params.to,
    subject: "Bienvenido a Mai Ke Kai - Confirma tu email",
    html,
  })
}
