# Provenance — actual upstream renderer port

Harness Map 0.3 embeds the actual SVG renderer from [alexeyw/lot-map](https://github.com/alexeyw/lot-map), version0.14.2, pinned commit `0e831203adf3d3c9625d8e76d070ca077755ccd3`.

Copyright (c)2026 Aleksei Volodin. MIT permission and warranty notice reproduced in vendor/lot-map/LICENSE and shipped with this bundle. This is an unofficial DSH adapter, not endorsed by the original author.

## Reused code

- vendor/lot-map/draw.ts: original drawing implementation, geometry, clipped spokes, pulse tails, landing ripple, station halo/clocks, trail fade, core breathing and context ring.
- vendor/lot-map/palette.ts: original palettes and auto-theme helpers.
- vendor/lot-map/feed.ts: original foldRows grouping/retention logic ported to feed.js; Claude task result parsing is not used. Native React feed uses the same compact columns/status layout, bounded16 rows and +N grouping.
- vendor/lot-map/setup.ts: original station/icon definitions; only the station section is included in runtime.
- Two pure classify helpers (formatTokens, shortModel) reproduced in build script from pinned upstream classify.ts.
- vendor/lot-map/manifest.json records source URLs and SHA256 hashes. No runtime download.

## Adaptations

scripts/build-renderer.cjs strips TypeScript/import/export declarations and isolates the renderer in createLotRenderer. Three additive silentStart/silentEnd guards suppress start beams/flights and result flights on hydrated baseline, without falsifying running elapsed timestamps. Raw upstream files remain unchanged. renderer.generated.js is embedded verbatim into client.js by scripts/integrate-live.cjs.

lot-adapter.js maps reduced DSH events to Board: network→web, success→ok, error→err, running→run; unknown/cancelled entries stay in native live rows but are omitted from original four-status map rather than fabricated as successes/refusals. New event presentation timestamps compensate bounded push latency, remain phase-stable across redraws, and never alter Host rows. Initial history doesn't replay.

Version0.3.1 adds explicit live-focus adaptations in scripts/live-focus.cjs: ambient waiting trail every2.6s only for observed running stations, bounded one lane per station, chronological trail hold3s/fade2s, stable keyed event groups. live-svg.js reconciles SVG nodes in place, preserves indefinite SMIL phases and offsets new animations to existing SVG time. These are local enhancements, not claimed as unchanged upstream behavior.

The original classifier, Claude plugin registration/runtime, font tables, terminal/raster/PNG adapters and assets are not included. DSH uses native Host projection and Client right-panel registration. No iframe, standalone HTML, server or DSH core/frontend modification.

Upstream supports model-switch/answer rings and subagent satellites, but this adapter does not currently provide their exact source fields; those effects are not claimed. Native live rows retain retry/file/current statuses. Version0.4.0 adds user-authorized bounded human prompt previews and expandable row metadata; no claim of a full lossless Trajectory viewer. Footer attribution is removed from compact UI at user request; MIT LICENSE and provenance remain shipped. Theme colors use DSH CSS tokens rather than auto OS theme. Context is estimated DSH occupancy, not task progress. Error badges are derived from retained rows since latest retained human message, not complete session fault counts.
