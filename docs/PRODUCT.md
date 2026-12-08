# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static single-page site (`index.html`, `css/styles.css`, `js/app.js`, no build step, no dependencies besides the Geist web font) published on GitHub Pages from the `main` branch root. Data lives in Supabase (PostgreSQL with row-level security, Supabase Auth for email and password, Storage for the invoice XML, Realtime for live updates) when `js/config.js` has a project URL and public key; the schema is in `supabase/esquema.sql`. Without configuration the app runs in local mode on the browser's `localStorage`. Views use hash routes (`#/cobros`) so reloads and deep links never hit a 404 on Pages. An earlier version ran as a claude.ai artifact with a cloud database; that dependency was removed for GitHub Pages.

## Users

- **PYME owner or finance person (primary).** A small or medium Ecuadorian business that invoices large clients at 30, 60 or 90 days and needs cash now. Uses the app on a phone or a desktop browser to upload an electronic invoice, read the offer, sign the assignment contract and follow collections.
- **VOC operations team (secondary).** Internal staff who review operations, approve disbursements and mark invoices as collected, from an internal web panel.
- **Evaluators of the demo.** The project is presented to teachers or an academic jury, who need to see each view and field from the architecture document working end to end.

## Product Purpose

VOC (Valoración de Obligaciones Comerciales) is an invoice factoring app for Ecuadorian SMEs. The SME uploads an electronic invoice that a large client will pay later and receives today an advance of 85 % of its value. The cost is visible before accepting: 1.8 % per month plus a fixed USD 20 fee. When the client pays, VOC deducts that cost and transfers the remaining balance to the SME. Success for the demo: an evaluator can register, log in, upload an invoice, get an offer, sign, and watch the operation move through its states, with data persisting across reloads in the same browser.

## Positioning

The full cost is shown before the SME accepts, computed from fixed published parameters (85 % advance, 1.8 % monthly, USD 20 fee), and every invoice is checked against the SRI and against previous advances before an offer exists.

## Operating Context

- Six SME views from the architecture document: Iniciar sesión, Inicio, Subir factura, Tu oferta, Confirmar y firmar, Cobros. Plus registration and notifications.
- Internal panel (React in the target architecture) for the VOC team: operations, payers, collections.
- Inputs: company RUC (13 digits), email, password (stored only as a hash), 6-digit verification code (SMS or email in production), SRI electronic invoice XML with a 49-digit access key, due date typed by the user, destination bank account (bank + last 4 digits).
- Operation states: en revisión, desembolsada, por cobrar, cobrada, vencida. Offer decision: aceptada, rechazada. Payer traffic light: verde, amarillo, rojo.
- Flow stops at validation if the SRI does not authorize the invoice or it was already advanced, and the app shows the reason.

## Capabilities and Constraints

- In the demo, external services (SRI, credit bureau, e-signature provider, partner bank, SMS/email/push) are simulated inside the page and labelled as simulated. Loading states stand in for their latency.
- Verification codes are shown on screen as a simulated SMS, since no real message is sent.
- Target architecture (for the jury, not built): Flutter app, React panel, NestJS API on AWS, PostgreSQL on RDS, S3 for files, Redis for codes and sessions.
- Ecuador's Ley Orgánica de Protección de Datos Personales applies to the real product.
- Currency USD; Spanish (Ecuador) copy; decimals with comma in display.

## Brand Commitments

- Name: VOC, expanded as Valoración de Obligaciones Comerciales.
- Binding visual constraint from the user: sober, trustworthy, close to a modern bank or neobank; grey, white and black.

## Evidence on Hand

- Architecture document: `E:\wa\VOC · Análisis de arquitectura de la app Fintech.pdf` (fields, tables, flow, pricing).
- No real customers, payers, testimonials, partner bank names or licences exist. Demo payers and invoices are synthetic and labelled as sample data.

## Product Principles

1. Cost before commitment: every figure the SME pays is visible before it accepts.
2. Every field in the architecture document has a visible home in the interface.
3. State is never ambiguous: an invoice or operation always shows where it is and what happens next.
4. Simulated services say they are simulated; nothing pretends to move real money.
