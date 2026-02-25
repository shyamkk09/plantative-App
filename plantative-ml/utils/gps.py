"""
gps.py – Robust GPS extraction: EXIF → OCR overlay → None.
"""

import re
from typing import Optional
from PIL import Image, ExifTags


def _to_degrees(value) -> float:
    d, m, s = value
    return d[0]/d[1] + m[0]/m[1]/60 + s[0]/s[1]/3600


def extract_gps_exif(img: Image.Image) -> Optional[dict]:
    """Try to extract GPS coordinates from EXIF metadata."""
    try:
        exif_data = img._getexif() or {}
        exif = {ExifTags.TAGS.get(k, k): v for k, v in exif_data.items()}
        gps_info = exif.get("GPSInfo")
        if not gps_info:
            return None
        gps = {ExifTags.GPSTAGS.get(k, k): v for k, v in gps_info.items()}
        lat = _to_degrees(gps["GPSLatitude"])
        lon = _to_degrees(gps["GPSLongitude"])
        if gps.get("GPSLatitudeRef") == "S":
            lat = -lat
        if gps.get("GPSLongitudeRef") == "W":
            lon = -lon
        return {"latitude": round(lat, 6), "longitude": round(lon, 6)}
    except Exception:
        return None


def parse_gps_from_text(text: str) -> Optional[dict]:
    """Parse Lat/Long from OCR text (GPS Map Camera overlay format)."""
    try:
        m = re.search(r"Lat[:\s]*([+-]?\d+\.\d+).*?Long[:\s]*([+-]?\d+\.\d+)", text, re.IGNORECASE | re.DOTALL)
        if m:
            return {"latitude": float(m.group(1)), "longitude": float(m.group(2))}
        # DMS fallback: 12°34'56"N 78°12'34"E
        dms = re.findall(r"(\d+)°(\d+)'([\d.]+)\"([NSEW])", text)
        if len(dms) >= 2:
            def dms2dd(d, m, s, ref):
                v = int(d) + int(m)/60 + float(s)/3600
                return -v if ref in "SW" else v
            lat = dms2dd(*dms[0])
            lon = dms2dd(*dms[1])
            return {"latitude": round(lat, 6), "longitude": round(lon, 6)}
    except Exception:
        pass
    return None
