const { getTableClient, PARTITION_KEY } = require("../shared/tableClient");

module.exports = async function (context, req) {
  const key = context.bindingData.key;
  if (!key) {
    context.res = { status: 400, body: { error: "Missing key" } };
    return;
  }

  try {
    const client = await getTableClient();
    const entity = await client.getEntity(PARTITION_KEY, key);
    // Long values are stored in pieces (see kv-set); join them back together.
    let value = entity.value || "";
    const chunks = Number(entity.chunks) || 1;
    for (let i = 1; i < chunks; i++) value += entity["value" + i] || "";
    context.res = {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: { key, value },
    };
  } catch (e) {
    if (e.statusCode === 404) {
      context.res = { status: 404, body: { error: "Not found" } };
      return;
    }
    context.log.error(e);
    const notConfigured = !process.env.AZURE_STORAGE_CONNECTION_STRING;
    context.res = {
      status: notConfigured ? 503 : 500,
      headers: { "Content-Type": "application/json" },
      body: { error: notConfigured ? "Storage not configured: AZURE_STORAGE_CONNECTION_STRING is not set" : "Storage error: " + (e.code || e.statusCode || e.message || "unknown") },
    };
  }
};
