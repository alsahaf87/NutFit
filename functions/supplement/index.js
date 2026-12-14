export function onRequest({ request }) { return Response.redirect(new URL('/supplements', request.url).toString(), 301); }
