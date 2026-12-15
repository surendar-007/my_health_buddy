
"""
Macro calculation utilities for Smart Health Planner.

Protein is calculated from reference weight and activity level.
Carbohydrates and fats share the calories remaining after protein.

These are general planning estimates, not medical prescriptions.

Calories per gram:
    Protein: 4 kcal
    Carbohydrates: 4 kcal
    Fat: 9 kcal
"""


# ---------------------------------------------------------
# PROTEIN RANGES (GRAMS PER KG OF REFERENCE WEIGHT)
# ---------------------------------------------------------

PROTEIN_RANGES = {
    "sedentary": (0.83, 1.2),
    "light": (1.0, 1.6),
    "moderate": (1.6, 2.0),
    "high": (1.6, 2.0),
    "active": (1.6, 2.0),
    "very_active": (1.6, 2.0),
}


# ---------------------------------------------------------
# PRESET RECOMMENDATIONS
# ---------------------------------------------------------

MACRO_PRESETS = {
    "balanced": {
        "name": "Balanced",
        "description": "A balanced carbohydrate and fat distribution.",
        "protein_position": 50,
        "carbs_share": 67,
    },

    "high_protein": {
        "name": "High Protein",
        "description": "Starts protein toward the upper end of your range.",
        "protein_position": 85,
        "carbs_share": 60,
    },

    "low_carb": {
        "name": "Low Carb",
        "description": "Starts with a lower carbohydrate share.",
        "protein_position": 65,
        "carbs_share": 55,
    },

    "low_fat": {
        "name": "Low Fat",
        "description": "Starts with a higher carbohydrate share.",
        "protein_position": 50,
        "carbs_share": 72,
    },
}


GOAL_TO_PRESET = {
    "gain": "balanced",
    "loss": "balanced",
    "maintenance": "balanced",
    "muscle_gain": "balanced",
    "fat_loss": "balanced",
}


# ---------------------------------------------------------
# SLIDER LIMITS
# ---------------------------------------------------------

SLIDER_LIMITS = {
    "protein": {
        "min": 0,
        "max": 100,
    },
    "carbs_share": {
        "min": 20,
        "max": 80,
    },
}


# ---------------------------------------------------------
# GET MACRO PRESET
# ---------------------------------------------------------

def get_macro_preset(preset="balanced"):
    """Return a copy of a macro preset."""

    if preset not in MACRO_PRESETS:
        raise ValueError("Invalid macro preset.")

    return MACRO_PRESETS[preset].copy()


def get_all_macro_presets():
    """Return all available macro presets."""

    return {
        key: value.copy()
        for key, value in MACRO_PRESETS.items()
    }


def get_macro_percentage(goal=None, preset="balanced"):
    """Compatibility helper for retrieving a preset."""

    if preset not in MACRO_PRESETS:
        preset = GOAL_TO_PRESET.get(goal, "balanced")

    return get_macro_preset(preset)


# ---------------------------------------------------------
# CALCULATE SUGAR
# ---------------------------------------------------------

def calculate_sugar_limit(calories):
    """
    Display a reference value equal to 10% of daily calories.

    Sugar is separate from the three main macros.
    """

    sugar_calories = float(calories) * 0.10

    return round(sugar_calories / 4, 1)


# ---------------------------------------------------------
# VALIDATE SLIDER VALUES
# ---------------------------------------------------------

def validate_slider_value(value, name, minimum, maximum):
    """Validate a numeric slider value."""

    try:
        value = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{name} must be a valid number.")

    if not minimum <= value <= maximum:
        raise ValueError(
            f"{name} must be between {minimum} and {maximum}."
        )

    return value


# ---------------------------------------------------------
# CALCULATE MACROS
# ---------------------------------------------------------

