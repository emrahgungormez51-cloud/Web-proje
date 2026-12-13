# CITY TYCOON — 3D asset manifest

All bundled models below are from Kenney's CC0 1.0 packs. They may be modified and used in commercial projects. Source library mirror: https://github.com/Hidencod/tge-assets (catalog dated 2026-12-08). Original creator/source pack URLs are retained per item.

| Project path | Model | Original pack | Original source | License | Git blob SHA |
|---|---|---|---|---|---|
| packs/city-kit-commercial/building-a.glb | Building A | City Kit Commercial | https://kenney.nl/assets/city-kit-commercial | CC0-1.0 | 351d7193acdde07877fc92ce6a7e60de092355c0 |
| packs/car-kit/taxi.glb | Taxi | Car Kit | https://kenney.nl/assets/car-kit | CC0-1.0 | 86c40f0a72018bbf4d66f108928fb9a6a7093e0d |
| packs/furniture-kit/chairmoderncushion.glb | Modern cushioned chair | Furniture Kit | https://kenney.nl/assets/furniture-kit | CC0-1.0 | a6c18d94ec17231807043b0fb18e766b020ec81e |
| packs/furniture-kit/table.glb | Table | Furniture Kit | https://kenney.nl/assets/furniture-kit | CC0-1.0 | 8add1baf8a97bd813524a441c947a9e1457f4b13 |
| packs/food-kit/cup-coffee.glb | Coffee cup | Food Kit | https://kenney.nl/assets/food-kit | CC0-1.0 | 37cff52a462ec1c843ba8abe0ac45e0e7905af50 |
| packs/nature-kit/tree-blocks.glb | Tree | Nature Kit | https://kenney.nl/assets/nature-kit | CC0-1.0 | 01f4577baefbdd948979aee6bfbc4207772bb5ed |
| packs/mini-characters/character-male-a.glb | Male character A | Mini Characters | https://kenney.nl/assets/mini-characters | CC0-1.0 | b752cc09ffe99ec901c8b731a4dc77903a96b4e7 |
| packs/city-kit-commercial/building-b.glb | Building B | City Kit Commercial | https://kenney.nl/assets/city-kit-commercial | CC0-1.0 | a71ea2a4ccdca22181b6506a194094cac60f35e2 |
| packs/city-kit-commercial/building-c.glb | Building C | City Kit Commercial | https://kenney.nl/assets/city-kit-commercial | CC0-1.0 | 25296a35058fb056e0c777fe132d3f05c877ebc3 |
| packs/city-kit-commercial/building-d.glb | Building D | City Kit Commercial | https://kenney.nl/assets/city-kit-commercial | CC0-1.0 | a2cc6e10c0b0037b08bb2bf95d849007d07df265 |
| packs/nature-kit/plant-bushdetailed.glb | Detailed bush | Nature Kit | https://kenney.nl/assets/nature-kit | CC0-1.0 | 77b9ff8e77d4b0d7a39918c5edb52629a0ea01db |
| packs/furniture-kit/chairrounded.glb | Rounded chair | Furniture Kit | https://kenney.nl/assets/furniture-kit | CC0-1.0 | f0b8e91011a1d664e4e4e40afdae8a82b3637a48 |
| packs/food-kit/cupcake.glb | Cupcake | Food Kit | https://kenney.nl/assets/food-kit | CC0-1.0 | 2cb82f36c8dee96276d0d1648cebe2432a2ba0c2 |

Credit is not required by CC0, but CITY TYCOON retains these source references for provenance. The project does not claim authorship of these models.

## Runtime character library

| Runtime module | Source | Model/license policy | Integration |
|---|---|---|---|
| `src/character-assets.js` | https://gobkit.com/api/free and https://gobkit.com/api/pick?n=16 | Rigged human GLB entries are accepted only when the live manifest marks them `rigged`; Gobkit's free library is declared CC0 1.0. No character binaries are vendored yet; they are fetched at runtime. | GLTFLoader + SkeletonUtils.clone + independent AnimationMixer per actor. A local primitive fallback remains if the catalogue or a model cannot be fetched. |

Production follow-up: vendor the selected GLB files and their CC0 license/metadata into `godot/assets/` so deployed sessions do not depend on a third-party host. The current runtime loader deliberately does not claim photorealism: the available free human pack is stylized low-poly, but it is rigged and animated.
