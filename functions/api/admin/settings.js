import {
  errorMessage,
  hasSameOrigin,
  jsonResponse,
  readJson,
  requireAdmin
} from "../../_lib/admin-api.js";

export async function onRequestPut(context) {
  const unauthorized = await requireAdmin(context);
  if (unauthorized) return unauthorized;
  if (!hasSameOrigin(context.request)) {
    return jsonResponse({ error: "Origem da solicitação não autorizada." }, 403);
  }

  const settings = await readJson(context.request);
  if (
    !settings ||
    typeof settings.whatsapp !== "string" ||
    !/^55\d{10,11}$/.test(settings.whatsapp)
  ) {
    return jsonResponse({
      error: "Informe o WhatsApp com código 55, DDD e telefone."
    }, 400);
  }

  try {
    await context.env.DB.prepare(`
      INSERT INTO site_settings (setting_key, setting_value)
      VALUES ('whatsapp', ?)
      ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value
    `).bind(settings.whatsapp).run();
  } catch (error) {
    return jsonResponse({ error: errorMessage(error) }, 500);
  }

  return jsonResponse({ whatsapp: settings.whatsapp });
}
