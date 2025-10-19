# Marcô - Sistema de Gestão de Agendamentos

## Overview
Marcô is a professional scheduling management system designed for autonomous professionals and businesses. It offers comprehensive features for client management, service catalog definition, professional scheduling, and a complete appointments module with status tracking and email notifications. The project aims to streamline operations for service-based businesses, improving efficiency and client satisfaction.

## User Preferences
I prefer detailed explanations and an iterative development approach. Ask before making major changes. Do not make changes to the folder `Z` and do not make changes to the file `Y`.

## System Architecture

### Frontend
- **Tech Stack**: React, TypeScript, Vite, Tailwind CSS, shadcn/ui.
- **Routing**: Wouter.
- **Components**: Modular design using shadcn/ui, Lucide React for icons.
- **Styling**: Tailwind CSS with custom design tokens.

### Design System
- **Color Palette**: Primary Light Blue (`#3B82F6`), Foreground Dark Blue (`#1F2937`), Success Green (`#10B981`), Muted Gray tones.
- **Typography**: Inter font family, consistent spacing.

### Core Features
- **User Authentication**: Streamlined company registration, login, logout, and a robust password reset flow with email integration.
- **Company & Branch Management**: Simplified company registration, post-registration branch management with full CRUD operations, and the ability to enable/disable branches.
- **Service & Professional Management**: CRUD operations for managing services and professionals, including image uploads for both.
- **Client Management**: Complete client management module with:
    - Full CRUD operations (Create, Read, Update, Delete)
    - **Schema**: Extended with birthDate, notes, branchId, isActive fields
    - **API Features**:
        - Logical deletion (isActive flag) instead of physical deletion
        - Client search and filtering by active/inactive status
        - CPF/CNPJ lookup endpoint for auto-population during appointment creation
        - Client appointment history endpoint (`/api/clients/:id/appointments`)
        - Duplicate validation by CPF/CNPJ on create
    - **UI Features**:
        - Searchable table with columns: Name, CPF/CNPJ, Phone, Email, Last Appointment, Status, Actions
        - Advanced search by name, CPF, phone, or email
        - CRUD modal with all validations (CPF/CNPJ format, optional email)
        - Automatic CPF/CNPJ lookup for existing clients
        - History drawer showing complete appointment timeline with status
        - CPF/CNPJ field disabled during edit (prevents duplicate issues)
        - Actions: View History, Edit, Inactivate (with confirmation)
        - Real-time cache invalidation for smooth UX
        - Comprehensive feedback messages
- **Appointments Module**:
    - Comprehensive appointment scheduling with status tracking (pendente, confirmado, reagendamento, cancelado, no_show).
    - Four-step wizard for creating new appointments, including client identification, service/professional selection, date/time picker, and confirmation.
    - UI with status filter tabs, date filters, sorting options, and inline status changes.
    - **Business Rules Enforcement**:
        - Business hours validation: Only shows available time slots during configured business hours per day of the week
        - Minimum lead time validation: Enforces minimum advance booking time (configurable in minutes)
        - Conflict detection: Prevents double-booking of professionals at the same date/time
        - Rescheduling rules: Validates if rescheduling is allowed and enforces rescheduling time limits
        - Branch-specific availability: Filters available slots based on selected branch's business hours
        - Dynamic slot calculation: API endpoint `/api/appointments/available-slots` calculates and returns only truly available time slots
        - Edit mode support: Excludes current appointment from conflict checks when editing to preserve original time slot
- **Data Persistence**: All data stored in PostgreSQL using Drizzle ORM.
- **File Uploads**: Integration with Replit Object Storage for logos, service images, and professional photos with ACL policies.
- **Responsive Design**: All interfaces are responsive across mobile, tablet, and desktop.

### Backend
- **Framework**: Express.js.
- **Database**: PostgreSQL (Neon) with Drizzle ORM for schema management and data interaction.
- **Storage System**: Intelligent auto-selection via `initializeStorage()`: DBStorage (PostgreSQL) is primary when `DATABASE_URL` is available; MemStorage (in-memory) is a fallback.
- **Security**: Password hashing with bcryptjs, session management, client and server-side form validation.

### Dashboard Structure
- **Main Sections**: Agenda/Agendamentos, Clientes, Gestão (Serviços, Profissionais), Configurações (Gerais & Perfil, Disponibilidade, Agendamento, Locais), Relatórios.

## External Dependencies
- **Database**: PostgreSQL (specifically Neon for cloud hosting).
- **ORM**: Drizzle ORM for database interactions.
- **Email Service**: Resend for sending transactional emails, particularly for password resets.
- **Object Storage**: Replit Object Storage for handling file uploads (e.g., company logos, professional photos, service images).
- **UI Component Library**: shadcn/ui.
- **Icon Library**: Lucide React.
- **Font**: Inter (Google Fonts).