const { getTableClient, PARTITION_KEY, CHUNK_SIZE, MAX_VALUE_LENGTH } = require("../shared/tableClient");

module.exports = async function (context, req) {
  const key = context.bindingData.key;
  if (!key) {
    context.res = { status: 400, body: { error: "Missing key" } };
    return;
  }

  const value = req.body && req.body.value;
  if (typeof value !== "string") {
    context.res = { status: 400, body: { error: "Body must be { value: string }" } };
    return;
  }
  if (value.length > MAX_VALUE_LENGTH) {
    context.res = { status: 413, body: { error: "Value too large" } };
    return;
  }

  // Azure Table Storage limits a single text property to 64 KB, so long values
  // (e.g. a season's availability, or a backup) are split across value, value1,
  // value2, ... and joined back together by kv-get.
  const entity = { partitionKey: PARTITION_KEY, rowKey: key, value: value.slice(0, CHUNK_SIZE) };
  let chunks = 1;
  for (let i = CHUNK_SIZE; i < value.length; i += CHUNK_SIZE) {
    entity["value" + chunks] = value.slice(i, i + CHUNK_SIZE);
    chunks++;
  }
  entity.chunks = chunks;

  try {
    const client = await getTableClient();
    // "Replace" removes any leftover chunks from a previous, longer value.
    await client.upsertEntity(entity, "Replace");
    context.res = {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: { key, ok: true },
    };
  } catch (e) {
    context.log.error(e);
    const notConfigured = !process.env.AZURE_STORAGE_CONNECTION_STRING;
    context.res = {
      status: notConfigured ? 503 : 500,
      headers: { "Content-Type": "application/json" },
      body: { error: notConfigured ? "Storage not configured: AZURE_STORAGE_CONNECTION_STRING is not set" : "Storage error: " + (e.code || e.statusCode || e.message || "unknown") },
    };
  }
};
