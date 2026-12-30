---
title: "Bar Bending Schedule (BBS): Complete Practical Guide with Formulas and Examples"
date: 2026-12-30
author: Er. Suman Paudel
description: >-
  Learn how to prepare a Bar Bending Schedule from reinforcement drawings,
  calculate bar quantities, cutting lengths, bend allowances and steel weights,
  with diagrams and a worked slab example.
imageUrl: https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=85
draft: false
---
A **Bar Bending Schedule (BBS)** is a detailed table that lists the reinforcement bars required for an RCC member. It records each bar's location, diameter, shape, dimensions, quantity, cutting length and weight. It is prepared from approved structural drawings and is used for steel estimation, cutting, bending, fixing, billing and material reconciliation.

A properly prepared BBS helps reduce cutting errors, avoid unnecessary steel wastage, plan bar fabrication and verify reinforcement quantities. It is used in slabs, beams, columns, footings, retaining walls, culverts, bridges and hydropower structures.

> **Important:** A BBS documents the reinforcement design; it does not design or redesign the reinforcement. Never change bar diameter, spacing, quantity, lap, anchorage, hook angle or bar arrangement without approval from the responsible structural engineer.

## 1. Information required before preparing a BBS

Collect the latest approved / IFC reinforcement drawings and check the following before calculating anything:

- General arrangement and member dimensions: slab, beam, column, footing, wall, etc.
- Reinforcement details: bar diameter, spacing, number of bars, top/bottom layer and direction.
- Concrete cover and the cover reference (usually to the outer surface of the outermost reinforcement).
- Bar shapes, bend angles, hook lengths, bend diameters and anchorage details.
- Lap locations and lap lengths, couplers, starter bars and development / embedment details.
- Construction joints, openings, additional bars, support bars, chairs and other special reinforcement.
- Drawing number, revision, issue status and project specification.

Use the drawing revision approved for construction. A quantity taken from an old drawing can lead to incorrect cutting and billing.

## 2. Understand bar shapes and bar marks

Every different bar arrangement should be identifiable in the schedule. Assign a unique **bar mark** (for example, S1, S2, B1 or C1) and show a clear shape sketch or shape code with all necessary dimensions.

![Common reinforcement bar shapes used in a BBS](/images/bbs-bar-shapes.svg)

**How to read the shapes:**

- **Straight bar:** A bar without bends. Its cutting length is the specified straight length, subject to any required anchorage or extension.
- **L-shaped bar:** Has one 90° bend. The two leg dimensions and the inside bend radius must be clear.
- **U-shaped bar:** Has two bends and three straight portions. It is commonly used as a U-bar, support bar or wall reinforcement.
- **Link / stirrup:** A closed or near-closed bar used to confine longitudinal reinforcement and resist shear. The hook angle, tail extension and bend diameter are important.

A shape sketch should show whether dimensions are taken to the inside, outside or centreline of the bar. Do not leave the fabricator to guess.

## 3. Typical columns in a BBS

A BBS can be prepared in Excel or in a project-specific software template. A practical schedule normally contains the following:

| Column | What it means |
|---|---|
| Bar mark | Unique identification of the bar |
| Member / location | Slab, beam, column, footing, grid, level, face, etc. |
| Diameter and grade | For example, 12 mm Fe500 |
| Shape / shape code | Bar sketch or code adopted by the project |
| Dimensions | Leg lengths, bend dimensions, hook tails and radii |
| Spacing | Centre-to-centre spacing, where applicable |
| Number of bars | Total pieces required |
| Cutting length | Length of one bar before bending |
| Total length | Number of bars × cutting length |
| Unit weight | Theoretical mass per metre |
| Total weight | Total length × unit weight |
| Remarks | Layer, face, drawing reference, lap or fabrication note |

![Illustrative layout of a BBS table](/images/bbs-sample-schedule-layout.svg)

Keep the project name, drawing number, revision, date, prepared-by and checked-by details at the top of the schedule. A BBS without a drawing reference and revision is difficult to verify later.

## 4. Step-by-step method to prepare a BBS

### Step 1 — Divide the structure into members

Prepare separate sections for slabs, beams, columns, footings, walls and other structural elements. For large projects, further divide them by grid, level, chainage, block, pier, abutment or pour number.

### Step 2 — Identify every reinforcement group

Read the reinforcement plan, sections and bar details. Identify each group by its location and function, such as bottom main bars, top distribution bars, extra support bars, column vertical bars and beam stirrups.

Give each distinct bar arrangement a separate bar mark. The same mark should represent bars that have the same diameter, shape and cutting dimensions.

