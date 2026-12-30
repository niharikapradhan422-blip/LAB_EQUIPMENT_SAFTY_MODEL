import type { EquipmentInfo } from "@/types/detection";

/**
 * Reference educational guide for common laboratory equipment.
 * NOTE: Actual supported detection classes are determined strictly by the
 * trained Roboflow model in workflow `laboratory-vgds4`.
 */
export const EQUIPMENT_LIBRARY: EquipmentInfo[] = [
  {
    id: "beaker",
    name: "Beaker",
    aliases: ["beaker", "glass beaker", "lab beaker"],
    category: "Glassware",
    color: "#20B8FF",
    image: "/images/beaker.jpg",
    description:
      "A cylindrical borosilicate glass vessel with a flat bottom, graduated volume markings, and a pouring lip.",
    commonUse: "Mixing, stirring, dissolving, and heating chemical solutions in general lab workflows.",
    handlingTip: "Use heat-resistant tongs when heated; do not rely on beaker graduations for exact analytical volumes.",
  },
  {
    id: "test-tube",
    name: "Test Tube",
    aliases: ["test tube", "test_tube", "test-tube", "tube"],
    category: "Glassware",
    color: "#28D9E8",
    image: "/images/test-tube.jpg",
    description:
      "A slender cylindrical glass tube open at the top with a rounded U-shaped bottom for small-scale reactions.",
    commonUse: "Holding, mixing, heating, and observing small quantities of liquid or solid samples.",
    handlingTip: "Point the open end away from people when heating and place securely in a tube rack.",
  },
  {
    id: "measuring-cylinder",
    name: "Measuring Cylinder",
    aliases: ["measuring cylinder", "graduated cylinder", "cylinder", "measuring_cylinder"],
    category: "Volumetric",
    color: "#21D49A",
    image: "/images/measuring-cylinder.svg",
    description:
      "A tall, narrow graduated cylinder marked with fine milliliter lines and supported by a wide stable base.",
    commonUse: "Accurately measuring liquid volumes between rough beaker estimates and precision pipettes.",
    handlingTip: "Read volume at eye level from the bottom of the curved liquid meniscus on a level surface.",
  },
  {
    id: "conical-flask",
    name: "Conical Flask",
    aliases: ["conical flask", "erlenmeyer flask", "erlenmeyer", "flask", "conical_flask"],
    category: "Glassware",
    color: "#38BDF8",
    image: "/images/conical-flask.jpg",
    description:
      "Also called an Erlenmeyer flask, featuring a wide flat base, sloping conical walls, and a narrow neck.",
    commonUse: "Swirling liquids without spilling, performing titrations, and culturing or storing reagents.",
    handlingTip: "Swirl gently from the neck and never seal tightly while heating liquids.",
  },
  {
    id: "pipette",
    name: "Pipette",
    aliases: ["pipette", "pipet", "micropipette", "dropper"],
    category: "Liquid Handling",
    color: "#60A5FA",
    image: "/images/pipette.jpg",
    description:
      "A calibrated glass or precision handheld instrument designed to aspirate and dispense controlled liquid volumes.",
    commonUse: "Accurate transfer of small or analytical volumes in chemistry and molecular biology assays.",
    handlingTip: "Hold vertically during aspiration, avoid cross-contamination, and discard disposable tips safely.",
  },
  {
    id: "microscope",
    name: "Microscope",
    aliases: ["microscope", "compound microscope", "optical microscope"],
    category: "Optical",
    color: "#34D399",
    image: "/images/microscope.svg",
    description:
      "A precision optical instrument using objective and eyepiece lenses with controlled stage illumination.",
    commonUse: "Inspecting cells, microorganisms, crystal structures, and fine specimen details at high magnification.",
    handlingTip: "Carry with both hands supporting the arm and base, and clean lenses only with lens paper.",
  },
    {
    id: "petri-dish",
    name: "Petri Dish",
    aliases: ["petri dish", "petri_dish", "petri-dish", "culture dish"],
    category: "Cultureware",
    color: "#22D3EE",
    image: "/images/petri-dish.jpg",
    description:
      "A shallow, transparent cylindrical lidded dish made from glass or sterile polystyrene plastic.",
    commonUse: "Growing microbial cultures on agar media, germinating seeds, and isolating biological specimens.",
    handlingTip: "Keep lidded until use, label the bottom edge, and invert agar plates during incubation.",
  },
  {
    id: "funnel",
    name: "Funnel",
    aliases: ["funnel", "filter funnel", "glass funnel"],
    category: "Transfer",
    color: "#818CF8",
    image: "/images/funnel.jpg",
    description:
      "A wide-mouthed conical tool tapering into a narrow stem for channeling liquids or fine powders.",
    commonUse: "Safe liquid pouring into narrow-necked vessels and gravity filtration with folded filter paper.",
    handlingTip: "Seat firmly above the receiving flask rim to allow air escape during pouring or filtration.",
  },
];

