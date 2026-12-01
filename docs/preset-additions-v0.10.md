# BikesExplained calculator: preset additions for v0.10

Drafted November 29, 2026, for the calculator spec change register (Appendix A). Approved by Daniel on November 30, 2026; Sections 1 to 11 change when v0.10 is drafted. It adds 20 presets and 6 catalog cassettes, so every bike category reaches at least 10 presets.

## Summary

| Category | In v0.9 | Added | After | What the additions cover |
| --- | --- | --- | --- | --- |
| Road | 11 | 3 | 14 | Ultegra race (52/36 with 11-30), SRAM Red race (48/35 with 10-33), SRAM endurance (46/33 with 10-36) |
| Gravel | 12 | 5 | 17 | SRAM mullet with 10-50 and 11-50, T-Type 10-52, SRAM wide 43/30, GRX Di2 48/31 with 11-34 |
| Mountain | 6 | 4 | 10 | SRAM Eagle Transmission (T-Type) 10-52 with 30T and 34T rings, Eagle 30T with 10-52, Deore 30T with 10-51 |
| Hybrid | 2 | 8 | 10 | Shimano CUES 9, 10 and 11-speed, SRAM Apex 12-speed, microSHIFT 11-speed, SRAM Eagle on a carbon flat-bar bike |
| **Total** | **31** | **20** | **51** | |

Checks run on November 29, 2026 (script output, not hand-checked): every sequence is ascending and unique, 5 to 13 sprockets long, and within CFG-001/CFG-002. Every front is 1 or 2 rings within 20 to 60 teeth. No new preset duplicates an existing one under PRESET-003 (same front, rear and tire).

## Selection rules used

- **Real bikes, 2024 to 2026 model years, mostly mid to high end** (about $1,400 to $14,000 list). Sources are manufacturer pages first, then retailer spec listings.
- **No gearing-only near-duplicates.** I left out bikes whose only difference from an existing preset is tire width. Examples: Canyon Endurace CF SLX 8 (50/34 with 11-34 on 30 mm), Roubaix SL8 Expert Di2 (50/34 with 11-34 on 32 mm), Diverge Expert AXS (40 with 10-46 on 45 mm). They would look identical in the dropdown.
- **1× chainring sizes are only added when a real bike uses them.** The STEP-001 stepper already lets riders move a 1× ring by 2 teeth.
- **Status** follows CAT-001: Verified means a manufacturer page or two matching retailer listings confirm the full sequence. Otherwise it is Representative.

## New catalog entries (CAT-001)

| Catalog ID | Cassette | Speeds | Sprockets | Source |
| --- | --- | --- | --- | --- |
| shimano_r8101_12_11_30 | Shimano Ultegra CS-R8101 / R8100 11-30 | 12 | 11, 12, 13, 14, 15, 16, 17, 19, 21, 24, 27, 30 | Shimano product page and dealer page (manufacturer) |
| sram_xg_12_10_33 | SRAM XG-1270 (Force) and XG-1290 (Red) 10-33 | 12 | 10, 11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 33 | SRAM model pages CS-XG-1270-E1 and CS-XG-1290-E1 |
| sram_xs_ttype_12_10_52 | SRAM Eagle Transmission (T-Type) XS-1270, XS-1275, XS-1295, XS-1297, XS-1299 10-52 | 12 | 10, 12, 14, 16, 18, 21, 24, 28, 32, 38, 44, 52 | SRAM model pages CS-XS-1270-A1, CS-XS-1295-A1, CS-XS-1299-A1; SRAM support says all Transmission cassettes share the steps |
| shimano_lg400_11_11_50 | Shimano CUES CS-LG400-11 / LG700-11 11-50 | 11 | 11, 13, 15, 17, 20, 23, 26, 30, 36, 43, 50 | Shimano exploded-view document EV-CS-LG700-11 |
| shimano_lg400_11_11_45 | Shimano CUES CS-LG400-11 / LG700-11 11-45 | 11 | 11, 13, 15, 17, 20, 23, 26, 30, 34, 39, 45 | Shimano EV-CS-LG700-11; Halfords listing |
| shimano_lg300_9_11_46 | Shimano CUES CS-LG300-9 / LG400-9 11-46 | 9 | 11, 13, 15, 17, 20, 23, 28, 36, 46 | Shimano EV-CS-LG700-11 |

Not added: Shimano XTR CS-M9200 9-45 (9, 11, 13, 15, 17, 19, 21, 24, 28, 33, 39, 45). The sequence is verified on Shimano's EV document, but no sampled bike pairs it with a stated chainring. Add it when one turns up.

### Label updates to existing catalog entries (same sequence, more models)

