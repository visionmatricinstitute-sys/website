// Concept-stage sizing chain for a data center electrical system.
// Pure functions only, so each figure can be checked and tested without the UI.

export type Redundancy = "N" | "N+1" | "2N"

export interface DcInputs {
  racks: number
  kwPerRack: number
  growthPct: number
  redundancy: Redundancy
  upsModuleKw: number
  upsEfficiency: number // 0-1
  rechargePct: number // battery recharge, % of UPS load
  autonomyMin: number
  usableBatteryFraction: number // depth of discharge, 0-1
  batteryAgeingFactor: number // end-of-life capacity, 0-1
  coolingKwPerItKw: number
  auxPct: number // lighting, BMS, life safety, % of IT load
  powerFactor: number
  maxLoadingPct: number // transformer and generator loading limit
  lvVoltage: number
  impedancePct: number
}

export const DC_DEFAULTS: DcInputs = {
  racks: 100,
  kwPerRack: 8,
  growthPct: 20,
  redundancy: "N+1",
  upsModuleKw: 250,
  upsEfficiency: 0.96,
  rechargePct: 10,
  autonomyMin: 10,
  usableBatteryFraction: 0.8,
  batteryAgeingFactor: 0.8,
  coolingKwPerItKw: 0.4,
  auxPct: 5,
  powerFactor: 0.95,
  maxLoadingPct: 80,
  lvVoltage: 415,
  impedancePct: 6,
}

const TRANSFORMER_RATINGS = [500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150]
const GENERATOR_RATINGS = [500, 625, 750, 1000, 1250, 1500, 2000, 2500, 3000]
const ACB_RATINGS = [630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6300]
const GENERATOR_PF = 0.8

export interface UnitSelection {
  requiredKva: number
  dutyUnits: number
  installedUnits: number
  unitKva: number
}

export function installedCount(duty: number, redundancy: Redundancy) {
  if (redundancy === "2N") return duty * 2
  if (redundancy === "N+1") return duty + 1
  return duty
}

/** Fewest duty units that carry the load within the loading limit, then the smallest rating that does it. */
function selectUnits(requiredKva: number, ratings: number[], loading: number, redundancy: Redundancy): UnitSelection {
  const largest = ratings[ratings.length - 1]
  const dutyUnits = Math.max(1, Math.ceil(requiredKva / (largest * loading)))
  const unitKva = ratings.find((r) => r * loading * dutyUnits >= requiredKva) ?? largest
  return { requiredKva, dutyUnits, installedUnits: installedCount(dutyUnits, redundancy), unitKva }
}

export function validateDcInputs(i: DcInputs): string | null {
  const positive: (keyof DcInputs)[] = ["racks", "kwPerRack", "upsModuleKw", "autonomyMin", "lvVoltage", "impedancePct"]
  if (positive.some((k) => !(Number(i[k]) > 0))) return "Racks, ratings, backup time, voltage and impedance must be above zero."
  const fractions = [i.upsEfficiency, i.usableBatteryFraction, i.batteryAgeingFactor, i.powerFactor, i.maxLoadingPct / 100]
  if (fractions.some((v) => !(v > 0 && v <= 1))) return "Efficiency, battery factors, power factor and loading limit must be above 0 and at most 1 (or 100%)."
  if ([i.growthPct, i.rechargePct, i.coolingKwPerItKw, i.auxPct].some((v) => !(v >= 0))) return "Percentages and cooling ratio cannot be negative."
  return null
}

export function designDataCenter(i: DcInputs) {
  const loading = i.maxLoadingPct / 100
  const itKw = i.racks * i.kwPerRack
  const designItKw = itKw * (1 + i.growthPct / 100)

  const upsDutyModules = Math.ceil(designItKw / i.upsModuleKw)
  const upsInstalledModules = installedCount(upsDutyModules, i.redundancy)
  const batteryKwh = (designItKw * (i.autonomyMin / 60)) / (i.upsEfficiency * i.usableBatteryFraction * i.batteryAgeingFactor)

  const upsInputKw = designItKw / i.upsEfficiency + designItKw * (i.rechargePct / 100)
  const coolingKw = designItKw * i.coolingKwPerItKw
  const auxKw = designItKw * (i.auxPct / 100)
  const facilityKw = upsInputKw + coolingKw + auxKw
  const facilityKva = facilityKw / i.powerFactor

  const transformer = selectUnits(facilityKva, TRANSFORMER_RATINGS, loading, i.redundancy)
  const generator = selectUnits(facilityKw / GENERATOR_PF, GENERATOR_RATINGS, loading, i.redundancy)

  const transformerFlcA = (transformer.unitKva * 1000) / (Math.sqrt(3) * i.lvVoltage)
  const mainBreakerA = ACB_RATINGS.find((r) => r >= transformerFlcA) ?? null
  const faultKa = transformerFlcA / (i.impedancePct / 100) / 1000

  return {
    itKw,
    designItKw,
    upsDutyModules,
    upsInstalledModules,
    batteryKwh,
    upsInputKw,
    coolingKw,
    auxKw,
    facilityKw,
    facilityKva,
    peakToItRatio: facilityKw / designItKw,
    transformer,
    generator,
    transformerFlcA,
    mainBreakerA,
    faultKa,
  }
}
