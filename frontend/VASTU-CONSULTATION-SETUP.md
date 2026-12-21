# Vastu consultation setup

The booking page is /vastu-consultation. The old /vastu-planner URL redirects there.
Manage types, fees, expert slots and bookings at /studio/vastu-consultations.

## Before going live

1. Configure MYSQL_URL with a persistent MySQL database and permission to create tables. Development without MySQL uses a private local SQLite database. Production requires MySQL.
2. Configure STUDIO_VASTU_REVIEW_KEY with a long random secret. Studio booking management unlocks with this key. The local Studio sign-in alone does not grant access to customer records.
3. Configure RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET on the server. Use test keys for testing. Set the Razorpay webhook URL to https://YOUR-DOMAIN/api/vastu-bookings/webhook and subscribe to payment.captured and order.paid. The webhook secret must match the dashboard setting. Existing legacy webhook registrations can remain for older payments.
4. Configure RESEND_API_KEY and EMAIL_FROM using a verified sending domain. Configure META_WHATSAPP_TOKEN, META_PHONE_NUMBER_ID, META_GRAPH_API_VERSION, META_TEMPLATE_LANGUAGE and META_VASTU_BOOKING_TEMPLATE for WhatsApp. The approved template must accept five body parameters in order: name, consultation type, appointment time, reference and connection instructions. WhatsApp messages require customer opt-in.
5. Schedule a private POST to /api/automation/dispatch with Authorization: Bearer followed by AUTOMATION_CRON_SECRET. This existing worker delivers queued email and WhatsApp messages. Monitor failed messages and configure a retry process before launch. Test payments do not send customer messages.
6. Set actual fees and add future slots with expert names and meeting links or visit instructions in the studio. Initial editable fees are ₹99 online, ₹199 studio and ₹499 on-site. No slots are published automatically. Confirm prices with the business before accepting live payments.

All appointment times are in IST. Unpaid slots are held for 30 minutes. Captured payments that cannot be matched to an available slot are marked Needs review for staff follow-up. Cancelling a booking does not issue a refund. Handle refunds in Razorpay.

A confirmation includes the instructions entered for the selected slot. For on-site visits, staff should use the customer's address and coordinate arrival. Rescheduling queues an updated confirmation. Keep uploaded plans private and define a retention policy for customer data.