| Existing ID | Add to its label | Evidence |
| --- | --- | --- |
| shimano_r7100_12_11_34 | Ultegra CS-R8101 11-34 | Shimano lists the identical 11-34 sequence for R8101 |
| sram_pg1210_12_11_50 | NX Eagle PG-1230 | SRAM model page CS-PG-1230-A1 lists the identical sequence |
| sram_xg1275_12_10_50 | X01 Eagle XG-1295 10-50 | SRAM model page CS-XG-1295-A3 lists the identical sequence |
| shimano_lg300_10_11_48 | CS-LG400-10 11-48 (already named) | Shimano EV document confirms; no change needed |

## New presets (PRESET-002 additions)

The Basis column is source documentation, not user-facing text (PRESET-002). No preset claims to be a named bicycle (SETUP-003).

### Road (3)

| Setup ID | Label | Front | Rear | ISO tire | Status | Basis (model years seen) |
| --- | --- | --- | --- | --- | --- | --- |
| road-2x12-5236-r8101 | Road · 2×12 | 52/36 | Catalog shimano_r8101_12_11_30 | 28-622 | Verified | Trek Madone SLR 7 Gen 8 (2025, 2026), Ultegra Di2, 700x28. Specialized Tarmac SL8 Pro and Expert Ultegra Di2 (2026) use the same gearing on 26 mm |
| road-2x12-4835-sram1033 | Road · 2×12 | 48/35 | Catalog sram_xg_12_10_33 | 26-622 | Verified | Specialized S-Works Tarmac SL8 SRAM Red AXS (2024), XG-1290 10-33, 700x26 |
| road-2x12-4633-sram1036 | Road · 2×12 | 46/33 | Catalog sram_xg1270_12_10_36 | 32-622 | Representative | Specialized Roubaix SL8 Expert Rival AXS (2026), 700x32; Argon 18 Krypton Rival AXS, 32-622. Both list Rival XG-1250 10-36, which v0.9 records as sharing the range with XG-1270 but not individually checked (CAT-005) |

### Gravel (5)

| Setup ID | Label | Front | Rear | ISO tire | Status | Basis (model years seen) |
| --- | --- | --- | --- | --- | --- | --- |
| gravel-1x12-40-sram1050 | Gravel · 1×12 | 40 | Catalog sram_xg1275_12_10_50 | 42-622 | Verified | Specialized S-Works Diverge STR, Red AXS with Eagle XG-1295 10-50 ("mullet"), 42 mm |
| gravel-1x12-40-pg1230 | Gravel · 1×12 | 40 | Catalog sram_pg1210_12_11_50 | 42-622 | Verified | Specialized Diverge STR Expert, Rival AXS levers with NX Eagle PG-1230 11-50, 42 mm |
| gravel-1x12-42-ttype | Gravel · 1×12 | 42 | Catalog sram_xs_ttype_12_10_52 | 44-622 | Verified | Cannondale Topstone Carbon 1 Lefty AXS (2026), Rival 42T with GX Eagle AXS T-Type, 44c. The page names the T-Type derailleur, not the cassette; T-Type derailleurs take only T-Type 10-52 cassettes, so the catalog match is an inference |
| gravel-2x12-4330-sram1036 | Gravel · 2×12 | 43/30 | Catalog sram_xg1270_12_10_36 | 40-622 | Verified | Cannondale Topstone Carbon 1 RLE, Force Wide 43/30 with XG-1270 10-36, WTB Vulpine 700x40c (US spec) |
| gravel-2x12-4831-r8101 | Gravel · 2×12 | 48/31 | Catalog shimano_r7100_12_11_34 | 40-622 | Verified | Canyon Grail CF SLX 8 Di2, GRX Di2 48/31 with CS-R8101 11-34, 40 mm |

### Mountain (4)

| Setup ID | Label | Front | Rear | ISO tire | Status | Basis (model years seen) |
| --- | --- | --- | --- | --- | --- | --- |
| mtb-1x12-30-ttype | Mountain · 1×12 | 30 | Catalog sram_xs_ttype_12_10_52 | 63-622 | Verified | Trek Fuel EX 9.8 GX AXS T-Type Gen 6 (2024, 2025), GX T-Type 30T with XS-1275 10-52, 29x2.5 |
| mtb-1x12-34-ttype | Mountain · 1×12 | 34 | Catalog sram_xs_ttype_12_10_52 | 60-622 | Verified | Specialized Epic 8 Comp (2026, S1000 T-Type, XS-1270) and Epic 8 Expert (2026, GX T-Type, XS-1275), both 34T, 29x2.35 |
| mtb-1x12-30-1052 | Mountain · 1×12 | 30 | Catalog sram_xg1275_12_10_52 | 63-622 | Verified | Trek Fuel EX 9.8 GX AXS Gen 6 (2023 to 2025), GX Eagle 30T with XG-1275 10-52, 29x2.5 |
| mtb-1x12-30-1051-deore | Mountain · 1×12 | 30 | Catalog shimano_m8100_12_10_51 | 61-622 | Representative | Specialized Stumpjumper 15 Alloy (2025, 2026), Deore M6120 30T with M6100 10-51. v0.9 records M6100 as sharing the 10-51 range but not individually checked. Tire width approximate (2.3 to 2.4 in) |

