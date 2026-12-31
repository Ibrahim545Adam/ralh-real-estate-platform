# RALH Platform – System Architecture

## 1. Overview

The RALH Real Estate Platform is a web-based property management and listing application developed for Rich Affordable And Luxury Homes (RALH), based in Accra, Ghana.

The system connects prospective property buyers and renters with administrators through a public website and a secure administrative dashboard.

## 2. System Components

### Frontend

Built with HTML, CSS and JavaScript.

Responsibilities:
- Display property listings and details.
- Provide responsive navigation and interfaces.
- Allow customers to submit property viewing requests.
- Enable WhatsApp enquiries.
- Display property prices in Ghana Cedis (GHS).

### Backend Services – Supabase

Supabase provides the application's backend infrastructure.

Responsibilities:
- Database management.
- Administrator authentication.
- Property data storage.
- Property image storage.
- Booking and enquiry records.
- Website analytics data.

### Administrative Dashboard

The dashboard provides authorized administrators with tools to:
- Create, update and delete property listings.
- Manage property images.
- Review property viewing requests.
- Confirm or decline bookings.
- Monitor website activity and analytics.
- Manage currency conversion settings.

### Hosting and Deployment

- GitHub: Source code management and version control.
- Netlify: Public website hosting.
- Supabase: Backend infrastructure.

## 3. Currency Conversion Workflow

The platform supports property prices entered in US Dollars (USD) by administrators.

The system converts these prices into Ghana Cedis (GHS) using a manually maintained exchange rate.

Public visitors see property prices exclusively in Ghana Cedis.

## 4. Booking Workflow

1. A visitor selects a property.
2. The visitor submits a viewing request.
3. The request is stored in the Supabase database.
4. An administrator reviews the request.
5. The administrator confirms or declines the booking.

## 5. Analytics Workflow

The platform records selected website activities, including:
- Page views.
- Property views.
- Enquiry interactions.

These events are stored in Supabase and used to generate administrative analytics.

## 6. Security Considerations

The platform uses:
- Supabase authentication for administrator access.
- Database Row Level Security (RLS).
- Restricted administrative operations.
- Environment and configuration management to protect sensitive credentials.

## 7. Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Image Storage | Supabase Storage |
| Hosting | Netlify |
| Version Control | GitHub |

---

**Project:** RALH Real Estate Platform

**Developer:** EL CAPITANO – Tech, Web & Solutions
