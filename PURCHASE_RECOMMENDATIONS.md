# Apeverse Desktop: purchase recommendations (for the owner's approval)

**Nothing here has been downloaded, claimed or bought.** Free items still need the owner's Epic / Fab sign-in and licence acceptance.

Prices are typical November 2026 ranges. Fab prices change and go on sale, so confirm each listing (price, licence, UE 5.8 support, Nanite / LOD details, poly counts) before approving.

## Part 1: free first

### Do now (all free, sign-in required)

| # | What | Where | Why for Apeverse | Licence | Size / caution |
|---|---|---|---|---|---|
| F1 | **Quixel Megascans**: full library, free since November 2026 | fab.com, search "Megascans" (sign in with the same Epic account as any old Quixel account) | Chiang Mai textures: weathered plaster, teak, terracotta roof tiles, old-city brick (Tha Phae Gate, moat wall), wet asphalt, street grime decals, tropical plants | Fab Standard License (any engine) | Claim only what B6 needs; each 3D asset is 50–500 MB at full quality. Download at "Medium" for the laptop. |
| F2 | **Fab free monthly** content | fab.com → "Limited-time free" | Often whole environment kits; free while the offer lasts | per listing | Check monthly; claiming is free and permanent |
| F3 | **Vehicle template** (SportsCar) | built into UE 5.8 (template) | Chaos car for B3 today | UE EULA | Step 8 in `BUILD_INSTRUCTIONS.md` |
| F4 | **Game Animation Sample** (motion matching) | Fab / Epic samples (free) | Natural walking, running and turning for the ape and hero NPCs (Milestone C) | UE EULA | ~10+ GB project; migrate only what is needed |
| F5 | **Megaplants** | Fab (free, UE 5.7+) | Banyan / tropical trees, bougainvillea over the hostel facade | Epic / Fab | Nanite-heavy; test against the Laptop preset |
| F6 | **Lyra Starter Game** | Fab / Epic samples (free) | Reference for game framework, UI, inventory and input patterns; **not** for its art style | UE EULA | Reference only; ~5 GB |
| F7 | **City Sample** | Fab / Epic samples (free) | Reference for traffic (Mass), crowds and World Partition at scale | UE EULA | **~100 GB, too heavy for the laptop and its free disk.** Open it only on a desktop or cloud machine; do not migrate its buildings (wrong style, huge) |
| F8 | **CC0 kits**: Poly Haven, ambientCG, Kenney, Quaternius | their sites | Props, HDRIs, materials, audio | CC0 | Already the browser game's sources |

### Free tools

- **Blender** (GPL), for the ape character, tuk-tuk and scooter, and kit-bashing.
- **Visual Studio Community 2022** (free for individuals).
- **Intel graphics driver** update.

## Part 2: paid shopping list, prioritised

Total if everything were approved: **≈ $250–600**. Hardware is in section C. Approve item by item; each line says what it unblocks.

### A. Needed for a convincing Milestone B slice

| Pri | Item (Fab search terms) | Typical price | Unblocks | Free alternative |
|---|---|---|---|---|
| P1 | **Southeast Asian / Thai street or shophouse modular kit**: 2–4 storey shophouses, awnings, signage frames, roller shutters, balconies, power poles and cables | **$40–150** | The look of Moon Muang Road and the soi behind the hostel (B6). The single biggest visual gain. | Megascans plaster + Blender-built modular facades (slower: about 2–3 weeks of art) |
| P2 | **Asian street props pack**: food carts, plastic stools, scooters parked, signs, water tanks, AC units, shrines | **$20–60** | Street life density (B6) | Quaternius market stand + Kenney props (lower fidelity) |
| P3 | **Tuk-tuk + scooter vehicle models (rigged or riggable)** | **$20–80** | Iconic Chiang Mai traffic; Chaos-ready if they come with wheel bones | Model in Blender (1–2 weeks) |

### B. Strongly recommended for Milestones C–F

| Pri | Item | Typical price | Unblocks | Free alternative |
|---|---|---|---|---|
| P4 | **Stylised primate / ape base character** (rigged to the UE skeleton) or a **commission** from a character artist | $50–150 on Fab; **$300–1,500** commissioned | The playable ape (Milestone C) | Sculpt in Blender from the browser's SDF ape (long) |
| P5 | **Ambience / city soundscape pack** (SE Asian streets, markets, rain, tuk-tuks) | $20–60 | Audio realism (D/F) | Freesound CC0 (patchy) |
| P6 | **Night market / neon signage kit** | $20–50 | Night Bazaar (D) | Emissive decals made in-house |
| P7 | **Interiors kit**: hostel dorm, café, bar | $30–100 | Enterable venues (D/E) | Kenney furniture (low-poly) |

### C. Hardware / cloud (the big decision; see `PERFORMANCE_REPORT.md` §3)

| Pri | Option | Price | When |
|---|---|---|---|
| H1 | **Desktop with RTX 5070 Ti 16 GB, 32 GB RAM, 2 TB NVMe** | **≈ $1,700–2,500** one-off | Before the B6 art pass: the laptop cannot show High / Ultra / Cinematic |
| H2 | Shadow PC "Neo" cloud PC (RTX 4060-class) | ≈ $38 / month (check shadow.tech) | Try High settings before buying H1 |
| H3 | AWS G5 / G6 on demand | ≈ $1–2.5 / hour + storage | Burst packaging or cinematic renders only |

### Not recommended

- Big "complete city" packs in Western / US styles: the wrong architecture for the worlds, and huge downloads.
- Any asset built on other games' or brands' IP.
- Marketplace "AI-generated" packs without clear provenance: licence risk.
- Subscriptions other than H2 (H2 only with explicit approval).

## Decisions needed from the owner

1. Install the toolchain (`BUILD_INSTRUCTIONS.md`, steps 0–5).
2. Claim the free items F1–F5 on the owner's account.
3. Approve, edit or reject P1–P3 (≈ $80–290).
4. Choose a hardware path (H1, H2 or "laptop only for now").
5. Confirm the permissions for the real venue names and the Giant Hostel photos (`ASSET_REGISTER.md` §1) before any public build.