const ADDITIONAL_EQUIPMENT: Array<[string, string, string, string, string, string, string, string]> = [
  ["Volumetric Flask", "Glassware", "/images/conical-flask.jpg", "A precision glass vessel with a long neck and calibration mark for preparing a solution to an exact volume.", "Preparing standard solutions and accurate dilutions.", "To contain one precisely calibrated volume of liquid.", "Quantitative chemistry, analytical standards, and solution preparation.", "Use below its rated temperature and stopper gently; never heat a volumetric flask."],
  ["Round Bottom Flask", "Glassware", "/images/conical-flask.jpg", "A spherical glass flask designed to distribute heat evenly and support reflux or distillation setups.", "Heating, refluxing, and distilling reaction mixtures.", "To hold liquids during controlled heating and synthesis.", "Organic synthesis, distillation, and reflux reactions.", "Use a clamp and suitable heating bath; inspect for cracks and avoid setting it upright without support."],
  ["Separatory Funnel", "Glassware", "/images/funnel.jpg", "A stoppered funnel with a stopcock that separates immiscible liquid layers by controlled draining.", "Liquid-liquid extraction and washing of reaction mixtures.", "To separate liquids according to their density and solubility.", "Extraction, phase separation, and sample cleanup.", "Vent frequently away from people when shaking; confirm the stopcock is closed before filling."],
  ["Burette", "Glassware", "/images/equipment/burette.svg", "A long graduated tube with a precision stopcock for dispensing measured volumes of liquid.", "Delivering titrant during volumetric analysis.", "To dispense accurately measured, variable liquid volumes.", "Acid-base, redox, and complexometric titrations.", "Clamp vertically, remove air bubbles from the tip, and handle its glass tube carefully."],
  ["Graduated Pipette", "Glassware", "/images/pipette.jpg", "A marked narrow-bore pipette used to measure and transfer selected liquid volumes.", "Measuring and transferring aliquots of liquids.", "To transfer a controlled volume of liquid between vessels.", "Serial dilutions, reagent transfer, and titrations.", "Never pipette by mouth; use a pipette aid and avoid drawing liquid into the aid."],
  ["Watch Glass", "Glassware", "/images/petri-dish.jpg", "A shallow concave glass disc used as a cover or surface for small samples.", "Covering beakers, evaporating small samples, and holding solids.", "To support small samples or limit splashes and contamination.", "Sample drying, weighing, and beaker covering.", "Glass can chip or break; use tongs for hot watch glasses and allow them to cool before handling."],
  ["Reagent Bottle", "Glassware", "/images/beaker.jpg", "A stoppered glass bottle intended for storing laboratory reagents and prepared solutions.", "Storing and dispensing labeled chemicals.", "To protect reagents from contamination and spills.", "Chemical storage, prepared solutions, and stock reagents.", "Keep the label legible, use a compatible closure, and follow the reagent's storage instructions."],
  ["Glass Stirring Rod", "Glassware", "/images/pipette.jpg", "A solid glass rod used to mix liquids and guide liquid streams during pouring.", "Stirring solutions and aiding decanting.", "To mix liquids manually without introducing a reactive material.", "Solution preparation, decanting, and precipitate rinsing.", "Do not use a chipped rod; avoid forceful contact with vessel walls."],
  ["Evaporating Dish", "Glassware", "/images/petri-dish.jpg", "A shallow heat-resistant dish used to evaporate solvent from a sample.", "Concentrating solutions and drying small quantities of material.", "To remove solvent through controlled evaporation.", "Crystallization, residue recovery, and sample concentration.", "Use appropriate heat protection and tongs; avoid thermal shock and splashing."],
  ["Crucible", "Glassware", "/images/beaker.jpg", "A small high-temperature resistant vessel used to heat solid samples strongly.", "Heating, ashing, or igniting small solid samples.", "To contain materials during high-temperature treatment.", "Gravimetric analysis, ashing, and inorganic preparation.", "Handle only with crucible tongs when hot and place on a heat-resistant surface to cool."],
  ["Bunsen Burner", "Heating and Support", "/images/test-tube.jpg", "A laboratory gas burner that produces an adjustable flame for heating and sterilization.", "Heating glassware and sterilizing suitable tools.", "To provide a controllable open-flame heat source.", "Basic chemistry heating and microbiology tool sterilization.", "Check tubing and connections, tie back hair, clear flammables, and never leave a lit burner unattended."],
  ["Tripod Stand", "Heating and Support", "/images/test-tube.jpg", "A three-legged metal support used to hold wire gauze and vessels above a burner.", "Supporting beakers or crucibles during flame heating.", "To provide stable elevation above a heat source.", "Heating solutions and supporting glassware.", "Place on a level heat-resistant bench and allow the stand to cool before moving."],
  ["Wire Gauze", "Heating and Support", "/images/beaker.jpg", "A metal mesh, often with a ceramic center, that supports vessels and spreads burner heat.", "Supporting glassware on a tripod during heating.", "To distribute heat and stabilize vessels above a flame.", "Routine burner heating of beakers and flasks.", "Inspect for damage and use tongs after heating; the mesh remains hot after the flame is removed."],
  ["Retort Stand", "Heating and Support", "/images/measuring-cylinder.svg", "A heavy base with a vertical rod used with clamps to support laboratory apparatus.", "Holding burettes, flasks, and other equipment in position.", "To secure apparatus at a chosen height and orientation.", "Titration setups, filtration, and reaction assemblies.", "Keep the base stable, tighten clamps securely without overtightening glass, and avoid overloading."],
  ["Test Tube Holder", "Heating and Support", "/images/test-tube.jpg", "A handheld clamp designed to grip a test tube during heating or transfer.", "Holding test tubes while heating or handling warm samples.", "To keep hands away from hot or potentially hazardous tubes.", "Small-scale reactions and sample heating.", "Grip below the opening, point the tube away from people, and check the holder is secure."],
  ["Crucible Tongs", "Heating and Support", "/images/test-tube.jpg", "Long metal tongs shaped to grip crucibles and other small hot laboratory items.", "Moving hot crucibles and lids.", "To safely handle hot items without direct contact.", "High-temperature sample handling and furnace work.", "Confirm a secure grip before lifting and keep the hot item over a heat-resistant surface."],
  ["Hot Plate", "Heating and Support", "/images/beaker.jpg", "An electrically heated flat surface for warming laboratory vessels without an open flame.", "Heating solutions in compatible beakers or flasks.", "To provide controlled surface heating.", "Reagent preparation, gentle heating, and sample warming.", "Keep cords and liquids clear, use heat-resistant vessels, and assume the surface stays hot after switch-off."],
  ["Water Bath", "Heating and Support", "/images/beaker.jpg", "A temperature-controlled bath that gently and evenly warms samples immersed in water.", "Incubating samples at a stable temperature.", "To heat samples indirectly with consistent, moderate temperature.", "Enzyme reactions, warming media, and sample incubation.", "Keep electrical parts dry, avoid overfilling, and use tongs for hot vessels."],
  ["Laboratory Oven", "Heating and Support", "/images/beaker.jpg", "An enclosed temperature-controlled chamber for drying or heating compatible materials.", "Drying glassware, samples, or laboratory materials.", "To provide uniform dry heat over a controlled period.", "Drying, conditioning, and suitable heat-treatment workflows.", "Do not heat volatile or flammable substances; use heat-resistant gloves and follow the oven limit."],
  ["Heating Mantle", "Heating and Support", "/images/conical-flask.jpg", "An electrically heated fabric-covered element shaped to warm round-bottom flasks evenly.", "Heating round-bottom flasks during synthesis or distillation.", "To provide even heating without direct flame contact.", "Reflux, distillation, and controlled flask heating.", "Use the correct flask size, keep the mantle dry, and connect through suitable temperature control."],
  ["Analytical Balance", "Measurement Equipment", "/images/measuring-cylinder.svg", "A precision balance with a draft shield for measuring small masses accurately.", "Weighing reagents for analytical work and standards.", "To measure small sample masses with high precision.", "Quantitative analysis, formulation, and standard preparation.", "Level and tare before use, keep the pan clean, and avoid weighing hot or volatile samples."],
  ["Digital Weighing Scale", "Measurement Equipment", "/images/measuring-cylinder.svg", "An electronic scale that displays the mass of objects or samples on a weighing platform.", "Routine weighing of samples and supplies.", "To measure mass quickly for general laboratory tasks.", "Sample preparation, inventory, and non-analytical weighing.", "Use a stable level surface, do not exceed capacity, and keep liquids away from the electronics."],
  ["Thermometer", "Measurement Equipment", "/images/measuring-cylinder.svg", "A liquid, dial, or electronic instrument used to measure temperature.", "Checking sample, bath, or ambient temperature.", "To monitor temperature during laboratory procedures.", "Heating, incubation, and temperature-sensitive experiments.", "Check the measurement range and calibration; handle glass thermometers carefully and avoid direct skin contact with hot probes."],
  ["pH Meter", "Measurement Equipment", "/images/measuring-cylinder.svg", "An electronic meter that measures acidity or alkalinity using a pH-sensitive electrode.", "Measuring and adjusting solution pH.", "To determine hydrogen-ion activity in aqueous samples.", "Buffer preparation, water testing, and reaction monitoring.", "Calibrate with suitable buffers, rinse the electrode between samples, and store it as directed."],
  ["Stopwatch", "Measurement Equipment", "/images/measuring-cylinder.svg", "A handheld or digital timer used to measure elapsed time precisely.", "Timing reactions, incubations, and procedural steps.", "To record elapsed time consistently.", "Kinetics, timed assays, and laboratory protocols.", "Keep it dry and use the correct timing mode; do not rely on it as a safety timer for unattended hazards."],
  ["Digital Caliper", "Measurement Equipment", "/images/measuring-cylinder.svg", "A precision sliding instrument with digital readout for measuring internal, external, and depth dimensions.", "Measuring specimen or equipment dimensions.", "To measure linear dimensions with fine resolution.", "Fabrication checks, specimen measurements, and equipment inspection.", "Clean the jaws, zero before measuring, and keep the instrument away from corrosive liquids."],
  ["Hygrometer", "Measurement Equipment", "/images/measuring-cylinder.svg", "An instrument that measures relative humidity in air or a controlled environment.", "Monitoring humidity in rooms, cabinets, or storage areas.", "To measure moisture conditions in the surrounding air.", "Environmental monitoring and storage-condition checks.", "Keep the sensor clean and within its rated range; allow it to equilibrate before recording."],
  ["Conductivity Meter", "Measurement Equipment", "/images/measuring-cylinder.svg", "An electronic instrument that estimates ionic content by measuring a solution's electrical conductivity.", "Checking water purity and solution concentration.", "To measure a solution's ability to conduct electrical current.", "Water quality checks, buffer preparation, and process monitoring.", "Rinse the probe, prevent electrical connectors from getting wet, and calibrate as specified."],
  ["Measuring Tape", "Measurement Equipment", "/images/measuring-cylinder.svg", "A flexible graduated strip used to measure lengths, circumferences, or larger dimensions.", "Measuring larger specimens, benches, and equipment.", "To take practical linear measurements over longer distances.", "Workspace checks, specimen sizing, and equipment setup.", "Retract slowly to avoid snap-back and clean the tape if it contacts laboratory materials."],
  ["Digital Multimeter", "Measurement Equipment", "/images/measuring-cylinder.svg", "An electronic meter that measures electrical quantities such as voltage, current, and resistance.", "Checking laboratory electrical circuits and components.", "To measure basic electrical properties for equipment checks.", "Instrument troubleshooting, sensor checks, and electronics labs.", "Use the correct input and range, inspect leads, and never measure a circuit beyond the meter rating."],
  ["Centrifuge", "Advanced Equipment", "/images/test-tube.jpg", "A motorized instrument that separates sample components by spinning balanced containers at high speed.", "Separating cells, particles, or phases from liquid samples.", "To apply centrifugal force for rapid sample separation.", "Cell harvesting, sample clarification, and clinical preparation.", "Balance opposing tubes, secure the lid, use compatible rotors, and wait for a full stop before opening."],
  ["Spectrophotometer", "Advanced Equipment", "/images/measuring-cylinder.svg", "An optical instrument that measures how much light a sample absorbs or transmits at selected wavelengths.", "Estimating analyte concentration from absorbance.", "To quantify optical properties of a sample.", "Colorimetric assays, concentration analysis, and reaction tracking.", "Use compatible cuvettes, keep optical surfaces clean, and avoid looking into intense light sources."],
  ["Autoclave", "Advanced Equipment", "/images/beaker.jpg", "A pressure vessel that uses saturated steam under controlled conditions to sterilize suitable loads.", "Sterilizing media, instruments, and biohazard waste.", "To achieve validated steam sterilization.", "Microbiology, media preparation, and decontamination.", "Only trained users should operate it; use approved loads, heat protection, and wait for pressure to reach zero before opening."],
  ["Incubator", "Advanced Equipment", "/images/petri-dish.jpg", "A controlled chamber that maintains environmental conditions for growing or conditioning samples.", "Maintaining cultures or samples at a set temperature.", "To provide stable conditions for biological growth or reactions.", "Cell culture, microbial culture, and sample incubation.", "Use appropriate containment, monitor temperature, and clean spills promptly according to lab procedures."],
  ["Magnetic Stirrer", "Advanced Equipment", "/images/beaker.jpg", "A powered base that rotates a magnetic bar to mix liquids in a vessel.", "Mixing solutions without manual stirring.", "To create consistent agitation in liquid samples.", "Dissolving reagents, buffer preparation, and controlled mixing.", "Use a compatible stir bar and vessel; keep liquids off the powered base."],
  ["Vortex Mixer", "Advanced Equipment", "/images/test-tube.jpg", "A compact mixer that rapidly agitates small tubes using a circular orbital motion.", "Resuspending pellets and mixing small liquid samples.", "To rapidly homogenize small-volume samples.", "Sample preparation, reagent mixing, and cell resuspension.", "Secure tube caps, use a suitable speed, and avoid vortexing hazardous samples outside containment."],
  ["Water Distiller", "Advanced Equipment", "/images/beaker.jpg", "An apparatus that vaporizes and condenses water to reduce many dissolved impurities.", "Producing distilled water for laboratory use.", "To purify water through evaporation and condensation.", "Reagent preparation, rinsing, and water supply for instruments.", "Avoid contact with hot surfaces and steam, ensure adequate ventilation, and follow cleaning instructions."],
  ["Fume Hood", "Advanced Equipment", "/images/beaker.jpg", "A ventilated enclosure designed to capture and exhaust hazardous vapors away from the operator.", "Handling volatile or harmful chemicals under local exhaust.", "To reduce exposure to airborne chemical hazards.", "Chemical transfers, reactions, and solvent handling.", "Keep the sash at the marked working height, work well inside, and do not use it as a storage cabinet."],
  ["Laminar Air Flow Cabinet", "Advanced Equipment", "/images/petri-dish.jpg", "A cabinet that directs filtered air across a work area to protect materials from particulate contamination.", "Providing a clean workspace for non-hazardous sterile manipulations.", "To reduce airborne contamination of work materials.", "Media pouring, sterile transfers, and clean assembly tasks.", "It does not protect the user from hazardous agents; clean the surface and follow airflow startup procedures."],
  ["Sonicator", "Advanced Equipment", "/images/beaker.jpg", "An ultrasonic device that uses high-frequency vibrations to disperse, clean, or disrupt materials.", "Dispersing particles or cleaning compatible equipment.", "To transfer ultrasonic energy into a sample or cleaning bath.", "Sample homogenization, suspension preparation, and bath cleaning.", "Use ear protection or a lid where required, avoid running dry, and follow limits for heat-sensitive samples."],
  ["Inoculating Loop", "Biology Equipment", "/images/pipette.jpg", "A small looped wire or disposable tool used to transfer microorganisms between culture media.", "Picking and streaking microbial samples on culture media.", "To transfer a small inoculum with controlled contact.", "Microbial isolation, culture inoculation, and colony transfer.", "Use aseptic technique, sterilize reusable loops safely, and dispose of single-use loops as biohazard waste."],
  ["Microscope Slide", "Biology Equipment", "/images/microscope.svg", "A thin flat piece of glass or plastic that supports a specimen for microscopic examination.", "Mounting thin specimens for viewing under a microscope.", "To hold and flatten a sample for optical examination.", "Histology, microbiology, and cell observation.", "Handle by the edges, avoid chipped glass, and dispose of contaminated slides in an approved sharps container."],
  ["Cover Slip", "Biology Equipment", "/images/microscope.svg", "A very thin transparent square or circular sheet placed over a specimen on a microscope slide.", "Flattening and protecting mounted specimens.", "To create a thin, stable specimen layer for microscopy.", "Wet mounts, stained preparations, and microscopy.", "Handle carefully with forceps when needed; broken or contaminated glass should go into a sharps container."],
  ["Haemocytometer", "Biology Equipment", "/images/microscope.svg", "A precision counting chamber with a ruled grid used to estimate cell concentration under a microscope.", "Counting cells in a known chamber volume.", "To calculate cell concentration from a microscopic sample.", "Cell culture counts, blood cell estimates, and microorganism analysis.", "Clean gently to protect the ruled surface and treat samples as potentially biohazardous."],
  ["Dissecting Tray", "Biology Equipment", "/images/petri-dish.jpg", "A shallow tray, often with a wax or rubber liner, that secures specimens during dissection.", "Supporting specimens during practical dissection.", "To provide a stable surface for examination and dissection.", "Anatomy teaching, specimen preparation, and practical biology.", "Use cutting tools away from the body, wear suitable PPE, and disinfect the tray after use."],
  ["Forceps", "Biology Equipment", "/images/pipette.jpg", "A hinged hand tool with narrow tips used to grasp and manipulate small items.", "Handling small specimens, slides, or sterile materials.", "To manipulate objects without direct hand contact.", "Dissection, sterile transfer, and sample handling.", "Choose the appropriate tip, avoid pointing toward people, and sterilize or dispose of forceps as required."],
  ["Laboratory Scissors", "Biology Equipment", "/images/pipette.jpg", "A small cutting instrument designed for trimming samples or laboratory materials.", "Cutting membranes, tubing, or biological specimens.", "To make controlled cuts during sample preparation.", "Dissection, preparation of materials, and lab maintenance.", "Cut away from the body, keep blades closed when not in use, and clean after contact with samples."],
  ["Culture Tube", "Biology Equipment", "/images/test-tube.jpg", "A narrow tube designed to hold culture media or biological samples during incubation.", "Growing or storing small microbial cultures.", "To contain cultures in a manageable closed vessel.", "Microbial culture, broth incubation, and sample storage.", "Use a suitable closure, label clearly, and handle cultures using the lab's containment procedures."],
  ["Microcentrifuge Tube", "Biology Equipment", "/images/test-tube.jpg", "A small snap-cap plastic tube designed for low-volume samples and microcentrifugation.", "Holding and spinning small-volume biological samples.", "To contain microliter-scale samples during preparation.", "Molecular biology, extraction, and centrifugation.", "Use tubes rated for the rotor speed, close the cap fully, and balance the centrifuge load."],
  ["Laboratory Spatula", "Biology Equipment", "/images/pipette.jpg", "A small metal or plastic implement used to transfer or manipulate solid chemicals and samples.", "Scooping and transferring powdered or granular materials.", "To move small solid samples with minimal direct contact.", "Weighing solids, sample preparation, and reagent transfer.", "Use a clean spatula for each reagent, avoid creating dust, and clean or dispose of it safely."],
];

