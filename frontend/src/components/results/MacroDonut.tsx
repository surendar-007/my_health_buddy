
import { useEffect, useState } from "react"

import { Card } from "@/components/ui/Card"

import type {
  Macros,
  MacroPreset,
  MacroSliderSettings,
} from "@/lib/types"

interface Props {
  macros: Macros
  dailyCalories: number
  selectedPreset: MacroPreset
  onPresetChange: (preset: MacroPreset) => void
  sliderSettings?: MacroSliderSettings
  onSliderChange?: (settings: MacroSliderSettings) => void
}

const COLORS = {
  protein: "oklch(0.78 0.16 155)",
  carbs: "oklch(0.72 0.14 205)",
  fats: "oklch(0.8 0.14 85)",
}

const PROTEIN_MIN = 0
const PROTEIN_MAX = 100
const SHARE_MIN = 20
const SHARE_MAX = 80

type PresetOption = {
  id: MacroPreset
  label: string
  proteinPosition: number
  carbsShare: number
}

const PRESETS: PresetOption[] = [
  {
    id: "balanced",
    label: "Balanced",
    proteinPosition: 50,
    carbsShare: 67,
  },
  {
    id: "low_carb",
    label: "Low carb",
    proteinPosition: 65,
    carbsShare: 55,
  },
  {
    id: "low_fat",
    label: "Low fat",
    proteinPosition: 50,
    carbsShare: 72,
  },
  {
    id: "high_protein",
    label: "High protein",
    proteinPosition: 85,
    carbsShare: 60,
  },
]

const DEFAULT_SETTINGS: MacroSliderSettings = {
  protein: 50,
  carbs: 67,
  fats: 33,
}

