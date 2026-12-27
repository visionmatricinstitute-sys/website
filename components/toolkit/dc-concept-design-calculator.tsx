"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DC_DEFAULTS, designDataCenter, validateDcInputs, type DcInputs, type Redundancy } from "@/lib/dc-design"
import { fmt } from "./toolkit-constants"

const FIELDS: [Exclude<keyof DcInputs, "redundancy">, string][] = [
  ["racks", "Number of racks"],
  ["kwPerRack", "Load per rack (kW)"],
  ["growthPct", "Future growth (%)"],
  ["upsModuleKw", "UPS module rating (kW)"],
  ["upsEfficiency", "UPS efficiency (0-1)"],
  ["rechargePct", "Battery recharge load (%)"],
  ["autonomyMin", "Battery backup (minutes)"],
  ["usableBatteryFraction", "Usable battery fraction (0-1)"],
  ["batteryAgeingFactor", "Battery ageing factor (0-1)"],
  ["coolingKwPerItKw", "Cooling kW per IT kW"],
  ["auxPct", "Lighting and auxiliary (%)"],
  ["powerFactor", "Facility power factor"],
  ["maxLoadingPct", "Max transformer/DG loading (%)"],
  ["lvVoltage", "LV voltage (V)"],
  ["impedancePct", "Transformer impedance (%)"],
]

export function DcConceptDesignCalculator() {
  const [inputs, setInputs] = useState<DcInputs>(DC_DEFAULTS)
  const error = validateDcInputs(inputs)
  const r = error ? null : designDataCenter(inputs)

  const rows: [string, string, string][] = r
    ? [
        ["IT load", "racks × kW per rack", `${fmt(r.itKw, 0)} kW`],
        ["Design IT load", "IT load × (1 + growth)", `${fmt(r.designItKw, 0)} kW`],
        [
          `UPS modules (${inputs.redundancy})`,
          "duty = design IT load ÷ module rating, rounded up",
          `${r.upsInstalledModules} × ${inputs.upsModuleKw} kW (${r.upsDutyModules} duty)`,
        ],
        ["Battery energy, one system", "load × hours ÷ (efficiency × usable × ageing)", `${fmt(r.batteryKwh, 0)} kWh`],
        ["UPS input", "load ÷ efficiency + recharge", `${fmt(r.upsInputKw, 0)} kW`],
        ["Cooling", "design IT load × cooling ratio", `${fmt(r.coolingKw, 0)} kW`],
        ["Lighting and auxiliary", "design IT load × auxiliary %", `${fmt(r.auxKw, 0)} kW`],
        ["Facility peak demand", "UPS input + cooling + auxiliary", `${fmt(r.facilityKw, 0)} kW / ${fmt(r.facilityKva, 0)} kVA`],
        ["Peak demand ÷ IT load", "not the same as annual PUE", fmt(r.peakToItRatio)],
        [
          `Transformers (${inputs.redundancy})`,
          "facility kVA within loading limit",
          `${r.transformer.installedUnits} × ${r.transformer.unitKva} kVA (${r.transformer.dutyUnits} duty)`,
        ],
        [
          `Generators (${inputs.redundancy})`,
          "facility kW ÷ 0.8 within loading limit",
          `${r.generator.installedUnits} × ${r.generator.unitKva} kVA (${r.generator.dutyUnits} duty)`,
        ],
        ["Transformer LV full-load current", "kVA ÷ (√3 × V)", `${fmt(r.transformerFlcA, 0)} A`],
        ["LV main breaker", "next standard frame above full-load current", r.mainBreakerA ? `${r.mainBreakerA} A` : "Above 6300 A: split the bus"],
        ["Fault level at LV terminals", "full-load current ÷ impedance (one transformer, infinite source)", `${fmt(r.faultKa, 1)} kA`],
      ]
    : []

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="font-sans">Design basis</CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="dc-redundancy">Redundancy</Label>
            <Select value={inputs.redundancy} onValueChange={(v) => setInputs({ ...inputs, redundancy: v as Redundancy })}>
              <SelectTrigger id="dc-redundancy" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="N">N</SelectItem>
                <SelectItem value="N+1">N+1</SelectItem>
                <SelectItem value="2N">2N</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {FIELDS.map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`dc-${key}`}>{label}</Label>
              <Input
                id={`dc-${key}`}
                type="number"
                step="any"
                value={Number.isNaN(inputs[key]) ? "" : inputs[key]}
                onChange={(e) => setInputs({ ...inputs, [key]: e.target.value === "" ? NaN : Number(e.target.value) })}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-sans">Calculation sheet</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <p role="alert" className="text-sm text-destructive">{error}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-border">
                    <th className="py-2 pr-4">Item</th>
                    <th className="py-2 pr-4">Basis</th>
                    <th className="py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([item, basis, result]) => (
                    <tr key={item} className="border-b border-border align-top">
                      <td className="py-2 pr-4 font-medium">{item}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{basis}</td>
                      <td className="py-2 font-semibold">{result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-sm text-muted-foreground font-serif mt-4">
            Concept-stage estimate only. It does not cover motor starting, harmonics, temperature or altitude
            derating, cable sizing or protection coordination. A qualified electrical engineer must verify every
            result against the applicable standards before design or procurement.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
