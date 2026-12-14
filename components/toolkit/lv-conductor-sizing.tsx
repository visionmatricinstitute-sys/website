"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileText, FileSpreadsheet } from "lucide-react"
import { FieldLabel, StatTile, PassFailBanner, WarningList } from "./conductor-ui"
import { exportPdfReport, exportExcelReport } from "./conductor-export"
import {
  fmt,
  interpolateTable,
  CABLE_SIZES_MM2,
  CABLE_AMPACITY,
  AMBIENT_FACTOR_LV,
  MATERIAL_FACTOR,
  RESISTIVITY,
  REACTANCE_PER_KM_LV,
  groupingFactor,
  SC_K_INSULATED,
  BREAKERS,
  INSTALL_METHOD_FACTOR_LV,
  FORMATION_FACTOR_LV,
} from "./conductor-standards"

// Indicative total clearing times, used only to pre-fill the fault duration. Replace with the real
// clearing time (or let-through energy) from the protective device data for a final design.
type ProtectiveDevice = "mccb" | "delayed" | "relay" | "custom"
const PROTECTIVE_DEVICES: { value: ProtectiveDevice; label: string; seconds: number | null }[] = [
  { value: "mccb", label: "MCB / MCCB, instantaneous (about 0.02 s)", seconds: 0.02 },
  { value: "delayed", label: "Fuse or MCCB with short-time delay (about 0.1 s)", seconds: 0.1 },
  { value: "relay", label: "ACB / relay-protected feeder (about 0.5 s)", seconds: 0.5 },
  { value: "custom", label: "Custom clearing time", seconds: null },
]

type Inputs = {
  projectName: string
  cableTag: string
  systemVoltage: 230 | 415 | 690
  connectedLoadKw: number
  diversityFactor: number
  powerFactor: number
  cableLength: number
  installMethod: "tray" | "ladder" | "conduit" | "buried" | "underground"
  cableType: "unarmoured" | "armoured"
  material: "cu" | "al"
  insulation: "pvc" | "xlpe"
  coreConfig: "single" | "multi"
  formation: "trefoil" | "flat"
  ambientTemp: number
  grouping: number
  voltageDropLimit: number
  faultLevel: number
  faultDuration: number
  protectiveDevice: ProtectiveDevice
  letThroughKa2s: number
}

// The example load (250 kW) lands on a 120 mm² cable that satisfies ampacity, voltage drop, breaker
// coordination and the short-circuit withstand check at the default fault level and duration below.
// The sizing now checks all four criteria together, so any input that has a standard-size solution
// shows PASS; FAIL only appears when no standard size in the table can satisfy them.
// The default clearing time is 0.02 s (an instantaneous MCB/MCCB). The previous 0.5 s default (a relay-
// protected feeder) made the short-circuit check require 99 to 150 mm² for any load, so every result
// was 120 mm² or larger.
const DEFAULT_INPUTS: Inputs = {
  projectName: "",
  cableTag: "",
  systemVoltage: 415,
  connectedLoadKw: 250,
  diversityFactor: 0.8,
  powerFactor: 0.9,
  cableLength: 50,
  installMethod: "tray",
  cableType: "unarmoured",
  material: "cu",
  insulation: "xlpe",
  coreConfig: "multi",
  formation: "trefoil",
  ambientTemp: 30,
  grouping: 1,
  voltageDropLimit: 5,
  faultLevel: 20,
  faultDuration: 0.02,
  protectiveDevice: "mccb",
  letThroughKa2s: 0,
}

