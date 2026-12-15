# 🗺️ Indike — Project Map

## Stack
- Frontend: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4
- Backend: Next.js API Routes (`/api/v1/...`), Zod validation, Node scrypt PIN hashing
- Database & Auth: Supabase (PostgreSQL + Auth + Row Level Security)
- Infra: Vercel (deploy)

## Folder Structure
supabase/
  migrations/           → `001_initial_schema.sql`, `002_tenant_subscriptions.sql`, `003_prospecting_organization.sql`
src/
  app/                  → Pages (`/`, `/portal`, `/login`, `/redefinir-senha`, `/dashboard`, `/admin`, `/privacidade`, `/termos`, `/cookies`, `/faq`) & `/api/v1` REST routes
  components/auth/      → `SignupConfirmCard.tsx` (post-signup email confirmation screen with 60s resend cooldown)
  components/legal/     → `LegalPageLayout.tsx`, `FaqAccordion.tsx` (LGPD legal pages & FAQ)
  components/ui/        → `Primitives.tsx`, `PasswordField.tsx`, `TurnstileWidget.tsx`, `BrandLogo.tsx`, `HelpGuideModal.tsx`, `HelpTip.tsx`, `Modal.tsx`, `ThemeProvider.tsx`, `ShareLinkPanel.tsx`
  components/public/    → `PublicCaptureView.tsx` (`?ref=CODE`), `PublicIntentCards.tsx`, `PublicBuyerFields.tsx`, `PublicCaptureSuccess.tsx`, `PublicInfoModals.tsx`, `ReferrerPortalView.tsx`, `ReferrerProfileSection.tsx`, `HowItWorksTrigger.tsx`
  components/admin/     → `AdminShell.tsx`, `AdminTopbar.tsx`, `AdminFooter.tsx`, `DashboardOverview.tsx`, `DashboardDrilldownModals.tsx`, `HelpCenterView.tsx`,
                          `ProspectingQueueSection.tsx`, `NetworkView.tsx`, `NetworkToolbar.tsx`, `NetworkFocusBar.tsx`, `NetworkListTable.tsx`, `NetworkDetailsGrid.tsx`, `NetworkTreePanel.tsx`,
                          `ArchivedPeopleModal.tsx`, `PayoutsView.tsx`, `PersonModal.tsx`, `PersonMissingDataBar.tsx`, `PersonIdentityFields.tsx`,
                          `ParentOriginPicker.tsx`, `PersonFunnelSection.tsx`, `PersonAddressFields.tsx`, `PersonSalesTab.tsx`,
                          `SettingsView.tsx`, `SettingsPresetCard.tsx`, `SettingsBonusCard.tsx`, `SettingsThemesSection.tsx`, `SettingsStructureSection.tsx`, `SettingsWhatsappSection.tsx`, `SettingsObjectivesSection.tsx`, `SettingsBackupSection.tsx`, `SubscriptionBanner.tsx`,
                          `SuperAdminView.tsx`, `SuperAdminTenantCard.tsx`, `SuperAdminExpiringBar.tsx`, `SuperAdminDetailModal.tsx`, `SuperAdminEditModal.tsx`, `ConsultantOnboardingModal.tsx`, `TodayAlertsBar.tsx`,
                          `BatchExtractorView.tsx`, `BatchListRows.tsx`, `AssistedDispatchModal.tsx`
  lib/                  → `masks.ts`, `bonus.ts`, `tree.ts`, `networkPrint.ts`, `authErrors.ts`, `constants.ts`, `referralThemes.ts`, `validators.ts`,
                          `dashboardMetrics.ts`, `subscription.ts`, `batchExtractor.ts`, `design-system.ts`, `supabase/`, `server/`
  types/                → `domain.ts` (shared TypeScript interfaces)
  styles/               → `design-system.css` (Mineral Graphite & Copper tokens, light/dark)

