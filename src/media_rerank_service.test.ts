import test from "node:test";
import assert from "node:assert/strict";
import { rankForTest } from "./media_rerank_service.ts";

test("creator brief puts the matching processed asset first", () => {
  const result = rankForTest({
    creatorBrief: "quiet ocean interview",
    assets: [
      { assetId: "city", title: "City interview", transcript: "busy city interview", ingestion: "ready", processing: "complete" },
      { assetId: "ocean", title: "Ocean interview", transcript: "quiet ocean interview", ingestion: "ready", processing: "complete" }
    ]
  });
  assert.equal(result[0].assetId, "ocean");
});
