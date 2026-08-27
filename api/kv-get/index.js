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
    context.res = {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: { key, value: entity.value },
    };
  } catch (e) {
    if (e.statusCode === 404) {
      context.res = { status: 404, body: { error: "Not found" } };
      return;
    }
    context.log.error(e);
    context.res = { status: 500, body: { error: "Storage error" } };
  }
};