### Hybrid (8)

| Setup ID | Label | Front | Rear | ISO tire | Status | Basis (model years seen) |
| --- | --- | --- | --- | --- | --- | --- |
| hybrid-1x11-40-lg400-1150 | Hybrid · 1×11 | 40 | Catalog shimano_lg400_11_11_50 | 35-622 | Verified | Cannondale Quick 1 (2026), CUES 4000 40T with CUES 11-50, 35 mm |
| hybrid-1x11-42-lg400-1150 | Hybrid · 1×11 | 42 | Catalog shimano_lg400_11_11_50 | 40-622 | Verified | Specialized Sirrus X 4.0 (2026), 42T with CS-LG400-11 11-50, 700x40 |
| hybrid-1x11-42-lg400-1145 | Hybrid · 1×11 | 42 | Catalog shimano_lg400_11_11_45 | 40-622 | Verified | Giant FastRoad AR 1 (2026), FSA 42T with CS-LG400-11 11-45, 40 mm |
| hybrid-1x10-42-lg-1148 | Hybrid · 1×10 | 42 | Catalog shimano_lg300_10_11_48 | 40-622 | Verified | Giant FastRoad AR Advanced 2 (2025, 2027), 42T with CS-LG400-10 11-48, 700x40c; Trek FX Sport 4 (CUES), 42T with LG300 11-48 |
| hybrid-1x12-42-apex1144 | Hybrid · 1×12 | 42 | Catalog sram_pg1231_12_11_44 | 40-622 | Verified | Giant FastRoad AR Advanced 1 (2025), SRAM Apex 1 42T, 700x40c. Giant lists "SRAM Apex, 11x44"; the 12-speed Apex 11-44 is PG-1231, so the catalog match is an inference |
| hybrid-1x11-42-ms1142 | Hybrid · 1×11 | 42 | Embedded 11, 13, 15, 17, 19, 21, 24, 28, 32, 36, 42 | 40-622 | Representative | Trek FX Sport SL 5 (2026), Prowheel 42T with microSHIFT XLE CS-H113 11-42, 40 mm. Only one retailer listing gave the full sequence |
| hybrid-1x12-46-pg1230 | Hybrid · 1×12 | 46 | Catalog sram_pg1210_12_11_50 | 30-622 | Verified | Canyon Roadlite CF 8, SAMOX 46T with NX Eagle PG-1230 11-50, Schwalbe G-One Speed 30 mm (outlet listing; model year not shown) |
| hybrid-1x9-40-lg300-1146 | Hybrid · 1×9 | 40 | Catalog shimano_lg300_9_11_46 | 35-622 | Verified | Trek FX 2 Gen 4 (2026), 40T with LINKGLIDE LG300 11-46 9-speed, 700x35 |

## Issues found along the way

1. **Two different SRAM 10-52 cassettes.** The v0.9 preset mtb-1x12-32-1052 uses the older Eagle XG-1275 sequence (…32, 36, 42, 52). SRAM's current Eagle Transmission (T-Type) cassettes use …32, 38, 44, 52. Most new SRAM mountain bikes ship with T-Type, so a rider who picks "10-52" today probably has the T-Type steps. Both are now in the catalog; the chooser should show the cassette model name so riders can tell them apart (SETUP-003).
2. **Existing near-duplicate.** gravel-2x10-4630-hg500 (40 mm) and gravel-2x10-4630-hg500-38 (38 mm) have the same gearing and differ only in tire. Consider removing the 38 mm one.
3. **Unverified Rival and Deore sequences.** Two new presets inherit v0.9's open checks: SRAM Rival XG-1250 10-36 and Shimano Deore M6100 10-51. Checking SRAM's and Shimano's pages for those two models would turn both presets Verified. That check is part of decision D6 before public launch.
4. **XT M8200.** Several 2026 bikes (Epic 8 Expert Di2, Stumpjumper 15 EVO Expert Di2) list the new XT CS-M8200 10-51. I didn't confirm its sequence. The XTR M9200 10-51 matches the existing M8100 entry, so M8200 probably does too [inference].

## Sources