def calculate_macros(
    calories,
    goal,
    weight,
    preset="balanced",
    custom_carbs=None,
    custom_protein=None,
    custom_fats=None,
    activity_level="moderate",
    target_weight=None,
):
    """
    Calculate protein from reference weight and activity level.

    Parameters:
        calories:
            Daily calorie target.

        goal:
            gain, loss, or maintenance.

        weight:
            Current body weight in kg.

        preset:
            balanced, high_protein, low_carb, low_fat, or custom.

        custom_carbs:
            Carbohydrate share of the remaining calories (20-80).

        custom_protein:
            Protein slider position (0-100).

        activity_level:
            sedentary, light, moderate, high, active, very_active.

        target_weight:
            Selected target weight. Used for gain/loss.

    Returns:
        Macro grams, calorie percentages, and slider settings.
    """

    try:
        calories = float(calories)
        weight = float(weight)

        if target_weight is not None:
            target_weight = float(target_weight)

    except (TypeError, ValueError):
        raise ValueError(
            "Calories and weight values must be valid numbers."
        )

    if calories <= 0:
        raise ValueError("Calories must be greater than zero.")

    if weight <= 0:
        raise ValueError("Weight must be greater than zero.")

    if target_weight is not None and target_weight <= 0:
        raise ValueError("Target weight must be greater than zero.")

    # -----------------------------------------------------
    # REFERENCE WEIGHT
    # -----------------------------------------------------

    if goal == "maintenance":
        reference_weight = weight
    else:
        reference_weight = (
            target_weight if target_weight is not None else weight
        )

    # -----------------------------------------------------
    # ACTIVITY LEVEL
    # -----------------------------------------------------

    if activity_level not in PROTEIN_RANGES:
        raise ValueError("Invalid activity level.")

    minimum_factor, maximum_factor = PROTEIN_RANGES[
        activity_level
    ]

    minimum_protein = reference_weight * minimum_factor
    maximum_protein = reference_weight * maximum_factor

    # -----------------------------------------------------
    # PRESET
    # -----------------------------------------------------

    if preset == "custom":
        macro_name = "Custom"
        macro_description = "Your customized macro distribution."

        default_protein_position = 50
        default_carbs_share = 67

    else:
        if preset not in MACRO_PRESETS:
            preset = GOAL_TO_PRESET.get(goal, "balanced")

        selected_preset = get_macro_preset(preset)

        macro_name = selected_preset["name"]
        macro_description = selected_preset["description"]

        default_protein_position = selected_preset[
            "protein_position"
        ]

        default_carbs_share = selected_preset["carbs_share"]

    # -----------------------------------------------------
    # PROTEIN SLIDER
    # -----------------------------------------------------

    protein_position = (
        default_protein_position
        if custom_protein is None
        else validate_slider_value(
            custom_protein,
            "Protein slider",
            SLIDER_LIMITS["protein"]["min"],
            SLIDER_LIMITS["protein"]["max"],
        )
    )

    protein_grams = minimum_protein + (
        (protein_position / 100)
        * (maximum_protein - minimum_protein)
    )

    protein_calories = protein_grams * 4

    # -----------------------------------------------------
    # REMAINING CALORIES
    # -----------------------------------------------------

    remaining_calories = calories - protein_calories

    if remaining_calories <= 0:
        raise ValueError(
            "The protein target uses all available calories. "
            "Reduce the protein slider or review the daily calorie target."
        )

    # -----------------------------------------------------
    # CARBOHYDRATE SLIDER
    # -----------------------------------------------------

    carbs_share = (
        default_carbs_share
        if custom_carbs is None
        else validate_slider_value(
            custom_carbs,
            "Carbohydrate slider",
            SLIDER_LIMITS["carbs_share"]["min"],
            SLIDER_LIMITS["carbs_share"]["max"],
        )
    )

    fats_share = 100 - carbs_share

    # -----------------------------------------------------
    # REMAINING CALORIES DISTRIBUTION
    # -----------------------------------------------------

    carb_calories = remaining_calories * carbs_share / 100
    fat_calories = remaining_calories * fats_share / 100

    carb_grams = carb_calories / 4
    fat_grams = fat_calories / 9

    # -----------------------------------------------------
    # TOTAL CALORIE PERCENTAGES
    # -----------------------------------------------------

    protein_percentage = protein_calories / calories * 100
    carbs_percentage = carb_calories / calories * 100
    fats_percentage = fat_calories / calories * 100

    # -----------------------------------------------------
    # SUGAR
    # -----------------------------------------------------

    sugar_grams = calculate_sugar_limit(calories)

    # -----------------------------------------------------
    # RETURN
    # -----------------------------------------------------

    return {
        "calories": round(calories, 1),

        "preset": preset,
        "name": macro_name,
        "description": macro_description,

        "reference_weight": round(reference_weight, 1),

        "protein_range": {
            "minimum_factor": minimum_factor,
            "maximum_factor": maximum_factor,
            "minimum_grams": round(minimum_protein, 1),
            "maximum_grams": round(maximum_protein, 1),
        },

        "slider_settings": {
            "protein": round(protein_position, 1),
            "carbs": round(carbs_share, 1),
            "fats": round(fats_share, 1),
        },

        "percentages": {
            "carbs": round(carbs_percentage, 1),
            "protein": round(protein_percentage, 1),
            "fats": round(fats_percentage, 1),
        },

        "protein": {
            "percentage": round(protein_percentage, 1),
            "grams": round(protein_grams, 1),
        },

        "carbs": {
            "percentage": round(carbs_percentage, 1),
            "grams": round(carb_grams, 1),
        },

        "fats": {
            "percentage": round(fats_percentage, 1),
            "grams": round(fat_grams, 1),
        },

        "sugar": {
            "grams": sugar_grams,
            "percentage_of_calories": 10,
            "adjustable": False,
        },
    }
