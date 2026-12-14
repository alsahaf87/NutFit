import { onRequestGet as __api_admin_clients_js_onRequestGet } from "/home/claude/nutfit/functions/api/admin/clients.js"
import { onRequestPost as __api_admin_clients_js_onRequestPost } from "/home/claude/nutfit/functions/api/admin/clients.js"
import { onRequestGet as __api_push_broadcast_js_onRequestGet } from "/home/claude/nutfit/functions/api/push/broadcast.js"
import { onRequestPost as __api_push_broadcast_js_onRequestPost } from "/home/claude/nutfit/functions/api/push/broadcast.js"
import { onRequestPost as __api_push_doc_js_onRequestPost } from "/home/claude/nutfit/functions/api/push/doc.js"
import { onRequestPost as __api_push_test_js_onRequestPost } from "/home/claude/nutfit/functions/api/push/test.js"
import { onRequest as __api_push_tick_js_onRequest } from "/home/claude/nutfit/functions/api/push/tick.js"
import { onRequest as __api_auth___path___js_onRequest } from "/home/claude/nutfit/functions/api/auth/[[path]].js"
import { onRequestGet as __api_chat_js_onRequestGet } from "/home/claude/nutfit/functions/api/chat.js"
import { onRequestPost as __api_chat_js_onRequestPost } from "/home/claude/nutfit/functions/api/chat.js"
import { onRequestGet as __api_ics_js_onRequestGet } from "/home/claude/nutfit/functions/api/ics.js"
import { onRequestGet as __api_inbody_js_onRequestGet } from "/home/claude/nutfit/functions/api/inbody.js"
import { onRequestPost as __api_inbody_js_onRequestPost } from "/home/claude/nutfit/functions/api/inbody.js"
import { onRequestGet as __api_labs_js_onRequestGet } from "/home/claude/nutfit/functions/api/labs.js"
import { onRequestPost as __api_labs_js_onRequestPost } from "/home/claude/nutfit/functions/api/labs.js"
import { onRequestGet as __api_plate_js_onRequestGet } from "/home/claude/nutfit/functions/api/plate.js"
import { onRequestPost as __api_plate_js_onRequestPost } from "/home/claude/nutfit/functions/api/plate.js"
import { onRequestDelete as __api_push_index_js_onRequestDelete } from "/home/claude/nutfit/functions/api/push/index.js"
import { onRequestGet as __api_push_index_js_onRequestGet } from "/home/claude/nutfit/functions/api/push/index.js"
import { onRequestPost as __api_push_index_js_onRequestPost } from "/home/claude/nutfit/functions/api/push/index.js"
import { onRequestPut as __api_push_index_js_onRequestPut } from "/home/claude/nutfit/functions/api/push/index.js"
import { onRequestGet as __api_stats_js_onRequestGet } from "/home/claude/nutfit/functions/api/stats.js"
import { onRequestGet as __api_sync_js_onRequestGet } from "/home/claude/nutfit/functions/api/sync.js"
import { onRequestPost as __api_sync_js_onRequestPost } from "/home/claude/nutfit/functions/api/sync.js"
import { onRequestGet as __api_t_js_onRequestGet } from "/home/claude/nutfit/functions/api/t.js"
import { onRequestPost as __api_t_js_onRequestPost } from "/home/claude/nutfit/functions/api/t.js"
import { onRequestGet as __api_zatoona_js_onRequestGet } from "/home/claude/nutfit/functions/api/zatoona.js"
import { onRequestGet as __supplement__id__js_onRequestGet } from "/home/claude/nutfit/functions/supplement/[id].js"
import { onRequestGet as __sitemap_supplements_xml_js_onRequestGet } from "/home/claude/nutfit/functions/sitemap-supplements.xml.js"
import { onRequest as __supplement_index_js_onRequest } from "/home/claude/nutfit/functions/supplement/index.js"
import { onRequest as ___middleware_js_onRequest } from "/home/claude/nutfit/functions/_middleware.js"