export function MacroDonut({
  macros,
  dailyCalories,
  selectedPreset,
  onPresetChange,
  sliderSettings,
  onSliderChange,
}: Props) {
  const [customSettings, setCustomSettings] =
    useState<MacroSliderSettings>(
      sliderSettings ?? DEFAULT_SETTINGS,
    )

  useEffect(() => {
    if (sliderSettings) {
      setCustomSettings(sliderSettings)
    }
  }, [sliderSettings])

  const activePreset = PRESETS.find(
    (preset) => preset.id === selectedPreset,
  )

  const settings =
    selectedPreset === "custom"
      ? customSettings
      : activePreset
        ? {
            protein: activePreset.proteinPosition,
            carbs: activePreset.carbsShare,
            fats: 100 - activePreset.carbsShare,
          }
        : DEFAULT_SETTINGS

  const proteinPosition = Math.min(
    PROTEIN_MAX,
    Math.max(PROTEIN_MIN, settings.protein),
  )

  const carbsShare = Math.min(
    SHARE_MAX,
    Math.max(SHARE_MIN, settings.carbs),
  )

  const fatsShare = 100 - carbsShare

  // WEIGHT-BASED PROTEIN

  const minimumProtein =
    macros.protein_range.minimum_grams

  const maximumProtein =
    macros.protein_range.maximum_grams

  const proteinGrams =
    minimumProtein +
    (proteinPosition / 100) *
      (maximumProtein - minimumProtein)

  // REMAINING CALORIES

  const proteinCalories = proteinGrams * 4

  const remainingCalories = Math.max(
    0,
    dailyCalories - proteinCalories,
  )

  const carbsGrams =
    (remainingCalories * carbsShare) / 100 / 4

  const fatsGrams =
    (remainingCalories * fatsShare) / 100 / 9

  // ACTUAL CALORIE DISTRIBUTION

  const totalMacroCalories =
    proteinCalories +
    carbsGrams * 4 +
    fatsGrams * 9

  const segments = [
    {
      key: "protein",
      label: "Protein",
      grams: proteinGrams,
      calories: proteinCalories,
      color: COLORS.protein,
    },
    {
      key: "carbs",
      label: "Carbs",
      grams: carbsGrams,
      calories: carbsGrams * 4,
      color: COLORS.carbs,
    },
    {
      key: "fats",
      label: "Fats",
      grams: fatsGrams,
      calories: fatsGrams * 9,
      color: COLORS.fats,
    },
  ].map((segment) => ({
    ...segment,
    pct:
      totalMacroCalories > 0
        ? (segment.calories / totalMacroCalories) * 100
        : 0,
  }))

  // PRESET SELECTION

  function selectPreset(preset: MacroPreset) {
    onPresetChange(preset)
  }

  // SYNCHRONIZED CUSTOM SLIDERS

  function updateCustomSettings(
    nextSettings: MacroSliderSettings,
  ) {
    setCustomSettings(nextSettings)
    onSliderChange?.(nextSettings)
  }

  function updateProtein(value: number) {
    const nextProtein = Math.min(
      PROTEIN_MAX,
      Math.max(PROTEIN_MIN, value),
    )

    updateCustomSettings({
      protein: nextProtein,
      carbs: carbsShare,
      fats: fatsShare,
    })
  }

  function updateCarbs(value: number) {
    const nextCarbs = Math.min(
      SHARE_MAX,
      Math.max(SHARE_MIN, value),
    )

    updateCustomSettings({
      protein: proteinPosition,
      carbs: nextCarbs,
      fats: 100 - nextCarbs,
    })
  }

  function updateFats(value: number) {
    const nextFats = Math.min(
      SHARE_MAX,
      Math.max(SHARE_MIN, value),
    )

    const nextCarbs = 100 - nextFats

    updateCustomSettings({
      protein: proteinPosition,
      carbs: nextCarbs,
      fats: nextFats,
    })
  }

  // DONUT

  const radius = 60
  const circumference = 2 * Math.PI * radius

  let offset = 0

  return (
    <Card className="animate-fade-up space-y-5">
      {/* HEADER */}

      <div>
        <p className="text-sm font-medium text-muted">
          Macronutrients
        </p>

        <p className="mt-1 text-xs text-muted">
          Choose your preferred macro distribution.
        </p>
      </div>

      {/* PRESETS */}

      <div className="space-y-3">
        <p className="text-sm font-medium">
          Macro preference
        </p>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => selectPreset(preset.id)}
              className={`rounded-2xl border px-3 py-3 text-sm font-semibold transition-all ${
                selectedPreset === preset.id
                  ? "border-primary/70 bg-primary/10 text-primary"
                  : "border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              {preset.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => selectPreset("custom")}
            className={`col-span-2 rounded-2xl border px-3 py-3 text-sm font-semibold transition-all sm:col-span-1 ${
              selectedPreset === "custom"
                ? "border-primary/70 bg-primary/10 text-primary"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            Custom
          </button>
        </div>
      </div>

      {/* CUSTOM SLIDERS */}

      {selectedPreset === "custom" && onSliderChange && (
        <div className="space-y-5 rounded-3xl bg-surface-raised p-4">
          {/* PROTEIN */}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="macro-protein-slider"
                className="font-medium"
              >
                Protein
              </label>

              <strong className="tabular-nums text-primary">
                {proteinGrams.toFixed(1)} g/day
              </strong>
            </div>

            <input
              id="macro-protein-slider"
              type="range"
              min={PROTEIN_MIN}
              max={PROTEIN_MAX}
              step="1"
              value={proteinPosition}
              onChange={(event) =>
                updateProtein(Number(event.target.value))
              }
              className="w-full accent-[var(--color-primary)]"
            />

            <div className="flex justify-between text-xs tabular-nums text-muted">
              <span>
                Min: {minimumProtein.toFixed(1)} g
              </span>

              <span>
                Max: {maximumProtein.toFixed(1)} g
              </span>
            </div>

            <p className="text-xs text-muted">
              Based on your reference weight and activity level.
            </p>
          </div>

          {/* CARBS */}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="macro-carbs-slider"
                className="font-medium"
              >
                Carbs
              </label>

              <strong className="tabular-nums">
                {carbsShare.toFixed(1)}% of remaining calories
              </strong>
            </div>

            <input
              id="macro-carbs-slider"
              type="range"
              min={SHARE_MIN}
              max={SHARE_MAX}
              step="1"
              value={carbsShare}
              onChange={(event) =>
                updateCarbs(Number(event.target.value))
              }
              className="w-full accent-[var(--color-primary)]"
            />
          </div>

          {/* FATS */}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="macro-fats-slider"
                className="font-medium"
              >
                Fats
              </label>

              <strong className="tabular-nums">
                {fatsShare.toFixed(1)}% of remaining calories
              </strong>
            </div>

            <input
              id="macro-fats-slider"
              type="range"
              min={SHARE_MIN}
              max={SHARE_MAX}
              step="1"
              value={fatsShare}
              onChange={(event) =>
                updateFats(Number(event.target.value))
              }
              className="w-full accent-[var(--color-primary)]"
            />
          </div>
        </div>
      )}

      {/* DONUT + VALUES */}

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
        <div className="relative shrink-0">
          <svg
            width="144"
            height="144"
            viewBox="0 0 160 160"
            className="-rotate-90"
          >
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="var(--color-surface-raised)"
              strokeWidth="18"
            />

            {segments.map((segment) => {
              const length =
                (segment.pct / 100) * circumference

              const element = (
                <circle
                  key={segment.key}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="18"
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                  style={{
                    transition:
                      "stroke-dasharray 0.5s ease, stroke-dashoffset 0.5s ease",
                  }}
                />
              )

              offset += length

              return element
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold tabular-nums leading-none">
              {dailyCalories.toLocaleString()}
            </span>

            <span className="mt-1 text-xs text-muted">
              kcal / day
            </span>
          </div>
        </div>

        <ul className="w-full flex-1 space-y-2.5">
          {segments.map((segment) => (
            <li
              key={segment.key}
              className="flex items-center justify-between rounded-2xl bg-surface-raised px-3 py-2.5"
            >
              <span className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    backgroundColor: segment.color,
                  }}
                />

                <span className="font-medium">
                  {segment.label}
                </span>
              </span>

              <span className="flex items-baseline gap-2">
                <span className="font-bold tabular-nums">
                  {segment.grams.toFixed(1)} g
                </span>

                <span className="text-sm text-muted">
                  {segment.pct.toFixed(1)}%
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}
