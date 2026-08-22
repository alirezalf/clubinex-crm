/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accounting from "../accounting.js";
import type * as activities from "../activities.js";
import type * as admin from "../admin.js";
import type * as advancedSales from "../advancedSales.js";
import type * as advancedService from "../advancedService.js";
import type * as ai from "../ai.js";
import type * as auth from "../auth.js";
import type * as auth_emailOtp from "../auth/emailOtp.js";
import type * as bookings from "../bookings.js";
import type * as campaigns from "../campaigns.js";
import type * as chat from "../chat.js";
import type * as comments from "../comments.js";
import type * as contacts from "../contacts.js";
import type * as crm from "../crm.js";
import type * as crmSeed from "../crmSeed.js";
import type * as crons from "../crons.js";
import type * as dashboards from "../dashboards.js";
import type * as demo from "../demo.js";
import type * as duplicates from "../duplicates.js";
import type * as finance from "../finance.js";
import type * as helpers from "../helpers.js";
import type * as http from "../http.js";
import type * as inAppNotifications from "../inAppNotifications.js";
import type * as integrations from "../integrations.js";
import type * as marketing from "../marketing.js";
import type * as messages from "../messages.js";
import type * as notifications from "../notifications.js";
import type * as orders from "../orders.js";
import type * as payments from "../payments.js";
import type * as posts from "../posts.js";
import type * as productivity from "../productivity.js";
import type * as products from "../products.js";
import type * as sales from "../sales.js";
import type * as security from "../security.js";
import type * as seed from "../seed.js";
import type * as settings from "../settings.js";
import type * as slides from "../slides.js";
import type * as support from "../support.js";
import type * as supportAI from "../supportAI.js";
import type * as telephony from "../telephony.js";
import type * as tickets from "../tickets.js";
import type * as users from "../users.js";
import type * as workflows from "../workflows.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accounting: typeof accounting;
  activities: typeof activities;
  admin: typeof admin;
  advancedSales: typeof advancedSales;
  advancedService: typeof advancedService;
  ai: typeof ai;
  auth: typeof auth;
  "auth/emailOtp": typeof auth_emailOtp;
  bookings: typeof bookings;
  campaigns: typeof campaigns;
  chat: typeof chat;
  comments: typeof comments;
  contacts: typeof contacts;
  crm: typeof crm;
  crmSeed: typeof crmSeed;
  crons: typeof crons;
  dashboards: typeof dashboards;
  demo: typeof demo;
  duplicates: typeof duplicates;
  finance: typeof finance;
  helpers: typeof helpers;
  http: typeof http;
  inAppNotifications: typeof inAppNotifications;
  integrations: typeof integrations;
  marketing: typeof marketing;
  messages: typeof messages;
  notifications: typeof notifications;
  orders: typeof orders;
  payments: typeof payments;
  posts: typeof posts;
  productivity: typeof productivity;
  products: typeof products;
  sales: typeof sales;
  security: typeof security;
  seed: typeof seed;
  settings: typeof settings;
  slides: typeof slides;
  support: typeof support;
  supportAI: typeof supportAI;
  telephony: typeof telephony;
  tickets: typeof tickets;
  users: typeof users;
  workflows: typeof workflows;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
