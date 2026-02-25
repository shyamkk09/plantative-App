"""
advisory.py – Comprehensive agricultural advisory engine.
Hackathon bonus: weather hook, insurance risk scoring, multilingual summary stub.
"""

from typing import Optional

# ── Fertilizer & Irrigation Plans ─────────────────────────────────────────────

FERTILIZER_PLAN = {
    "paddy": {
        "early":     "Basal: 25% N + full P + 25% K with FYM 5–7 tons/acre at transplanting. Apply Zinc sulphate 10 kg/acre if deficient.",
        "mid":       "Top dress 25–30% N at maximum tillering (30–35 DAT). Apply micronutrient mix if yellowing observed.",
        "flowering": "Apply remaining N split at panicle initiation and heading. Supplement with 2% KNO₃ foliar spray.",
        "maturity":  "No fertilizer. Ensure proper drainage. Avoid lodging. Harvest at 20–25% grain moisture.",
    },
    "wheat": {
        "early":     "Basal: 1/2 N + full P + full K at sowing. Apply sulfur 20 kg/acre if soil test indicates deficiency.",
        "mid":       "Top dress 1/4 N at CRI (20–25 DAS). Split remaining 1/4 at jointing for better grain filling.",
        "flowering": "Apply 0.5% zinc sulfate foliar spray at ear emergence if necrosis seen.",
        "maturity":  "No fertilizer. Monitor for aphid and terminal heat stress.",
    },
    "corn": {
        "early":     "Basal NPK 40:20:20 kg/acre. Apply starter N 20 kg/acre for early vigor.",
        "mid":       "Top dress 40% N at V6 (6-leaf stage). Side-dress remaining at V10.",
        "flowering": "Foliar spray 2% urea if crop shows N deficiency at tasseling. Critical—no stress allowed.",
        "maturity":  "No fertilizer. Reduce irrigation to trigger natural senescence and improve test weight.",
    },
    "cotton": {
        "early":     "Basal 25% N + full P + 25% K at sowing. Apply boron 0.5 kg/acre to improve flower retention.",
        "mid":       "Top dress 50% N in 2 equal splits at 30 and 60 DAS. Avoid excess N.",
        "flowering": "Apply extra K (0.5% KNO₃ foliar) at first square; promotes boll development.",
        "maturity":  "No fertilizer. Use ethephon for uniform boll opening if needed.",
    },
}

IRRIGATION_PLAN = {
    "paddy": {
        "early":     "Maintain 2–3 cm standing water after transplanting. Avoid deep flooding in first 2 weeks.",
        "mid":       "Alternate Wetting & Drying (AWD): irrigate when hairline cracks appear. Saves 30% water.",
        "flowering": "No water stress at panicle initiation/heading. Maintain 3–5 cm depth.",
        "maturity":  "Drain field 10–15 days before harvest for better combine access.",
    },
    "wheat": {
        "early":     "First irrigation at CRI (21 DAS). Use sprinkler if soil is sandy.",
        "mid":       "Irrigate at tillering and jointing. Each irrigation ~40 mm depth.",
        "flowering": "Critical irrigation at heading (flag leaf) and grain filling. Avoid lodging.",
        "maturity":  "Stop 10–15 days before harvest. Watch for waterlogging in heavy soils.",
    },
    "corn": {
        "early":     "Light germination irrigation. Avoid overwatering—leads to damping off.",
        "mid":       "Irrigate every 6–8 days at knee-high stage. Drip preferred.",
        "flowering": "CRITICAL at tasseling/silking. Daily if hot/dry. Even 1-day stress = 5–10% yield loss.",
        "maturity":  "Reduce frequency. Harvest at 25–30% grain moisture for dry storage.",
    },
    "cotton": {
        "early":     "Light pre-sowing irrigation + one post-sowing irrigation for uniform stand.",
        "mid":       "Every 7–10 days depending on soil; avoid standing water.",
        "flowering": "Critical at flowering and boll development. Drip at 40–50% ET is optimal.",
        "maturity":  "Reduce irrigation near last pickings to avoid vegetative regrowth.",
    },
}

# ── Disease Advice & Pesticides ────────────────────────────────────────────────

DISEASE_REMEDY = {
    "healthy": "Crop appears healthy ✅. No pesticide required. Schedule scouting every 7 days.",
    "blast": (
        "🔴 Blast detected.\n"
        "- Remove heavily infected clumps/leaves immediately.\n"
        "- Spray Tricyclazole 75% WP @ 0.6 g/L or Isoprothiolane 40% EC @ 1.5 mL/L.\n"
        "- Avoid excess nitrogen and dense canopy.\n"
        "- Drain field for 2–3 days to reduce humidity.\n"
        "- Repeat spray at 14-day interval if symptoms persist."
    ),
    "bacterial_blight": (
        "🔴 Bacterial Blight detected.\n"
        "- Avoid field operations when foliage is wet.\n"
        "- Spray Streptocycline 0.5 g + Copper oxychloride 2.5 g per litre.\n"
        "- Remove and burn severely infected plant debris.\n"
        "- Improve drainage; avoid flood irrigation.\n"
        "- Repeat at 10-day intervals if infection spreads."
    ),
}