## Routes / Pages
GET  /                       → Public capture (`?ref=CODE` + Open Graph) or Indike entry page
GET  /portal                 → Referrer self-service portal (WhatsApp + 4-digit PIN)
GET  /login                  → Consultant login, signup & forgot-password email trigger
GET  /redefinir-senha        → Consultant password reset screen (from Supabase Auth email link)
GET  /dashboard              → Consultant admin panel (Dashboard, Network, Settings)
GET  /admin                  → Super Admin console (all tenants, annual activation, trial/suspend)
GET  /privacidade            → LGPD Privacy Policy
GET  /termos                 → Terms of Use (1-to-1 direct referral SaaS, not MMN)
GET  /cookies                → Cookie Policy (strictly necessary cookies only)
GET  /faq                    → Frequently Asked Questions (Consultants & Referrers)
GET  /api/v1/admin/tenants   → Super Admin list tenants with usage metrics
PATCH /api/v1/admin/tenants/[id] → Super Admin +1 year / +7d trial / suspend / custom notes
GET  /api/v1/public/referrer → Safe public metadata for `?ref=CODE`
POST /api/v1/public/register → Public lead/referrer capture with deduplication & 4-digit PIN
POST/PATCH /api/v1/public/portal → Referrer PIN auth, anonymized summary & self-service profile update
GET/PATCH /api/v1/tenant     → Consultant tenant auto-provisioning & White-Label settings
GET/POST /api/v1/people      → List & create participants
POST /api/v1/people/batch-contact → Mark campaign batch as contacted (anti-spam cooldown)
GET/PATCH/DELETE /api/v1/people/[id] → Edit participant, promote consultant, soft delete
GET/POST /api/v1/sales       → List & register sales (1:N) + 1x–12x installments
PATCH/DELETE /api/v1/sales/[id] → Update quota status (active/paused/cancelled/paid_off)
PATCH /api/v1/installments/[id] → Toggle paid / update due date & amount
GET/POST /api/v1/backup      → Export JSON/CSV & import JSON backup

## Key Files
PRD.md                                                 → Complete Product Requirements Document (production state & roadmap)
Planos & Treinamentos/PLANO_COMERCIAL_INDIKE.md        → Complete 30-day sales playbook, scripts, objection guide & team training manual
Planos & Treinamentos/TREINAMENTO_E_APRESENTACAO_INDIKE.md → Complete commercial sales pitch, PPT outline, video course & usability manual
Planos & Treinamentos/ROTEIRO_VIDEO_ONBOARDING_CONSULTOR.md → Full 8-10 min consultant onboarding & usability video script
Planos & Treinamentos/ROTEIRO_VIDEO_CURTO_CAPTACAO_LINK.md  → Short 40-65s pre-link teaser video scripts (WhatsApp/Reels/Status)
Planos & Treinamentos/CONSOLIDADO_ESTRATEGIAS_IAS.md   → Consolidated multi-AI growth & compliance decisions applied to Indike
Planos & Treinamentos/BRIEFING_COPYWRITING_IA.md       → Context & variables guide for external AI copywriting generation
Planos & Treinamentos/PROMPT_MESTRE_PRODUCAO_VIDEOS_FLOWCHAT.md → Reusable master video-production prompt exported for FlowChat series
Planos & Treinamentos/PROMPTS_CAPAS_GEMINI_INDIKE.md   → Gemini art-direction prompts for Indike video covers + FlowChat template
Planos & Treinamentos/BIBLIOTECA_PROMPTS_CRIATIVOS_INDIKE_ADEMICON.md → Living library of YouTube banner + 9:16 Ademicon/Indike ad prompts
Planos & Treinamentos/KIT_PUBLICACAO_YOUTUBE_INDIKE.md → Ready-to-paste YouTube titles, SEO descriptions, exact chapters, tags & pinned comments
public/brand/                → Transparent light/dark Indike logos (`indike-logo-*`, `indike-icon-*`) & Open Graph (`indike-og.png`)
src/app/icon.png             → Favicon & `apple-icon.png` (from Indike Logo perfil)
src/styles/design-system.css → All CSS design tokens (Mineral Graphite `#1C1D1F` & Copper `#A86544`)
src/lib/design-system.ts     → Typed design tokens reference
supabase/migrations/001_initial_schema.sql → Multi-tenant schema, indexes & RLS policies
.env.example                 → Required Supabase & app environment variables

## Database Tables
tenants · people · sales · bonus_installments

## Last updated: 2026-12-15
