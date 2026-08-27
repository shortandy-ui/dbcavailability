const { getTableClient, PARTITION_KEY } = require("../shared/tableClient");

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

  try {
    const client = await getTableClient();
    await client.upsertEntity(
      { partitionKey: PARTITION_KEY, rowKey: key, value },
      "Replace"
    );
    context.res = {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: { key, value },
    };
  } catch (e) {
    context.log.error(e);
    context.res = { status: 500, body: { error: "Storage error" } };
  }
};