### Step 3 — Calculate the number of bars

For bars placed at a maximum centre-to-centre spacing, when the first and last bars are located at the two ends of the available centreline span:

**Number of bars = CEILING(Available centreline span ÷ Spacing) + 1**

The available centreline span is the distance between the centres of the first and last bars. If cover is measured to the outside of a straight bar:

**Edge offset to bar centreline = Clear cover + (Bar diameter ÷ 2)**

**Available centreline span = Member dimension − 2 × Edge offset**

This is a useful counting method, but always compare the calculated positions with the actual reinforcement drawing. Openings, support zones, end offsets and different spacing zones can change the bar count.

### Step 4 — Calculate the cutting length of one bar

Calculate the length along the bar's centreline, including the required bends, hooks, anchorage and extensions. Use the dimensioning convention and bend/hook allowances required by the project's adopted standard.

Do not simply add all visible dimensions if some are outside dimensions or if bend allowances have already been included. This is one of the most common BBS errors.

### Step 5 — Calculate total length

**Total length = Number of bars × Cutting length of one bar**

Convert millimetres to metres before calculating weight.

### Step 6 — Calculate steel weight

Calculate the theoretical unit weight for the bar diameter, then multiply it by the total length.

**Total bar weight = Total length × Unit weight**

### Step 7 — Prepare the diameter-wise summary

Summarise total length and weight separately for each diameter and grade. This summary is useful for procurement, cutting plans, reconciliation and checking the steel quantity in estimates and bills.

### Step 8 — Check and approve before fabrication

Check the BBS independently against the approved drawings. The responsible engineer should review unusual shapes, laps, hooks, anchorage, curtailment and any unclear dimensions before bars are cut or bent.

## 5. Important BBS formulas

The following formulas cover common BBS calculations. The exact cutting-length formula depends on the bar shape and the dimensioning standard used.

### A. Unit weight of reinforcement

For a round steel bar, using a steel density of approximately 7,850 kg/m³:

**Unit weight (kg/m) = (π ÷ 4) × (d ÷ 1000)² × 7850**

A commonly used approximation is:

**Unit weight (kg/m) ≈ d² ÷ 162.2**

Here, **d** is the nominal bar diameter in millimetres.

| Bar diameter | Approx. unit weight |
|---:|---:|
| 8 mm | 0.395 kg/m |
| 10 mm | 0.617 kg/m |
| 12 mm | 0.888 kg/m |
| 16 mm | 1.578 kg/m |
| 20 mm | 2.466 kg/m |
| 25 mm | 3.853 kg/m |
| 32 mm | 6.313 kg/m |

### B. Total length and total weight

**Total length (m) = Number of bars × Cutting length (m)**

**Total weight (kg) = Total length (m) × Unit weight (kg/m)**

For example, 20 bars of 12 mm diameter, each 5.00 m long:

Total length = 20 × 5.00 = 100 m

Total weight = 100 × 0.888 = **88.8 kg**

### C. Cutting length of straight, hooked and bent bars

IS 2502 gives standard methods for measuring common bent-bar shapes. In its schedule convention, the approximate centreline lengths include:

| Bar type | Cutting-length expression |
|---|---|
| Straight bar | l |
| One end hook | l + H |
| Hooks at both ends | l + 2H |
| One end bend | l + B |
| Bends at both ends | l + 2B |

Here, **l** is the straight dimension shown using the standard's measurement convention, **H** is the hook allowance, and **B** is the bend allowance. These are standard-specific allowances—not values to add on top of a cutting length that already includes the hook or bend.

IS 2502 Table II gives hook and bend allowances according to bar size and the material categories covered by that edition. Its notes express the allowances using factors such as 9d, 11d, 13d or 17d for hooks and 5d, 5.5d, 6d or 7d for bends, with rounding and minimum provisions. **Do not apply one of these factors blindly to every modern reinforcement grade.** Confirm the adopted standard, bar type, bend diameter and project detail.

### D. L-shaped bar

For the particular dimensioning convention shown in IS 2502 Table V:

**Cutting length = A + E − (R ÷ 2) − d**

Where:
- A and E are the two dimensions measured as shown in the standard's sketch.
- R is the specified internal bend radius.
- d is the nominal bar diameter.

This equation is not interchangeable with a formula based on outside dimensions or centreline leg dimensions. Use it only when the dimensions follow the same convention.

### E. Cranked or inclined bar

For a sloping portion with horizontal projection **p** and vertical rise **h**, use Pythagoras' theorem:

**Inclined length = √(p² + h²)**