export const routes = [
    {
      routePath: "/api/admin/clients",
      mountPath: "/api/admin",
      method: "GET",
      middlewares: [],
      modules: [__api_admin_clients_js_onRequestGet],
    },
  {
      routePath: "/api/admin/clients",
      mountPath: "/api/admin",
      method: "POST",
      middlewares: [],
      modules: [__api_admin_clients_js_onRequestPost],
    },
  {
      routePath: "/api/push/broadcast",
      mountPath: "/api/push",
      method: "GET",
      middlewares: [],
      modules: [__api_push_broadcast_js_onRequestGet],
    },
  {
      routePath: "/api/push/broadcast",
      mountPath: "/api/push",
      method: "POST",
      middlewares: [],
      modules: [__api_push_broadcast_js_onRequestPost],
    },
  {
      routePath: "/api/push/doc",
      mountPath: "/api/push",
      method: "POST",
      middlewares: [],
      modules: [__api_push_doc_js_onRequestPost],
    },
  {
      routePath: "/api/push/test",
      mountPath: "/api/push",
      method: "POST",
      middlewares: [],
      modules: [__api_push_test_js_onRequestPost],
    },
  {
      routePath: "/api/push/tick",
      mountPath: "/api/push",
      method: "",
      middlewares: [],
      modules: [__api_push_tick_js_onRequest],
    },
  {
      routePath: "/api/auth/:path*",
      mountPath: "/api/auth",
      method: "",
      middlewares: [],
      modules: [__api_auth___path___js_onRequest],
    },
  {
      routePath: "/api/chat",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_chat_js_onRequestGet],
    },
  {
      routePath: "/api/chat",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_chat_js_onRequestPost],
    },
  {
      routePath: "/api/ics",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_ics_js_onRequestGet],
    },
  {
      routePath: "/api/inbody",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_inbody_js_onRequestGet],
    },
  {
      routePath: "/api/inbody",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_inbody_js_onRequestPost],
    },
  {
      routePath: "/api/labs",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_labs_js_onRequestGet],
    },
  {
      routePath: "/api/labs",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_labs_js_onRequestPost],
    },
  {
      routePath: "/api/plate",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_plate_js_onRequestGet],
    },
  {
      routePath: "/api/plate",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_plate_js_onRequestPost],
    },
  {
      routePath: "/api/push",
      mountPath: "/api/push",
      method: "DELETE",
      middlewares: [],
      modules: [__api_push_index_js_onRequestDelete],
    },
  {
      routePath: "/api/push",
      mountPath: "/api/push",
      method: "GET",
      middlewares: [],
      modules: [__api_push_index_js_onRequestGet],
    },
  {
      routePath: "/api/push",
      mountPath: "/api/push",
      method: "POST",
      middlewares: [],
      modules: [__api_push_index_js_onRequestPost],
    },
  {
      routePath: "/api/push",
      mountPath: "/api/push",
      method: "PUT",
      middlewares: [],
      modules: [__api_push_index_js_onRequestPut],
    },
  {
      routePath: "/api/stats",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_stats_js_onRequestGet],
    },
  {
      routePath: "/api/sync",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_sync_js_onRequestGet],
    },
  {
      routePath: "/api/sync",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_sync_js_onRequestPost],
    },
  {
      routePath: "/api/t",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_t_js_onRequestGet],
    },
  {
      routePath: "/api/t",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_t_js_onRequestPost],
    },
  {
      routePath: "/api/zatoona",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_zatoona_js_onRequestGet],
    },
  {
      routePath: "/supplement/:id",
      mountPath: "/supplement",
      method: "GET",
      middlewares: [],
      modules: [__supplement__id__js_onRequestGet],
    },
  {
      routePath: "/sitemap-supplements.xml",
      mountPath: "/",
      method: "GET",
      middlewares: [],
      modules: [__sitemap_supplements_xml_js_onRequestGet],
    },
  {
      routePath: "/supplement",
      mountPath: "/supplement",
      method: "",
      middlewares: [],
      modules: [__supplement_index_js_onRequest],
    },
  {
      routePath: "/",
      mountPath: "/",
      method: "",
      middlewares: [___middleware_js_onRequest],
      modules: [],
    },
  ]