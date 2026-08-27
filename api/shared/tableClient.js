const { TableClient } = require("@azure/data-tables");

const TABLE_NAME = "BowlsKV";
const PARTITION_KEY = "kv";

let clientPromise = null;

// Lazily creates (and caches) a TableClient, creating the table on first use.
function getTableClient() {
  if (!clientPromise) {
    const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    if (!connectionString) {
      throw new Error(
        "AZURE_STORAGE_CONNECTION_STRING is not set. Add it under Static Web App > Configuration."
      );
    }
    clientPromise = (async () => {
      const client = TableClient.fromConnectionString(connectionString, TABLE_NAME, {
        allowInsecureConnection: false,
      });
      try {
        await client.createTable();
      } catch (e) {
        // 409 = table already exists, which is fine.
        if (e.statusCode !== 409) throw e;
      }
      return client;
    })();
  }
  return clientPromise;
}

module.exports = { getTableClient, PARTITION_KEY, TABLE_NAME };