**Extra length compared with the horizontal projection = √(p² + h²) − p**

For a 45° crank, where p = h:

**Inclined length = 1.414h**

**Extra length per crank = 0.414h**

For two identical 45° cranks, the geometric extra length is 2 × 0.414h = **0.828h**. This is only the geometric increase in the sloping portions; bend radii, hooks and anchorage must still be handled as required by the drawing and adopted detailing standard.

![Geometry behind cranked-bar and bend cutting-length calculations](/images/bbs-cutting-length-formulas.svg)

### F. Bend arc length

When calculating the bar path directly along its centreline:

**Arc length = (θ ÷ 360) × 2πRcl**

Where:
- θ = bend angle in degrees.
- Rcl = radius measured to the centreline of the bar.

For a 90° bend:

**Arc length = πRcl ÷ 2**

If the drawing gives the internal bend radius, the centreline radius is generally the internal radius plus half the bar diameter. Confirm how the radius is specified before using it.

A direct centreline calculation is useful for checking complex shapes. Do not combine it with a standard hook/bend allowance for the same bend, because that would count the bend twice.

### G. Number of bars at a specified spacing

When the first and last bar centre positions are fixed and the spacing must not exceed **s**:

**Number of bars = CEILING(Available centreline span ÷ s) + 1**

**Actual spacing = Available centreline span ÷ (Number of bars − 1)**

For multiple spacing zones, calculate each zone separately and check the transition bar positions against the drawing.

### H. Stirrups and links

A stirrup's cutting length depends on its inside or outside dimensions, bar diameter, corner bend radius, hook angle and tail extension. The safest general geometric method is:

**Cutting length = Sum of straight centreline portions + Sum of bend arc lengths + Straight hook extensions**

Some training examples use **CL = L + 18d** when the specified detail adopts a 9d allowance at each of two hooks. Treat this only as a convention-specific shortcut: the base length L and hook geometry must match the example. It is not a universal formula for every rectangular link, seismic tie or project standard. In particular, follow the approved hook angle and tail extension shown in the structural details.

## 6. Worked example — BBS for a simple slab

Consider a rectangular slab panel with the following illustrative details:

- Slab plan size = 4,000 mm × 3,000 mm.
- Clear cover = 25 mm.
- First reinforcement group = 12 mm bars at 150 mm c/c, parallel to the 4,000 mm side.
- Second reinforcement group = 10 mm bars at 150 mm c/c, parallel to the 3,000 mm side.
- For this simple example, bars are straight and have no additional anchorage, hooks, laps or extensions.

This is a quantity-calculation example, not a reinforcement design. In an actual project, use the bar lengths and anchorage shown in the approved drawing.

### Group S1 — 12 mm bars

Bars run along the 4,000 mm direction and are spaced across the 3,000 mm width.

Edge offset to bar centreline = 25 + (12 ÷ 2) = **31 mm**

Available centreline span = 3,000 − 2 × 31 = **2,938 mm**

Number of bars = CEILING(2,938 ÷ 150) + 1 = **21 bars**

Actual spacing = 2,938 ÷ (21 − 1) = **146.9 mm**

Cutting length = 4,000 − 2 × 31 = **3,938 mm = 3.938 m**

Total length = 21 × 3.938 = **82.698 m**

Total weight = 82.698 × 0.888 = **73.4 kg**

### Group S2 — 10 mm bars

Bars run along the 3,000 mm direction and are spaced across the 4,000 mm width.

Edge offset to bar centreline = 25 + (10 ÷ 2) = **30 mm**

Available centreline span = 4,000 − 2 × 30 = **3,940 mm**

Number of bars = CEILING(3,940 ÷ 150) + 1 = **28 bars**

Actual spacing = 3,940 ÷ (28 − 1) = **145.9 mm**

Cutting length = 3,000 − 2 × 30 = **2,940 mm = 2.940 m**

Total length = 28 × 2.940 = **82.320 m**

Total weight = 82.320 × 0.617 = **50.8 kg**

### Final BBS table

| Mark | Bar direction | Dia. | Spacing | No. | Cut length | Total length | Unit wt. | Total wt. |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| S1 | 4,000 mm direction | 12 mm | 150 mm | 21 | 3.938 m | 82.698 m | 0.888 | 73.4 kg |
| S2 | 3,000 mm direction | 10 mm | 150 mm | 28 | 2.940 m | 82.320 m | 0.617 | 50.8 kg |
| **Total** |  |  |  | **49** |  | **165.018 m** |  | **124.2 kg** |

