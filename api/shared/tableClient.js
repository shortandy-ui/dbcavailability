const { TableClient } = require("@azure/data-tables");

const TABLE_NAME = "BowlsKV";
const PARTITION_KEY = "kv";
// A Table Storage text property holds at most 64 KB (32,768 characters), and a
// whole entity at most 1 MB, so values are split into 30,000-character pieces.
const CHUNK_SIZE = 30000;
const MAX_VALUE_LENGTH = 450000;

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

module.exports = { getTableClient, PARTITION_KEY, TABLE_NAME, CHUNK_SIZE, MAX_VALUE_LENGTH };
