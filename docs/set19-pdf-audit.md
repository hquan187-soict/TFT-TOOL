# Set 19 PDF audit

The reference is the 52-page MetaTFT printout captured on 1 December 2026 at 20:43 Vietnam time. All pages had a usable text layer. The audit extracted positioned text and used the rendered cards and embedded images to resolve duplicate labels, two-column carryovers, and page breaks.

| Pages | Coverage | Result |
| --- | --- | --- |
| 1–2 | Set overview | Four 7-cost units and 32 unlocks reconcile with the roster. |
| 3–23 | 94 champion cards | All starting and maximum mana pairs matched. Corrected 28 ability records. The printout shows the Ability tab and leaves HP, AD, attack speed, Armor, MR, and range behind the Stats tab. |
| 3–23 | Unlocks | Removed obsolete flags for Nasus, Renata Glasc, Galio, and Syndra. Updated 22 bilingual conditions. |
| 23–28 | Traits | Reconciled 11 trait records, including Jazz, Hyperpop, Choreographer, Trickshot, and Pentakill. |
| 28–51 | Augments | Reconciled the 357 catalog IDs to the available printout and filled 125 empty image references. Added 119 tightly cropped transparent PNGs and reused six existing icons for previously empty rows. |
| 51–52 | Cosmetics and footer | Reviewed for scope. The equipment catalog has no section in this PDF. |

## Source differences and follow-up

- Mordekaiser uses 9 distinct Pentakill star levels from PDF page 6. Riot's 17 November overview has 10. Tibbers' two-star Annie with one equipped item agrees across both sources. [Riot Set 19 overview](https://teamfighttactics.leagueoflegends.com/en-us/news/media/tft-set-19-prismatic-tour-overview/)
- A few trait effects have unexplained zeroes in the PDF's lowest breakpoint, including Encore, Hitmaker, Arcanist, and Pentakill. Known values were retained for those fields. The Cheat Code II/III and Booster Box descriptions disagree on round versus stage timing. The existing stage wording was retained until the game-data export can resolve it. Pyramid Scheme Level 7 retains its existing 1 gold because that number is missing in the PDF text.
- Sixteen unmatched PDF cards remain pending canonical identity or availability checks. Examples include Accelerating Engine, the two Cognitive Tax entries, Crucial Growth variants, and the two Bronze-tier synergy entries. Some cards may be alternate or inactive versions. No catalog IDs were inferred from Vietnamese titles alone.
- Riot documents a new square portrait field at `image.icon` in the TFT Unreal champion export, with identifiers such as `DA_19_Ahri`. The 19.1.0 champion JSON and example portrait returned HTTP 403. The newest accessible legacy manifest, 16.23.1, returned 344 champions and no TFT19 or DA_19 identifiers. Current unit portraits therefore still need an official Set 19 source or the planned local files. [Riot TFT Data Dragon documentation](https://developer.riotgames.com/docs/tft)

## Supabase

Run [the Set 19 correction SQL](../supabase/set19-pdf-reference-2026-12-01.sql) in SQL Editor after deploying the app with the new files in `public/arguments`. The transaction patches matching existing `public.static_entities` rows by Set 19 entity ID and type. It returns catalog, missing-ID, and updated counts per entity type. Re-running the same file leaves already reconciled rows untouched. Run it again if a later static sync uses an older PBE source.
