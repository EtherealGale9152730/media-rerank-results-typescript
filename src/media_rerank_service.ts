import OpenAI from "openai";
import { z } from "zod";

const Asset = z.object({
  assetId: z.string().min(1),
  title: z.string().min(1),
  transcript: z.string().min(1),
  ingestion: z.literal("ready"),
  processing: z.literal("complete")
});

export const MediaRerankRequest = z.object({
  creatorBrief: z.string().min(1),
  assets: z.array(Asset).min(1).max(20)
});

export type MediaRerankRequest = z.infer<typeof MediaRerankRequest>;
export type RankedAsset = { assetId: string; title: string; score: number };

type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string }; metadata?: unknown };

const client = new OpenAI({ apiKey: process.env.INFRAI_API_KEY, baseURL: "https://api.infrai.cc/v1" });

export async function rerankMedia(input: unknown): Promise<RankedAsset[]> {
  const request = MediaRerankRequest.parse(input);
  const embedding = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: request.creatorBrief
  });
  const response = await fetch("https://api.infrai.cc/v1/ai/rerank", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.INFRAI_API_KEY ?? ""}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: request.creatorBrief,
      candidates: request.assets.map((asset) => `${asset.title}: ${asset.transcript}`),
      top_k: request.assets.length,
      model: "auto",
      vendor: "cohere"
    })
  });
  const envelope = await response.json() as Envelope<{ results: Array<{ index: number; relevance_score: number }> }>;
  if (!envelope.ok || !envelope.data) throw new Error(envelope.error?.message ?? "Rerank request was rejected");
  return envelope.data.results.map((result) => ({
    assetId: request.assets[result.index].assetId,
    title: request.assets[result.index].title,
    score: result.relevance_score
  }));
}

export function rankForTest(input: MediaRerankRequest): RankedAsset[] {
  const terms = new Set(input.creatorBrief.toLowerCase().split(/\s+/));
  return input.assets.map((asset) => ({
    assetId: asset.assetId,
    title: asset.title,
    score: asset.transcript.toLowerCase().split(/\s+/).filter((word) => terms.has(word)).length
  })).sort((a, b) => b.score - a.score);
}

if (import.meta.main) {
  const result = await rerankMedia({
    creatorBrief: "quiet ocean interview",
    assets: [
      { assetId: "asset-ocean", title: "Ocean interview", transcript: "A quiet ocean interview with a marine creator", ingestion: "ready", processing: "complete" },
      { assetId: "asset-city", title: "City interview", transcript: "A busy city interview with a street photographer", ingestion: "ready", processing: "complete" }
    ]
  });
  console.log(result);
}
