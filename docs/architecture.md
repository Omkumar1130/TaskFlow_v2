# TaskFlow Architecture Reference

## Overview
TaskFlow is a production-grade project management application designed with a domain-driven modular structure on the backend and atomic feature slices on the frontend.

## Core Pillars
1. **Domain-Driven Modular Backend**:
   - Feature folders (`modules/auth`, `modules/tasks`, etc.) isolate HTTP controllers, validation, services, and MySQL repository logic.
   - 3-tier separation: `controller -> service -> repository`.
2. **Resilience & Security**:
   - JWT access tokens (short-lived, 15m) + refresh tokens (7d, stored in database with revocation support).
   - Rate limiting via `express-rate-limit`.
   - Security headers with `helmet`.
   - Strict request body validation via `express-validator`.
   - Idempotent request tracing with `X-Request-Id`.
3. **Frontend Architecture**:
   - React 18 + Vite with custom Vanilla CSS design system (tokens, themes, animations).
   - React Router v6 protected layout routes.
   - Axios client with automatic silent JWT refresh interceptor.