- Shimano CS-R8101 product page: https://bike.shimano.com/en-AU/product/component/grx-12-speed/CS-R8101-12.html
- Shimano EV-CS-LG700-11 (CUES sequences): https://si.shimano.com/pl/pdfs/ev/CS-LG700-11-4937/EV-CS-LG700-11-4937.pdf
- Shimano EV-CS-M9200-12 (XTR sequences): https://si.shimano.com/ru/pdfs/ev/CS-M9200-12-5073/EV-CS-M9200-12-5073.pdf
- SRAM XG-1270-E1: https://www.sram.com/sram/models/CS-XG-1270-E1
- SRAM XG-1290-E1: https://www.sram.com/en/sram/models/cs-xg-1290-e1
- SRAM XS-1270-A1: https://www.sram.com/en/sram/models/cs-xs-1270-a1
- SRAM XS-1295-A1: https://www.sram.com/en/sram/models/cs-xs-1295-a1
- SRAM PG-1230-A1: https://www.sram.com/en/sram/models/cs-pg-1230-a1
- SRAM XG-1295-A3: https://www.sram.com/en/sram/models/cs-xg-1295-a3
- microSHIFT CS-H113 11-42 sequence (retailer): https://aio.lv/en/product--microshift-msh-cs-h113-11-42--11853251
- Trek Madone SLR 7 Gen 8: https://www.trekbikes.com/us/en_US/pre-owned-bikes/pre-owned-road-bikes/madone-slr-7-gen-8--2025-x-large/p/54259
- Specialized S-Works Tarmac SL8 SRAM Red: https://specialized.com/ba/en/s-works-tarmac-sl8-sram-red-etap-axs/p/216959
- Specialized Roubaix SL8 Expert (Rival): https://specialized.com/cy/en/roubaix-sl8-expert/p/4221821
- Argon 18 Krypton Rival AXS: https://www.argon18.com/en-us/bikes/all-road/krypton/sram-rival-axs-2
- Specialized S-Works Diverge STR: https://specialized.com/ee/en/s-works-diverge-str/p/200576
- Specialized Diverge STR Expert: https://www.specialized.com/gb/en/diverge-str-expert/p/221357
- Cannondale Topstone Carbon 1 Lefty AXS: https://www.cannondale.com/en-eu/bikes/road/gravel/topstone-carbon/topstone-carbon-1-lefty-axs
- Cannondale Topstone Carbon 1 RLE: https://www.cannondale.com/en-eu/bikes/road/gravel/topstone-carbon/topstone-carbon-1-rle and https://www.cannondale.com/en-ch/bikes/road/gravel/topstone-carbon/topstone-carbon-1-rle
- Canyon Grail CF SLX 8 Di2: https://www.canyon.com/en-lt/gravel-bikes/race/grail/cf-slx/grail-cf-slx-8-di2/4474.html
- Trek Fuel EX 9.8 GX AXS T-Type Gen 6: https://bikemart.com/product/trek-fuel-ex-9.8-gx-axs-t-type-gen-6-557335-1.htm
- Trek Fuel EX 9.8 GX AXS Gen 6: https://trekbikes.com/ca/fr_CA/v%C3%A9los/vtt/vtt-trail/fuel-ex/fuel-ex-9-8-gx-axs-5e-g%C3%A9n-/p/35193
- Specialized Epic 8 Comp: https://www.specialized.com/epic-8-comp/p/4221499
- Specialized Epic 8 Expert: https://www.specialized.com/br/en/epic-8-expert/p/226322
- Specialized Stumpjumper 15 Alloy: https://specialized.com/stumpjumper-15-alloy/p/4276239
- Cannondale Quick 1: https://99spokes.com/en-GB/bikes/cannondale/2026/quick-1 and https://www.cannondale.com/en/bikes/active/fitness/quick/quick-1
- Specialized Sirrus X 4.0: https://www.specialized.com/sirrus-x-40/p/4222059
- Giant FastRoad AR 1 (2026): https://cyclesense.co.uk/m73b0s718p28800/Giant-Fastroad-AR-1-2026
- Giant FastRoad AR Advanced 1 (2025): https://www.giant-bicycles.com/ba/fastroad-ar-advanced-1-2025
- Giant FastRoad AR Advanced 2: https://www.giant-bicycles.com/ba/fastroad-ar-advanced-2-2025
- Trek FX Sport 4 (CUES): https://trekbikes.com/ie/en_IE/bikes/hybrid-bikes/fitness-bikes/fx/fx-sport-4/p/40822
- Trek FX Sport SL 5 (2026): https://www.tour-magazin.de/en/brands/trek/model/fx-sport-sl-5-69c2845b14a2690c039bccb6/
- Canyon Roadlite CF 8: https://www.canyon.com/en-ae/roadlite-cf-8/3294.html
- Trek FX 2 Gen 4 (2026): https://www.bikemart.com/collections/trek/products/2026-fx-2-stepover-gen-4-hybrid-bike