const FALLBACK_COLORS = [
  "#20B8FF",
  "#28D9E8",
  "#21D49A",
  "#38BDF8",
  "#60A5FA",
  "#34D399",
  "#A78BFA",
  "#FBBF24",
  "#FB7185",
];

const EQUIPMENT_PHOTO_OVERRIDES: Record<string, string> = {
  "bunsen-burner": "bunsen-burner.webp",
  "laboratory-scissors": "laboratory sissors.webp",
  "microcentrifuge-tube": "mitrocentrifuge tube.webp",
  "watch-glass": "watchglass.webp",
};

function equipmentPhotoPath(id: string): string {
  const filename = EQUIPMENT_PHOTO_OVERRIDES[id] ?? `${id.replace(/-/g, " ")}.webp`;
  return `/images/equipment/${encodeURIComponent(filename)}`;
}

EQUIPMENT_LIBRARY.push(
  ...ADDITIONAL_EQUIPMENT.map(
    ([name, category, , description, commonUse, purpose, applications, safetyPrecautions], index) => {
      const color = FALLBACK_COLORS[index % FALLBACK_COLORS.length];
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      return {
        id,
        name,
        aliases: [name.toLowerCase(), name.toLowerCase().replace(/\s+/g, "_")],
        category,
        color,
        image: equipmentPhotoPath(id),
        description,
        commonUse,
        handlingTip: safetyPrecautions,
        purpose,
        applications,
        safetyPrecautions,
      };
    }
  )
);

function normalizeLabel(value: string): string {
  return value.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
}

/**
 * Matches a Roboflow detected class name to the reference equipment library.
 * Returns null if no reference match exists.
 */
export function matchEquipmentByLabel(className: string): EquipmentInfo | null {
  const normalized = normalizeLabel(className);
  if (!normalized) return null;

  // Exact match on name or alias first
  for (const item of EQUIPMENT_LIBRARY) {
    if (normalizeLabel(item.name) === normalized) return item;
    if (item.aliases.some((alias) => normalizeLabel(alias) === normalized)) return item;
  }

  // Partial substring match fallback
  for (const item of EQUIPMENT_LIBRARY) {
    const target = normalizeLabel(item.name);
    if (normalized.includes(target) || target.includes(normalized)) return item;
    if (
      item.aliases.some((alias) => {
        const a = normalizeLabel(alias);
        return a.length >= 4 && (normalized.includes(a) || a.includes(normalized));
      })
    ) {
      return item;
    }
  }

  return null;
}

/**
 * Assigns a consistent color for any detected class label.
 */
export function getClassColor(className: string): string {
  const match = matchEquipmentByLabel(className);
  if (match) return match.color;

  const normalized = normalizeLabel(className);
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}
