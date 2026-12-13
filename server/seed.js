import { uri } from "./config.js";
import { connect } from "./store.js";
import { examples } from "./samples.js";

const db = await connect(uri);
try {
  // Fixed example IDs and insert-only upserts make repeated runs safe.
  const writes = examples().map((item) => ({
    updateOne: {
      filter: { _id: item._id },
      update: { $setOnInsert: item },
      upsert: true,
    },
  }));
  const result = await db.collection.bulkWrite(writes);
  console.log(
    "Added " +
      result.upsertedCount +
      " sample incidents. Existing records unchanged.",
  );
} finally {
  await db.close();
}