The total theoretical reinforcement weight for these two bar groups is approximately **124.2 kg**. This example excludes laps, anchorage extensions, chairs, extra bars, openings, wastage and any additional reinforcement not listed.

## 7. BBS preparation for different RCC members

The same principles apply to different structural elements, but the details to check are different:

- **Slab:** Main and distribution bars, top and bottom layers, extra support bars, openings, curtailment, edge bars and spacing in both directions.
- **Beam:** Bottom and top bars, extra support bars, side-face reinforcement where specified, bent-up bars if detailed, stirrups, support anchorage and lap locations.
- **Column:** Longitudinal bars, ties / lateral reinforcement, tie spacing zones, cross-ties, lap zones, starter bars and confinement details.
- **Footing:** Bottom and top mesh, bar spacing in both directions, column dowels, anchorage, hooks and any additional bars around pedestals.
- **Retaining wall / hydropower structures:** Vertical and horizontal bars on each face, wall base and top connections, construction joints, water-stop interfaces, local strengthening and staged-pour details.

Always prepare separate bar marks for different faces, layers or shapes when their dimensions or placement are different.

## 8. Common mistakes while preparing a BBS

1. **Using the wrong drawing revision:** Always confirm the latest approved drawing before taking quantities.
2. **Confusing cover and bar-centre offset:** Clear cover is generally measured to the outer surface of the outermost reinforcement, not automatically to the centre of every bar.
3. **Ignoring bend radii and hook details:** Hook angle, tail extension and bend diameter affect the cutting length.
4. **Adding bend allowances twice:** Do not add a standard allowance to a cutting length that already includes that bend.
5. **Using the wrong bar count:** Check end offsets and actual spacing, especially where multiple spacing zones exist.
6. **Forgetting laps and anchorage:** Use the lengths and locations shown or approved by the structural designer. Do not assume a universal lap such as 50d for every bar.
7. **Mixing units:** Keep dimensions in millimetres while calculating, then convert total lengths to metres for weight calculations.
8. **Mixing standards:** Do not combine shape codes, bend deductions and hook rules from different standards without checking their dimension conventions.
9. **Adding wastage to theoretical BBS weight:** Keep theoretical installed reinforcement quantities separate from procurement or cutting allowances unless the contract expressly defines otherwise.

## 9. Final checking checklist

Before issuing a BBS to the fabrication or site team, confirm:

- [ ] Latest drawing number, revision and approval status are recorded.
- [ ] Every bar mark has a clear location, diameter, grade and shape.
- [ ] Bar dimensions and measurement conventions are unambiguous.
- [ ] Cover, hooks, bend radii, anchorage and laps match the approved details.
- [ ] Bar counts and spacing have been checked against the plan and sections.
- [ ] Cutting length, total length and unit weight calculations are correct.
- [ ] Diameter-wise summaries agree with the detailed BBS.
- [ ] The schedule has been independently checked and approved.

## 10. Standards and further reading

The required standard is the one adopted by the project contract and approved structural details. Do not assume that one cutting-length formula applies to every project.

- [**IS 2502:1963 — Code of Practice for Bending and Fixing of Bars for Concrete Reinforcement**](https://www.cracindia.in/admin/uploads/IS-2502.pdf) — includes standard reinforcement schedule formats and dimensioning conventions for common bar shapes.
- [**BS 8666:2020 — BSI standard information**](https://knowledge.bsigroup.com/products/scheduling-dimensioning-bending-and-cutting-of-steel-reinforcement-for-concrete-specification-1) — covers scheduling, dimensioning, bending and cutting of reinforcement; use its shape codes and conventions only when adopted by the project.
- [**CSDC India — Assistant Bar Bender and Steel Fixer Participant Handbook**](https://www.csdcindia.org/wp-content/uploads/2024/07/PHB_English_Assistant-Bar-Bender-and-Steel-Fixer_CONQ0202_v4.0_Level-3.pdf) — contains introductory BBS explanations, sample schedules and training examples.
- [**The Concrete Society — Bending Schedules**](https://www.concrete.org.uk/fingertips/bending-schedules/) — explains how reinforcement drawing information is transferred into a schedule for cutting and bending.

## Conclusion

Preparing an accurate BBS is a systematic process: **read the approved drawings, identify each bar, calculate its quantity, determine its centreline cutting length, and calculate the total steel weight.** Clear bar marks, dimensioned sketches and independent checking are just as important as the formulas.

For a billing or site engineer, a properly checked BBS is also a valuable record for steel procurement, reinforcement inspection, quantity verification, contractor billing and material reconciliation.