export function LvConductorSizing() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS)

  function update<K extends keyof Inputs>(key: K, value: Inputs[K]) {
    setInputs((prev) => ({ ...prev, [key]: value }))
  }

  const result = useMemo(() => {
    const isSinglePhase = inputs.systemVoltage === 230
    const pf = Math.min(Math.max(inputs.powerFactor, 0.5), 1)
    const demandLoadKw = inputs.connectedLoadKw * Math.min(Math.max(inputs.diversityFactor, 0.1), 1)

    const designCurrent = isSinglePhase
      ? (demandLoadKw * 1000) / (inputs.systemVoltage * pf)
      : (demandLoadKw * 1000) / (Math.sqrt(3) * inputs.systemVoltage * pf)

    const baseTable = CABLE_AMPACITY[inputs.insulation]
    const ambientFactor = interpolateTable(AMBIENT_FACTOR_LV[inputs.insulation], inputs.ambientTemp)
    const groupFactor = groupingFactor(Math.max(Math.round(inputs.grouping), 1))
    const materialFactor = MATERIAL_FACTOR[inputs.material]
    const installFactor = INSTALL_METHOD_FACTOR_LV[inputs.installMethod] ?? 1
    const formationFactor = inputs.coreConfig === "single" ? FORMATION_FACTOR_LV[inputs.formation] : 1.0
    const combined = ambientFactor * groupFactor * materialFactor * installFactor * formationFactor

    const R_PER_MM2 = RESISTIVITY[inputs.material] / 1000
    const X = REACTANCE_PER_KM_LV / 1000
    const phi = Math.acos(pf)
    const vdVolts = (area: number) => {
      const R = R_PER_MM2 / area
      const factor = isSinglePhase ? 2 : Math.sqrt(3)
      return factor * designCurrent * inputs.cableLength * (R * pf + X * Math.sin(phi))
    }

    const breakerRating = BREAKERS.find((b) => b >= designCurrent) ?? null
    const k = SC_K_INSULATED[inputs.material][inputs.insulation]
    const faultCurrentA = inputs.faultLevel * 1000
    // Fault energy: the breaker's let-through I²t when the user supplies it (kA²s from the manufacturer's
    // curves), otherwise the conservative I² × t with no current limiting.
    const faultEnergy =
      inputs.letThroughKa2s > 0 ? inputs.letThroughKa2s * 1e6 : faultCurrentA * faultCurrentA * inputs.faultDuration
    const sMin = Math.sqrt(faultEnergy) / k

    // Size the cable against ALL four criteria, not ampacity alone: the smallest standard size that
    // (1) carries the design current, (2) coordinates with the breaker (Ib <= In <= Iz),
    // (3) keeps voltage drop within the limit and (4) withstands the fault (adiabatic S >= Smin).
    // Each criterion improves monotonically with size, so the answer is the largest of the four
    // individual minimum sizes, and that one is the governing criterion. Picking by ampacity first
    // and then only checking the rest made the tool report FAIL for most real inputs.
    const firstIndex = (ok: (i: number) => boolean) => {
      for (let i = 0; i < CABLE_SIZES_MM2.length; i++) if (ok(i)) return i
      return -1
    }
    const idxAmpacity = firstIndex((i) => baseTable[i] * combined >= designCurrent)
    const idxBreaker =
      breakerRating === null ? -1 : firstIndex((i) => baseTable[i] * combined >= breakerRating)
    const idxVoltageDrop = firstIndex(
      (i) => (vdVolts(CABLE_SIZES_MM2[i]) / inputs.systemVoltage) * 100 <= inputs.voltageDropLimit,
    )
    const idxShortCircuit = firstIndex((i) => CABLE_SIZES_MM2[i] >= sMin)
    const criteria = [
      { name: "Ampacity", index: idxAmpacity },
      { name: "Breaker coordination (Ib ≤ In ≤ Iz)", index: idxBreaker },
      { name: "Voltage drop", index: idxVoltageDrop },
      { name: "Short-circuit withstand", index: idxShortCircuit },
    ]
    const outOfRange = criteria.some((c) => c.index < 0)
    const lastIndex = CABLE_SIZES_MM2.length - 1
    const selectedIndex = outOfRange ? lastIndex : Math.max(...criteria.map((c) => c.index))
    const governing = outOfRange
      ? criteria.filter((c) => c.index < 0).map((c) => c.name).join(", ")
      : criteria.reduce((best, c) => (c.index > best.index ? c : best), criteria[0]).name
    const failedCriteria = criteria.filter((c) => c.index < 0).map((c) => c.name)

    // Show the two requirements separately so a short-circuit-driven size is explained, not mysterious.
    const loadIndexes = [idxAmpacity, idxBreaker, idxVoltageDrop]
    const loadSizeMm2 = loadIndexes.some((i) => i < 0) ? null : CABLE_SIZES_MM2[Math.max(...loadIndexes)]
    const shortCircuitSizeMm2 = idxShortCircuit < 0 ? null : CABLE_SIZES_MM2[idxShortCircuit]

    const size = CABLE_SIZES_MM2[selectedIndex]
    const iz = baseTable[selectedIndex] * combined
    const vd = vdVolts(size)
    const vdPct = (vd / inputs.systemVoltage) * 100
    const vdOk = vdPct <= inputs.voltageDropLimit
    const protectiveDeviceOk = breakerRating !== null && breakerRating <= iz
    const scOk = size >= sMin
    const utilizationPct = (designCurrent / iz) * 100
    const overallPass = !outOfRange && vdOk && scOk && protectiveDeviceOk && utilizationPct <= 100

    return {
      demandLoadKw,
      designCurrent,
      size,
      iz,
      outOfRange,
      vd,
      vdPct,
      vdOk,
      breakerRating,
      protectiveDeviceOk,
      k,
      sMin,
      scOk,
      utilizationPct,
      overallPass,
      governing,
      failedCriteria,
      loadSizeMm2,
      shortCircuitSizeMm2,
    }
  }, [inputs])

  const warnings = useMemo(() => {
    const list: { level: "warn" | "danger"; message: string }[] = []
    if (result.outOfRange)
      list.push({
        level: "danger",
        message: `No standard size in this table satisfies: ${result.failedCriteria.join(", ")}. Consider parallel runs, a busduct, a faster-clearing or current-limiting protective device, or splitting the load.`,
      })
    else if (result.governing.startsWith("Short-circuit"))
      list.push({
        level: "warn",
        message: `The load alone needs ${result.loadSizeMm2} mm², but ${fmt(inputs.faultLevel, 1)} kA for ${fmt(inputs.faultDuration, 2)} s needs at least ${fmt(result.sMin, 1)} mm², so ${result.size} mm² is recommended. Enter the real fault level at this cable's origin, and for a breaker that clears in under about 0.1 s enter its let-through I²t (kA²s) from the manufacturer's curves: a current-limiting breaker lets through far less than fault current squared times time, and the requirement drops sharply.`,
      })
    if (result.utilizationPct > 100) list.push({ level: "danger", message: `Cable utilization at ${fmt(result.utilizationPct, 0)}% — overloaded.` })
    else if (result.utilizationPct >= 90) list.push({ level: "warn", message: `Cable utilization at ${fmt(result.utilizationPct, 0)}% — limited headroom.` })
    if (!result.vdOk) list.push({ level: "danger", message: `Voltage drop ${fmt(result.vdPct, 2)}% exceeds the ${fmt(inputs.voltageDropLimit, 1)}% limit.` })
    if (!result.scOk) list.push({ level: "danger", message: "Selected conductor cross-section is below the adiabatic short-circuit withstand requirement." })
    if (!result.protectiveDeviceOk)
      list.push({ level: "danger", message: "No standard breaker rating satisfies Ib ≤ In ≤ Iz for this cable — resize the cable or split the load." })
    return list
  }, [result, inputs.voltageDropLimit])

  async function handleExportPdf() {
    await exportPdfReport({
      title: "LV Conductor Sizing Report",
      subtitle: `Project: ${inputs.projectName || "-"}    Cable Tag: ${inputs.cableTag || "-"}    ${inputs.systemVoltage} V`,
      filename: `${(inputs.cableTag || "lv-conductor-sizing").replace(/\s+/g, "-")}.pdf`,
      sections: [
        {
          heading: "Design Inputs",
          rows: [
            ["System Voltage", `${inputs.systemVoltage} V`],
            ["Connected Load", `${fmt(inputs.connectedLoadKw)} kW`],
            ["Diversity Factor", `${fmt(inputs.diversityFactor)}`],
            ["Power Factor", `${fmt(inputs.powerFactor)}`],
            ["Cable Length", `${fmt(inputs.cableLength)} m`],
            ["Installation Method", inputs.installMethod],
            ["Cable Type", inputs.cableType],
            ["Material", inputs.material.toUpperCase()],
            ["Insulation", inputs.insulation.toUpperCase()],
            ["Core Configuration", inputs.coreConfig],
            ["Ambient Temperature", `${inputs.ambientTemp} °C`],
            ["Grouping", `${inputs.grouping}`],
            ["Voltage Drop Limit", `${inputs.voltageDropLimit} %`],
            ["Fault Level / Duration", `${inputs.faultLevel} kA / ${inputs.faultDuration} s`],
            ["Protective Device", PROTECTIVE_DEVICES.find((d) => d.value === inputs.protectiveDevice)?.label ?? inputs.protectiveDevice],
            ["Breaker Let-Through I²t", inputs.letThroughKa2s > 0 ? `${inputs.letThroughKa2s} kA²s` : "not entered (conservative I² × t used)"],
          ],
        },
        {
          heading: "Results",
          rows: [
            ["Demand Load", `${fmt(result.demandLoadKw)} kW`],
            ["Design Current", `${fmt(result.designCurrent)} A`],
            ["Current Carrying Capacity (Iz)", `${fmt(result.iz)} A`],
            ["Final Recommended Cable Size", `${result.size} mm²`],
            ["Utilization", `${fmt(result.utilizationPct, 1)} %`],
            ["Voltage Drop", `${fmt(result.vdPct, 2)} %`],
            ["Recommended Breaker Rating", result.breakerRating ? `${result.breakerRating} A` : "> 630 A"],
            ["Short-Circuit Min. Cross-Section", `${fmt(result.sMin, 1)} mm²`],
            ["Size for the Load", result.loadSizeMm2 === null ? "None fits" : `${result.loadSizeMm2} mm²`],
            ["Size for Short-Circuit", result.shortCircuitSizeMm2 === null ? "None fits" : `${result.shortCircuitSizeMm2} mm²`],
            ["Governing Criterion", result.governing],
            ["Overall Compliance", result.overallPass ? "PASS" : "FAIL"],
          ],
        },
      ],
      notes:
        "Indicative preliminary sizing aligned in principle with IEC 60364-5-52/5-54, IS 732 and IS 1255. Verify against manufacturer cable data sheets before final design.",
    })
    toast.success("PDF exported.")
  }

  async function handleExportExcel() {
    await exportExcelReport(`${(inputs.cableTag || "lv-conductor-sizing").replace(/\s+/g, "-")}.xlsx`, [
      {
        name: "Inputs",
        rows: [
          ["Parameter", "Value"],
          ["Project Name", inputs.projectName],
          ["Cable Tag", inputs.cableTag],
          ["System Voltage (V)", inputs.systemVoltage],
          ["Connected Load (kW)", inputs.connectedLoadKw],
          ["Diversity Factor", inputs.diversityFactor],
          ["Power Factor", inputs.powerFactor],
          ["Cable Length (m)", inputs.cableLength],
          ["Installation Method", inputs.installMethod],
          ["Cable Type", inputs.cableType],
          ["Material", inputs.material],
          ["Insulation", inputs.insulation],
          ["Core Configuration", inputs.coreConfig],
          ["Ambient Temperature (°C)", inputs.ambientTemp],
          ["Grouping", inputs.grouping],
          ["Voltage Drop Limit (%)", inputs.voltageDropLimit],
          ["Fault Level (kA)", inputs.faultLevel],
          ["Fault Duration (s)", inputs.faultDuration],
          ["Protective Device", inputs.protectiveDevice],
          ["Breaker Let-Through I²t (kA²s)", inputs.letThroughKa2s],
        ],
      },
      {
        name: "Results",
        rows: [
          ["Result", "Value"],
          ["Demand Load (kW)", result.demandLoadKw],
          ["Design Current (A)", result.designCurrent],
          ["Current Carrying Capacity Iz (A)", result.iz],
          ["Final Recommended Cable Size (mm²)", result.size],
          ["Utilization (%)", result.utilizationPct],
          ["Voltage Drop (%)", result.vdPct],
          ["Recommended Breaker Rating (A)", result.breakerRating ?? ""],
          ["Short-Circuit Min Cross-Section (mm²)", result.sMin],
          ["Size for the Load (mm²)", result.loadSizeMm2 ?? ""],
          ["Size for Short-Circuit (mm²)", result.shortCircuitSizeMm2 ?? ""],
          ["Governing Criterion", result.governing],
          ["Overall Compliance", result.overallPass ? "PASS" : "FAIL"],
        ],
      },
    ])
    toast.success("Excel file exported.")
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 pt-6">
          <div className="space-y-1.5 flex-1 min-w-[180px]">
            <FieldLabel htmlFor="lv-project-name" tip="Free-text project identifier, used for labeling exported reports.">Project Name</FieldLabel>
            <Input id="lv-project-name" value={inputs.projectName} onChange={(e) => update("projectName", e.target.value)} placeholder="e.g. Warehouse Distribution Upgrade" />
          </div>
          <div className="space-y-1.5 flex-1 min-w-[180px]">
            <FieldLabel htmlFor="lv-cable-tag" tip="The cable/circuit reference tag from the schedule.">Cable Tag</FieldLabel>
            <Input id="lv-cable-tag" value={inputs.cableTag} onChange={(e) => update("cableTag", e.target.value)} placeholder="e.g. LV-DB3-01" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleExportPdf} className="gap-1.5 bg-transparent">
              <FileText className="h-4 w-4" /> Export PDF
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleExportExcel} className="gap-1.5 bg-transparent">
              <FileSpreadsheet className="h-4 w-4" /> Export Excel
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="font-sans">Design Inputs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-system-voltage" tip="230V is single-phase; 415V and 690V are three-phase.">System Voltage</FieldLabel>
                <Select value={String(inputs.systemVoltage)} onValueChange={(v) => update("systemVoltage", Number(v) as 230 | 415 | 690)}>
                  <SelectTrigger id="lv-system-voltage" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="230">230 V</SelectItem>
                    <SelectItem value="415">415 V</SelectItem>
                    <SelectItem value="690">690 V</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-connected-load-kw" tip="Sum of the rated capacities of all connected equipment on this circuit.">Connected Load (kW)</FieldLabel>
                <Input id="lv-connected-load-kw" type="number" value={inputs.connectedLoadKw} onChange={(e) => update("connectedLoadKw", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-diversity-factor" tip="Ratio of expected simultaneous demand to connected load. Demand Load = Connected Load × Diversity Factor.">Diversity Factor</FieldLabel>
                <Input id="lv-diversity-factor" type="number" step="0.05" value={inputs.diversityFactor} onChange={(e) => update("diversityFactor", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-power-factor" tip="Load power factor, used to convert kW to design current.">Power Factor</FieldLabel>
                <Input id="lv-power-factor" type="number" step="0.01" value={inputs.powerFactor} onChange={(e) => update("powerFactor", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-cable-length-m" tip="One-way cable length from the distribution board to the load.">Cable Length (m)</FieldLabel>
                <Input id="lv-cable-length-m" type="number" value={inputs.cableLength} onChange={(e) => update("cableLength", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-installation-method" tip="Selects the installation-method derating applied on top of the base ampacity table.">Installation Method</FieldLabel>
                <Select value={inputs.installMethod} onValueChange={(v) => update("installMethod", v as Inputs["installMethod"])}>
                  <SelectTrigger id="lv-installation-method" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tray">Cable Tray</SelectItem>
                    <SelectItem value="ladder">Cable Ladder</SelectItem>
                    <SelectItem value="conduit">Conduit</SelectItem>
                    <SelectItem value="buried">Direct Buried</SelectItem>
                    <SelectItem value="underground">Underground Duct</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-cable-type" tip="Armoured cable adds mechanical/fault protection but does not change core ampacity in this tool.">Cable Type</FieldLabel>
                <Select value={inputs.cableType} onValueChange={(v) => update("cableType", v as Inputs["cableType"])}>
                  <SelectTrigger id="lv-cable-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unarmoured">Unarmoured</SelectItem>
                    <SelectItem value="armoured">Armoured (SWA)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-material" tip="Copper has higher conductivity and needs less cross-section; aluminium is lighter and cheaper per ampere.">Material</FieldLabel>
                <Select value={inputs.material} onValueChange={(v) => update("material", v as Inputs["material"])}>
                  <SelectTrigger id="lv-material" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cu">Copper</SelectItem>
                    <SelectItem value="al">Aluminium</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-insulation" tip="XLPE (90°C) supports higher ampacity than PVC (70°C) for the same size.">Insulation</FieldLabel>
                <Select value={inputs.insulation} onValueChange={(v) => update("insulation", v as Inputs["insulation"])}>
                  <SelectTrigger id="lv-insulation" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pvc">PVC (70°C)</SelectItem>
                    <SelectItem value="xlpe">XLPE (90°C)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-core-configuration" tip="Single-core cables run one conductor per phase; multi-core combines all phases in one cable.">Core Configuration</FieldLabel>
                <Select value={inputs.coreConfig} onValueChange={(v) => update("coreConfig", v as Inputs["coreConfig"])}>
                  <SelectTrigger id="lv-core-configuration" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">Single Core</SelectItem>
                    <SelectItem value="multi">Multi Core</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {inputs.coreConfig === "single" && (
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="lv-formation" tip="Trefoil (bundled) touching formation is the reference case; flat/spaced formation reduces mutual heating and gives a modest rating uplift.">
                    Formation
                  </FieldLabel>
                  <Select value={inputs.formation} onValueChange={(v) => update("formation", v as Inputs["formation"])}>
                    <SelectTrigger id="lv-formation" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="trefoil">Trefoil</SelectItem>
                      <SelectItem value="flat">Flat Formation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-ambient-temperature-c" tip="Air temperature at the installation location.">Ambient Temperature (°C)</FieldLabel>
                <Input id="lv-ambient-temperature-c" type="number" value={inputs.ambientTemp} onChange={(e) => update("ambientTemp", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-grouping-no-of-circuits" tip="Number of loaded circuits grouped together, sharing mutual heating.">Grouping (No. of Circuits)</FieldLabel>
                <Input id="lv-grouping-no-of-circuits" type="number" min={1} value={inputs.grouping} onChange={(e) => update("grouping", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-voltage-drop-limit" tip="Maximum acceptable voltage drop, as a percentage of system voltage.">Voltage Drop Limit (%)</FieldLabel>
                <Input id="lv-voltage-drop-limit" type="number" value={inputs.voltageDropLimit} onChange={(e) => update("voltageDropLimit", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-fault-level-ka" tip="Prospective fault level at the origin of this circuit, used for the adiabatic short-circuit check.">Fault Level (kA)</FieldLabel>
                <Input id="lv-fault-level-ka" type="number" value={inputs.faultLevel} onChange={(e) => update("faultLevel", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-protective-device" tip="Type of protective device upstream of this cable. It pre-fills the clearing time below with an indicative value; a fast-acting breaker clears a fault far sooner than a relay-protected feeder, which is why the short-circuit size depends so strongly on it.">
                  Protective Device
                </FieldLabel>
                <Select
                  value={inputs.protectiveDevice}
                  onValueChange={(v) => {
                    const device = PROTECTIVE_DEVICES.find((d) => d.value === v)
                    setInputs((prev) => ({
                      ...prev,
                      protectiveDevice: v as ProtectiveDevice,
                      faultDuration: device?.seconds ?? prev.faultDuration,
                    }))
                  }}
                >
                  <SelectTrigger id="lv-protective-device" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROTECTIVE_DEVICES.map((d) => (
                      <SelectItem key={d.value} value={d.value}>
                        {d.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-fault-duration-s" tip="Time for the protective device to clear the fault. Editing it switches the device to Custom. Under about 0.1 s the adiabatic check is only a conservative guide; use the device's let-through energy (I²t) for a final design.">Fault Duration (s)</FieldLabel>
                <Input id="lv-fault-duration-s"
                  type="number"
                  step="0.01"
                  value={inputs.faultDuration}
                  onChange={(e) => setInputs((prev) => ({ ...prev, faultDuration: Number(e.target.value), protectiveDevice: "custom" }))}
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="lv-breaker-let-through-i-t-ka-s-optional" tip="Optional. The protective device's let-through energy at the fault level above, from the manufacturer's let-through curves (kA²s). A current-limiting breaker lets through far less than fault current squared times clearing time, so entering it gives a realistic short-circuit size. Leave 0 to use the conservative I² × t.">
                  Breaker Let-Through I²t (kA²s, optional)
                </FieldLabel>
                <Input id="lv-breaker-let-through-i-t-ka-s-optional"
                  type="number"
                  min={0}
                  step="0.1"
                  value={inputs.letThroughKa2s}
                  onChange={(e) => update("letThroughKa2s", Number(e.target.value))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-sans">Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <StatTile label="Demand Load" value={`${fmt(result.demandLoadKw)} kW`} tip="Connected Load × Diversity Factor" />
              <StatTile label="Design Current" value={`${fmt(result.designCurrent)} A`} />
              <StatTile
                label="Final Recommended Cable Size"
                value={`${result.outOfRange ? "> " : ""}${result.size} mm²`}
                tip="Smallest standard size that satisfies ampacity, breaker coordination, voltage drop and short-circuit withstand together"
              />
              <StatTile label="Current Carrying Capacity" value={`${fmt(result.iz)} A`} />
              <StatTile
                label="Size for the Load"
                value={result.loadSizeMm2 === null ? "None fits" : `${result.loadSizeMm2} mm²`}
                tip="Smallest standard size that satisfies ampacity, breaker coordination and voltage drop (ignores short-circuit)"
              />
              <StatTile
                label="Size for Short-Circuit"
                value={result.shortCircuitSizeMm2 === null ? "None fits" : `${result.shortCircuitSizeMm2} mm²`}
                tip="Smallest standard size with S ≥ (Fault Current × √Fault Duration) ÷ K. Depends on the fault level and clearing time you enter"
              />
              <StatTile
                label="Governing Criterion"
                value={result.governing}
                tip="The requirement that sets the cable size; the other three are satisfied at or below this size"
              />
              <StatTile
                label="Utilization"
                value={`${fmt(result.utilizationPct, 1)}%`}
                tone={result.utilizationPct >= 90 ? "bad" : result.utilizationPct >= 80 ? "warn" : "default"}
              />
              <StatTile label="Voltage Drop" value={`${fmt(result.vdPct, 2)}%`} tone={result.vdOk ? "good" : "bad"} />
              <StatTile label="Recommended Breaker" value={result.breakerRating ? `${result.breakerRating} A` : "> 630 A"} />
              <StatTile
                label="Protective Device Compatibility"
                value={result.protectiveDeviceOk ? "Ib ≤ In ≤ Iz OK" : "Non-Compliant"}
                tone={result.protectiveDeviceOk ? "good" : "bad"}
              />
              <StatTile
                label="Short Circuit Check"
                value={`${fmt(result.sMin, 1)} mm² req.`}
                tone={result.scOk ? "good" : "bad"}
                tip="S = √(fault energy) ÷ K, where fault energy = breaker let-through I²t if entered, otherwise (Fault Current)² × Fault Duration"
              />
            </div>
            <PassFailBanner pass={result.overallPass} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <WarningList warnings={warnings} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-sans text-lg">Calculation Formulas &amp; Methodology</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
            <li>Demand Load (kW) = Connected Load × Diversity Factor</li>
            <li>Design Current (A) = (Demand Load × 1000) ÷ (V × PF) for 1φ, or ÷ (√3 × V × PF) for 3φ</li>
            <li>Current Carrying Capacity Iz (A) = Base Ampacity × Ambient Factor × Grouping Factor × Material Factor × Installation Factor × Formation Factor</li>
            <li>Final Recommended Cable Size = smallest standard size that satisfies ampacity (Iz ≥ Ib), breaker coordination (In ≤ Iz), the voltage-drop limit and the short-circuit minimum cross-section together; the largest of those four minimums governs</li>
            <li>Voltage Drop (%) = [k × I × L × (R·cosφ + X·sinφ)] ÷ V × 100 (k = 2 for 1φ, √3 for 3φ)</li>
            <li>Short-Circuit Minimum Cross-Section (mm²) = √(fault energy) ÷ K (IEC 60364), with fault energy = breaker let-through I²t when entered, otherwise (Fault Current)² × Fault Duration</li>
            <li>Protective Device Compatibility: Ib (design current) ≤ In (breaker rating) ≤ Iz (cable capacity)</li>
          </ol>
          <div className="mt-6 text-xs text-muted-foreground bg-muted/40 rounded-lg p-4 leading-relaxed">
            Indicative preliminary sizing tool aligned in principle with IEC 60364-5-52/5-54 and IS 732/IS 1255.
            Verify against manufacturer cable data sheets and the applicable local wiring regulation before final
            design.
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
