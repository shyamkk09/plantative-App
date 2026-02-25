"""
streamlit_app.py – Hackathon-grade Streamlit UI for Plantative AI.
Features: confidence charts, GPS map, insurance risk badge, TTS, JSON export.
"""

import sys
import os
import json

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

import streamlit as st
import torch
from PIL import Image
import pyttsx3

from ml.inference import run_inference
from ml.advisory import summarize_text

# ── Page config ────────────────────────────────────────────────────────────────

st.set_page_config(
    page_title="🌾 Plantative AI – Crop Advisory",
    page_icon="🌾",
    layout="wide",
    initial_sidebar_state="expanded",
)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

RISK_COLORS = {
    "Low":      "🟢",
    "Medium":   "🟡",
    "High":     "🟠",
    "Critical": "🔴",
}

# ── Sidebar ────────────────────────────────────────────────────────────────────

with st.sidebar:
    st.title("⚙️ Settings")
    area_acres = st.number_input("Field area (acres)", min_value=0.1, max_value=5000.0, value=1.0, step=0.5)
    enable_voice = st.checkbox("🔊 Enable voice output", value=False)
    enable_tta = st.checkbox("🎯 Enable TTA (slower but more accurate)", value=True)
    st.write(f"**Device:** `{DEVICE}`")
    st.markdown("---")
    st.caption("Plantative AI v2.0 | Hackathon Edition")

os.environ["USE_TTA"] = "true" if enable_tta else "false"

# ── Main ───────────────────────────────────────────────────────────────────────

st.title("🌾 Plantative AI – Crop Disease & Advisory System")
st.markdown(
    "Upload a **geotagged** field image (EXIF GPS or GPS Map Camera overlay) "
    "to get instant crop classification, disease detection, and agricultural advisory."
)

uploaded = st.file_uploader(
    "📸 Upload crop image", type=["jpg", "jpeg", "png"], help="Max 10 MB"
)

if uploaded:
    pil_image = Image.open(uploaded)
    col_img, col_meta = st.columns([1, 1])

    with col_img:
        st.image(pil_image.convert("RGB"), caption="Uploaded image", use_column_width=True)

    with col_meta:
        st.write(f"**Filename:** {uploaded.name}")
        st.write(f"**Size:** {pil_image.size[0]}×{pil_image.size[1]} px")
        st.write(f"**Format:** {pil_image.format or 'Unknown'}")

    if st.button("🚀 Run AI Analysis", type="primary", use_container_width=True):
        with st.spinner("Running full AI pipeline (GPS → Crop → Stage → Disease → Advisory)..."):
            result = run_inference(pil_image, area_acres=area_acres)

        status = result.get("status", "error")

        # ── Error states ───────────────────────────────────────────────────────
        if status == "invalid_no_location":
            st.error(
                "❌ **No location found.**\n\n"
                "This image has no GPS EXIF data and no readable GPS overlay.\n\n"
                "**Fix:** Enable GPS on your camera app, or use GPS Map Camera."
            )

        elif status == "invalid_image":
            st.warning(
                f"⚠️ **Crop not recognized** (confidence too low).\n\n"
                f"Best guess: **{result.get('predicted_crop', '?')}** "
                f"({(result.get('predicted_confidence') or 0) * 100:.1f}%).\n\n"
                f"Supported crops: {', '.join(result.get('supported_crops', []))}.\n"
                "Please upload a clearer image of the crop."
            )

        elif status == "error":
            st.error(f"❌ Internal error: {result.get('reason', 'Unknown error')}")

        else:
            # ── Valid result ───────────────────────────────────────────────────
            st.success("✅ Analysis complete!")

            # Row 1: Core results
            c1, c2, c3, c4 = st.columns(4)
            c1.metric("🌱 Crop", result["crop"].title())
            c2.metric("📅 Stage", result["stage"].title())
            c3.metric("🦠 Disease", result["disease"].replace("_", " ").title())
            risk = result.get("insurance_risk", {})
            risk_label = risk.get("label", "?")
            c4.metric(
                f"{RISK_COLORS.get(risk_label, '⚪')} Risk",
                f"{risk_label} ({risk.get('score', '?')}/10)"
            )

            st.divider()

            # Row 2: Location + Confidence chart
            col_loc, col_conf = st.columns([1, 1])

            with col_loc:
                st.subheader("📍 Location")
                if result.get("location_text"):
                    st.write(result["location_text"])
                if result.get("gps"):
                    g = result["gps"]
                    st.write(f"**GPS:** {g['latitude']}, {g['longitude']}")
                    # Mini map
                    import pandas as pd
                    map_df = pd.DataFrame([{"lat": g["latitude"], "lon": g["longitude"]}])
                    st.map(map_df, zoom=12)
                else:
                    st.write("No GPS coordinates (location from OCR only).")

            with col_conf:
                st.subheader("📊 Model Confidence")
                conf = result.get("confidences", {})
                if conf:
                    import pandas as pd
                    conf_data = pd.DataFrame({
                        "Model": ["Crop", "Stage", "Disease"],
                        "Confidence (%)": [
                            round(conf.get("crop", 0) * 100, 1),
                            round(conf.get("stage", 0) * 100, 1),
                            round(conf.get("disease", 0) * 100, 1),
                        ]
                    })
                    st.bar_chart(conf_data.set_index("Model"))

                    # Disease probability breakdown
                    if "disease_probs" in conf:
                        st.caption("Disease probability distribution:")
                        dp = {k: f"{v*100:.1f}%" for k, v in conf["disease_probs"].items()}
                        st.write(dp)

            st.divider()

            # Row 3: Advisory
            col_fert, col_irr = st.columns(2)
            with col_fert:
                st.subheader("🧪 Fertilizer Schedule")
                st.info(result["fertilizer_schedule"])
            with col_irr:
                st.subheader("💧 Irrigation Schedule")
                st.info(result["irrigation_schedule"])

            st.subheader("🦠 Disease Advice")
            st.warning(result["disease_advice"])

            if result.get("pesticide_recommendation"):
                p = result["pesticide_recommendation"]
                st.subheader("🧴 Pesticide Recommendation")
                col_p1, col_p2, col_p3 = st.columns(3)
                col_p1.metric("Product", p["product"])
                col_p2.metric("Total Amount", f"{p['total_product_grams']} g")
                col_p3.metric("Water Volume", f"{p['spray_water_litres']} L")
                st.caption(f"Pre-harvest waiting period: {p.get('waiting_period_days', '?')} days")
            else:
                st.success("✅ No pesticide required. Crop is healthy.")

            # Row 4: Insurance risk
            st.subheader("🛡️ Insurance Risk Assessment")
            risk_note = risk.get("note", "")
            risk_score = risk.get("score", 0)
            st.progress(risk_score / 10, text=f"{risk_label} Risk – {risk_note}")

            # Raw JSON export
            with st.expander("📄 Full JSON Output (for API / insurance integration)"):
                st.json(result)
                st.download_button(
                    "⬇️ Download JSON",
                    data=json.dumps(result, indent=2),
                    file_name="plantative_result.json",
                    mime="application/json",
                )

            # Voice output
            if enable_voice:
                try:
                    engine = pyttsx3.init()
                    voices = engine.getProperty("voices")
                    if voices:
                        engine.setProperty("voice", voices[0].id)
                    engine.setProperty("rate", 160)
                    engine.say(summarize_text(result))
                    engine.runAndWait()
                except Exception as e:
                    st.warning(f"Voice output failed: {e}")
