
import { useEffect, useMemo, useState } from "react"
import {
  Sliders,
  Loader2,
  Lock,
} from "lucide-react"

import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { NumberField } from "@/components/ui/NumberField"
import { cn } from "@/lib/utils"

import type {
  Goal,
  MacroPreset,
  MacroSliderSettings,
} from "@/lib/types"

interface Props {
  currentWeight: number
  height: number
  currentTargetWeight: number
  currentRate: number
  loading: boolean
  updated: boolean

  macroPreset: MacroPreset
  macroSliderSettings: MacroSliderSettings

  onUpdate: (
    goal: Goal,
    targetWeight: number,
    rate: number,
    macroPreset: MacroPreset,
    customCarbs?: number,
    customProtein?: number,
    customFats?: number,
  ) => void
}

const RATE_PRESETS = [
  0.25,
  0.5,
  0.75,
]

export function CustomizeSection({
  currentWeight,
  height,
  currentTargetWeight,
  currentRate,
  loading,
  updated,
  macroPreset,
  macroSliderSettings,
  onUpdate,
}: Props) {
  // HEALTHY WEIGHT RANGE

  const healthyMin =
    18.5 * Math.pow(height / 100, 2)

  const healthyMax =
    24.9 * Math.pow(height / 100, 2)

  // CURRENT BMI

  const currentBmi =
    height > 0
      ? currentWeight / Math.pow(height / 100, 2)
      : 0

  // GOAL RESTRICTIONS

  const isUnderweight =
    currentBmi > 0 && currentBmi < 18.5

  const isOverweight =
    currentBmi >= 25

  const gainDisabled = isOverweight
  const lossDisabled = isUnderweight

  // INITIAL GOAL

  const initialGoal: Goal =
    currentTargetWeight > currentWeight
      ? "gain"
      : currentTargetWeight < currentWeight
        ? "loss"
        : "maintenance"

  const [goal, setGoal] =
    useState<Goal>(initialGoal)

  const [targetWeight, setTargetWeight] =
    useState(String(currentTargetWeight))

  const [ratePreset, setRatePreset] =
    useState<number | "custom">(
      RATE_PRESETS.includes(currentRate)
        ? currentRate
        : "custom",
    )

  const [customRate, setCustomRate] =
    useState(
      currentRate > 0
        ? String(currentRate)
        : "0.5",
    )

  // TARGET BMI

  const targetBmi = useMemo(() => {
    const target = Number(targetWeight)

    if (
      !Number.isFinite(target) ||
      target <= 0 ||
      height <= 0
    ) {
      return null
    }

    const heightM = height / 100

    return (
      Math.round(
        (target / (heightM * heightM)) * 10,
      ) / 10
    )
  }, [targetWeight, height])

  // GOAL SELECTION

  function handleGoalChange(nextGoal: Goal) {
    if (nextGoal === "gain" && gainDisabled) {
      return
    }

    if (nextGoal === "loss" && lossDisabled) {
      return
    }

    setGoal(nextGoal)

    if (nextGoal === "maintenance") {
      setTargetWeight(
        String(Math.round(currentWeight * 10) / 10),
      )
      return
    }

    if (nextGoal === "gain") {
      const nextTarget = Math.min(
        healthyMax,
        Math.round((currentWeight + 0.5) * 10) / 10,
      )

      setTargetWeight(String(nextTarget))
      return
    }

    if (nextGoal === "loss") {
      const nextTarget = Math.max(
        healthyMin,
        Math.round((currentWeight - 0.5) * 10) / 10,
      )

      setTargetWeight(String(nextTarget))
    }
  }

  // MAINTENANCE TARGET

  useEffect(() => {
    if (
      height <= 0 ||
      currentWeight <= 0 ||
      goal !== "maintenance"
    ) {
      return
    }

    const maintenanceTarget =
      Math.round(currentWeight * 10) / 10

    if (Number(targetWeight) !== maintenanceTarget) {
      setTargetWeight(String(maintenanceTarget))
    }
  }, [
    goal,
    currentWeight,
    height,
    targetWeight,
  ])

  // VALIDATION

  const targetNum = Number(targetWeight)

  const resolvedRate =
    ratePreset === "custom"
      ? Number(customRate)
      : ratePreset

  const validNumber =
    Number.isFinite(targetNum) &&
    targetNum > 0

  const validRange =
    validNumber &&
    (
      goal === "gain"
        ? targetNum <= healthyMax
        : goal === "loss"
          ? targetNum >= healthyMin
          : true
    )

  const validGoal =
    goal === "gain"
      ? targetNum > currentWeight
      : goal === "loss"
        ? targetNum < currentWeight
        : targetNum === currentWeight

  const validTarget =
    validRange && validGoal

  const validRate =
    goal === "maintenance"
      ? true
      : Number.isFinite(resolvedRate) &&
        resolvedRate > 0 &&
        resolvedRate <= 0.75

  const valid =
    validTarget && validRate

  // SUBMIT

  function handleUpdate() {
    if (!valid || loading) {
      return
    }

    // Send slider values only when Custom is selected.
    if (macroPreset === "custom") {
      onUpdate(
        goal,
        targetNum,
        resolvedRate,
        macroPreset,
        macroSliderSettings.carbs,
        macroSliderSettings.protein,
        macroSliderSettings.fats,
      )
    } else {
      onUpdate(
        goal,
        targetNum,
        resolvedRate,
        macroPreset,
      )
    }
  }

  return (
    <Card className="w-full animate-fade-up space-y-6">
      {/* HEADER */}

      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-raised text-primary">
          <Sliders className="h-4 w-4" />
        </span>

        <div>
          <h2 className="text-lg font-bold">
            Set Your Goal
          </h2>

          <p className="text-sm text-muted">
            Customize your target and nutrition plan
          </p>
        </div>
      </div>

      {/* GOAL */}

      <div className="space-y-2.5">
        <span className="text-sm font-medium text-muted">
          Goal
        </span>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["gain", "Gain Weight", gainDisabled],
              ["loss", "Lose Weight", lossDisabled],
              ["maintenance", "Maintain", false],
            ] as const
          ).map(([value, label, disabled]) => (
            <button
              key={value}
              type="button"
              disabled={disabled}
              aria-disabled={disabled}
              onClick={() => handleGoalChange(value)}
              className={cn(
                "relative rounded-2xl border px-2 py-3 text-sm font-semibold transition-all",
                disabled
                  ? "cursor-not-allowed border-border bg-surface-raised text-muted/40 opacity-60"
                  : goal === value
                    ? "border-primary/70 bg-primary/10 text-primary"
                    : "border-border bg-surface text-muted hover:text-foreground",
              )}
            >
              <span className="flex items-center justify-center gap-1.5">
                {disabled && (
                  <Lock className="h-3 w-3" aria-hidden />
                )}

                {label}
              </span>

              {disabled && (
                <span className="mt-1 block text-[9px] font-medium opacity-70">
                  Not recommended
                </span>
              )}
            </button>
          ))}
        </div>

        {isUnderweight && (
          <p className="text-xs text-muted">
            💡 Weight loss is not recommended while you are underweight.
          </p>
        )}

        {isOverweight && (
          <p className="text-xs text-muted">
            💡 Weight gain is not recommended while you are above the healthy BMI range.
          </p>
        )}
      </div>

      {/* TARGET WEIGHT */}

      <div className="space-y-2">
        <NumberField
          label="Target weight"
          unit="kg"
          min={
            goal === "loss"
              ? healthyMin
              : currentWeight
          }
          max={
            goal === "gain"
              ? healthyMax
              : currentWeight
          }
          step={0.1}
          value={targetWeight}
          onChange={(event) =>
            setTargetWeight(event.target.value)
          }
        />

        {targetBmi !== null && (
          <div className="rounded-2xl bg-surface-raised px-4 py-3">
            <span className="text-sm text-muted">
              Target BMI
            </span>

            <span className="ml-2 font-bold text-primary">
              {targetBmi.toFixed(1)}
            </span>
          </div>
        )}

        <p className="text-xs text-muted">
          Healthy weight range:{" "}
          {healthyMin.toFixed(1)}
          –
          {healthyMax.toFixed(1)} kg
        </p>
      </div>

      {/* RATE */}

      {goal !== "maintenance" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted">
              Weight change rate
            </span>

            <span className="text-xs text-muted">
              Maximum 0.75 kg/week
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {RATE_PRESETS.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setRatePreset(rate)}
                className={cn(
                  "rounded-2xl border px-2 py-3 text-sm font-semibold transition-all",
                  ratePreset === rate
                    ? "border-primary/70 bg-primary/10 text-primary"
                    : "border-border bg-surface text-muted hover:text-foreground",
                )}
              >
                {rate}

                <span className="block text-[10px] font-medium opacity-70">
                  kg/wk
                </span>

                {rate === 0.75 && (
                  <span className="mt-1 block text-[9px] text-amber-600">
                    Not recommended
                  </span>
                )}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setRatePreset("custom")}
              className={cn(
                "rounded-2xl border px-2 py-3 text-sm font-semibold transition-all",
                ratePreset === "custom"
                  ? "border-primary/70 bg-primary/10 text-primary"
                  : "border-border bg-surface text-muted hover:text-foreground",
              )}
            >
              Custom

              <span className="block text-[10px] font-medium opacity-70">
                kg/wk
              </span>
            </button>
          </div>

          {ratePreset === "custom" && (
            <NumberField
              label="Custom rate"
              unit="kg/wk"
              step={0.05}
              min={0.05}
              max={0.75}
              value={customRate}
              onChange={(event) =>
                setCustomRate(event.target.value)
              }
            />
          )}
        </div>
      )}

      {/* UPDATE BUTTON */}

      <Button
        type="button"
        className={cn(
          "w-full",
          valid && !loading && "cursor-pointer",
        )}
        size="lg"
        disabled={!valid || loading}
        onClick={handleUpdate}
      >
        {loading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Updating…
          </>
        ) : updated ? (
          "Plan Updated ✓"
        ) : (
          "Update My Plan"
        )}
      </Button>
    </Card>
  )
}
