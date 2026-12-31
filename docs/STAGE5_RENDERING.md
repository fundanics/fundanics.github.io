# Stage 5 rendering implementation on the canonical site

This Stage 5 port is based on the current `fundanics/fundanics.github.io` main homepage as of 31 December 2026. It deliberately preserves the more recent dark/light theme controls, procedural feathered songbird, device profile, homepage layout, accessibility changes, research reader, forms and Stage 1–4 backup/security work.

## PBR maps

`assets/textures/` contains original procedural SVG assets for aged oak, fired brick, limestone mortar, leather and archival paper. Each material has three maps: base colour, tangent-space normal and roughness. Base-colour maps are assigned `SRGBColorSpace`; normal and roughness maps use `NoColorSpace`. SVGs are local and repeatable; per-book labels, per-page printed content and the bird's plumage maps are preserved.

## Environment lighting

`fundanics-archive-interior.hdr` is a locally generated Radiance RGBE source. The client decodes its scanlines to a floating-point `DataTexture`, creates a PMREM environment with Three.js r160, then disposes the temporary decoder texture and PMREM generator. If the HDR cannot be loaded, a small procedural environment fallback is applied.

## Security and dependencies

Three.js remains pinned to the repository's local r160 module. The homepage does not fall back to a remote Three.js CDN or external HDR/texture server. No external model or third-party stock texture was added. The existing procedural bird is retained because no licensed GLB was supplied.

## Validation boundaries

`python3 tools/stage5_rendering_audit.py` performs source and file-integrity checks. It does not render WebGL, measure FPS, inspect GPU memory or certify visual fidelity. These require browser-based visual regression tests on representative hardware.