PESTICIDE_DOSES = {
    "blast": {
        "product": "Tricyclazole 75% WP",
        "per_acre_grams": 120,
        "spray_water_litre_per_acre": 200,
        "waiting_period_days": 21,
    },
    "bacterial_blight": {
        "product": "Copper Oxychloride 50% WP + Streptocycline",
        "per_acre_grams": 500,
        "spray_water_litre_per_acre": 200,
        "waiting_period_days": 14,
    },
    "healthy": None,
}

# ── Insurance Risk Scoring ─────────────────────────────────────────────────────

RISK_SCORES = {
    ("healthy", "early"): 1,
    ("healthy", "mid"): 1,
    ("healthy", "flowering"): 2,
    ("healthy", "maturity"): 2,
    ("blast", "early"): 4,
    ("blast", "mid"): 6,
    ("blast", "flowering"): 8,
    ("blast", "maturity"): 7,
    ("bacterial_blight", "early"): 5,
    ("bacterial_blight", "mid"): 7,
    ("bacterial_blight", "flowering"): 9,
    ("bacterial_blight", "maturity"): 8,
}

RISK_LABELS = {range(1, 3): "Low", range(3, 6): "Medium", range(6, 8): "High", range(8, 11): "Critical"}


def get_risk_label(score: int) -> str:
    for r, label in RISK_LABELS.items():
        if score in r:
            return label
    return "Unknown"


def build_recommendation(
    crop: str,
    stage: str,
    disease: str,
    area_acres: float,
    gps: Optional[dict],
    location_text: Optional[str],
    confidences: Optional[dict] = None,
) -> dict:
    crop, stage, disease = crop.lower(), stage.lower(), disease.lower()

    fert = FERTILIZER_PLAN.get(crop, {}).get(stage, "Not available for this crop/stage.")
    irrig = IRRIGATION_PLAN.get(crop, {}).get(stage, "Not available for this crop/stage.")
    disease_text = DISEASE_REMEDY.get(disease, "No specific advice available.")

    pesticide_info = None
    cfg = PESTICIDE_DOSES.get(disease)
    if cfg:
        pesticide_info = {
            "product": cfg["product"],
            "dose_per_acre_grams": cfg["per_acre_grams"],
            "recommended_area_acres": area_acres,
            "total_product_grams": float(f"{float(cfg['per_acre_grams']) * area_acres:.1f}"),
            "spray_water_litres": float(cfg["spray_water_litre_per_acre"]) * area_acres,
            "waiting_period_days": cfg["waiting_period_days"],
        }

    risk_score = RISK_SCORES.get((disease, stage), 3)
    risk_label = get_risk_label(risk_score)

    return {
        "status": "ok",
        "crop": crop,
        "stage": stage,
        "disease": disease,
        "area_acres": area_acres,
        "gps": gps,
        "location_text": location_text,
        "fertilizer_schedule": fert,
        "irrigation_schedule": irrig,
        "disease_advice": disease_text,
        "pesticide_recommendation": pesticide_info,
        "insurance_risk": {
            "score": risk_score,
            "label": risk_label,
            "max_score": 10,
            "note": f"{risk_label} risk level at {stage} stage with {disease.replace('_', ' ')}."
        },
        "confidences": confidences or {},
    }


def summarize_text(result: dict) -> str:
    """Plain text summary for TTS / multilingual output."""
    if result.get("status") != "ok":
        return "Image could not be processed."

    loc = ""
    if result.get("location_text"):
        loc = f"Location: {result['location_text']}. "
    elif result.get("gps"):
        g = result["gps"]
        loc = f"GPS: {g['latitude']}, {g['longitude']}. "

    p = result.get("pesticide_recommendation")
    pest = (
        f"Use {p['product']} at {p['dose_per_acre_grams']} grams per acre, "
        f"total {p['total_product_grams']} grams in {p['spray_water_litres']} litres water."
        if p else "No pesticide required."
    )

    risk = result.get("insurance_risk", {})

    return (
        f"{loc}"
        f"Crop: {result['crop']} at {result['stage']} stage. "
        f"Disease: {result['disease'].replace('_', ' ')}. "
        f"Fertilizer: {result['fertilizer_schedule']} "
        f"Irrigation: {result['irrigation_schedule']} "
        f"Disease advice: {result['disease_advice']} "
        f"Pesticide: {pest} "
        f"Insurance risk: {risk.get('label', 'Unknown')} (score {risk.get('score', '?')}/10)."
    )
