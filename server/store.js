import { MongoClient } from "mongodb";

export async function connect(uri) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const collection = client.db().collection("incidents");
    await collection.createIndex({ updatedAt: -1, _id: 1 });
    return {
      collection,
      store: mongoStore(collection),
      close: () => client.close(),
    };
  } catch (error) {
    await client.close();
    throw error;
  }
}

export function mongoStore(collection) {
  return {
    kind: "mongodb",
    list: () => collection.find({}).sort({ updatedAt: -1, _id: 1 }).toArray(),
    get: (id) => collection.findOne({ _id: id }),
    insert: async (item) => {
      await collection.insertOne(item);
    },
    async replace(item, version) {
      // Compare and swap in one document write. Two simultaneous edits cannot both succeed.
      const result = await collection.replaceOne(
        { _id: item._id, version },
        item,
      );
      return result.matchedCount === 1;
    },
  };
}

// Explicitly selected for demos and fast tests. Connection failure never falls back here.
export function memoryStore(items = []) {
  const rows = new Map(items.map((item) => [item._id, item]));
  return {
    kind: "demo",
    list: async () =>
      [...rows.values()].sort(
        (a, b) => b.updatedAt - a.updatedAt || a._id.localeCompare(b._id),
      ),
    get: async (id) => rows.get(id),
    async insert(item) {
      if (rows.has(item._id))
        throw Object.assign(new Error("Duplicate"), { code: 11000 });
      rows.set(item._id, item);
    },
    async replace(item, version) {
      if (rows.get(item._id)?.version !== version) return false;
      rows.set(item._id, item);
      return true;
    },
  };
}
