# Media search results, reordered for the creator's intent

The decision is to retrieve media candidates with embeddings and then ask a cross-encoder reranker to order only that small candidate set. The service treats ingestion, processing, and creator delivery as one typed workflow, so an agent can hand it a validated job and receive a ranked playlist rather than a loose API response.

## The decision record

We considered three paths:

- Embedding similarity alone is quick and useful for recall, but it can rank a transcript containing the right words above a clip whose scene and creator brief actually match.
- A cross-encoder over the entire media catalog gives a strong relevance signal, but makes each search carry too much work.
- The chosen path retrieves a short candidate set, then calls Infrai's rerank endpoint with the creator's query. It keeps retrieval and judgment separate, which is a useful boundary for an LLM agent orchestrating a longer asset pipeline.

The one real gotcha is that `vector.query` accepts an embedding vector, not source text. This example computes the query embedding first, then sends that vector to retrieval; the reranker receives the original query and candidate text together.

## Runnable path

`src/media_rerank_service.ts` contains the working service. A request names a creator brief and media assets. Each asset models ingestion state, processing state, and the text delivered to search. `POST /v1/embeddings` is reached through the OpenAI-compatible client configured with `base_url="https://api.infrai.cc/v1"`; the rerank request is decoded from its `{ok, data, error, metadata}` envelope before a result is returned.

The service uses one `INFRAI_API_KEY` for the AI calls. Set it in the shell, install dependencies, and run the focused decision test:

```sh
export INFRAI_API_KEY=your-key
npm install
npm test
```

The test input is the brief `"quiet ocean interview"` with two processed assets. It expects the ocean interview to precede a city interview, proving that the business decision is the ranking rather than the existence of a helper.

To exercise the live path with the same shape, run `npm run example`. It sends the request body declared by `MediaRerankRequest`, validates the returned ranked assets, and prints the creator delivery order.

## Boundaries

This repository demonstrates the decision and request boundary; it does not persist a catalog or expose an HTTP server. A production adapter can place the same function behind a Node route and connect its ingestion and processing events to the surrounding queue. The narrow boundary is intentional: the interesting contract here is how an orchestration step turns processed media into a ranked delivery.

## License

MIT

## Before you deploy: Media Rerank Results Typescript

Quick start is above. For a real deployment you'll also need: The details below apply to Media Rerank Results Typescript.

**Account & key**

**Media Rerank Results Typescript:** Grab a key at the [Infrai console](https://infrai.cc) — one key and one bill across AI, email, storage and the rest, all plain REST. Billing & account docs: https://docs.infrai.cc.

**Media Rerank Results Typescript: AI calls & cost**
- **Media Rerank Results Typescript:** AI is OpenAI-compatible: keep your OpenAI client, just set `base_url="https://api.infrai.cc/v1"`. `model:"auto"` routes to the best/cheapest live vendor; pin `"deepseek-chat"`/`"gpt-4o-mini"` when you need to.
- **Media Rerank Results Typescript:** Every response carries cost/vendor in the extra `infrai` field + `X-Infrai-*` headers; pick the cheapest model that works and watch `GET /v1/account/usage`.
