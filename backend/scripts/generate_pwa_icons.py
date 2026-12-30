"""Pure-Python RGBA PNG generator for crisp SchemeSense PWA icons (zero external deps)."""

import math
import struct
import zlib
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent.parent / "frontend" / "public" / "icons"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def _chunk(chunk_type: bytes, data: bytes) -> bytes:
    return (
        struct.pack(">I", len(data))
        + chunk_type
        + data
        + struct.pack(">I", zlib.crc32(chunk_type + data) & 0xFFFFFFFF)
    )


def write_png(path: Path, size: int, pixels: bytearray) -> None:
    raw = bytearray()
    stride = size * 4
    for y in range(size):
        raw.append(0)  # filter type None
        start = y * stride
        raw.extend(pixels[start : start + stride])
    png = bytearray(b"\x89PNG\r\n\x1a\n")
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png.extend(_chunk(b"IHDR", ihdr))
    png.extend(_chunk(b"IDAT", zlib.compress(bytes(raw), 9)))
    png.extend(_chunk(b"IEND", b""))
    path.write_bytes(bytes(png))


def _dist_to_segment(px: float, py: float, x1: float, y1: float, x2: float, y2: float) -> float:
    dx, dy = x2 - x1, y2 - y1
    l2 = dx * dx + dy * dy
    if l2 == 0:
        return math.hypot(px - x1, py - y1)
    t = max(0.0, min(1.0, ((px - x1) * dx + (py - y1) * dy) / l2))
    return math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))


def _blend(dst: list[float], r: float, g: float, b: float, a: float) -> None:
    inv = 1.0 - a
    dst[0] = r * a + dst[0] * inv
    dst[1] = g * a + dst[1] * inv
    dst[2] = b * a + dst[2] * inv
    dst[3] = min(1.0, a + dst[3] * inv)


def render_icon(size: int, maskable: bool = False) -> bytearray:
    buf = bytearray(size * size * 4)
    scale = 0.72 if maskable else 0.90
    s = float(size)
    cx = cy = 0.5

    for y in range(size):
        for x in range(size):
            u = (x + 0.5) / s
            v = (y + 0.5) / s

            # Base Midnight Navy gradient
            bg_r = 11 + 14 * v
            bg_g = 18 + 24 * v
            bg_b = 32 + 40 * (1.0 - abs(u - 0.5) * 1.4)
            col = [bg_r, bg_g, bg_b, 1.0]

            # Rounded corners for non-maskable icon
            if not maskable:
                rad = 0.22
                qx = max(abs(u - 0.5) - (0.5 - rad), 0.0)
                qy = max(abs(v - 0.5) - (0.5 - rad), 0.0)
                corner_d = math.hypot(qx, qy) - rad
                if corner_d > 0.008:
                    col = [0.0, 0.0, 0.0, 0.0]
                elif corner_d > -0.008:
                    alpha = max(0.0, min(1.0, (0.008 - corner_d) / 0.016))
                    col[3] = alpha

            if col[3] > 0:
                # Transform into inner logo coordinate space
                lu = (u - cx) / scale + 0.5
                lv = (v - cy) / scale + 0.5

                # Subtle top glow inside badge
                glow = max(0.0, 1.0 - math.hypot(lu - 0.5, lv - 0.16) * 2.1)
                if glow > 0:
                    _blend(col, 56.0, 189.0, 248.0, glow * 0.18)

                # Thin tricolor ribbon near top inside squircle
                if 0.18 <= lu <= 0.82 and 0.12 <= lv <= 0.155:
                    if lu < 0.39:
                        _blend(col, 245.0, 158.0, 11.0, 0.95)  # Saffron amber
                    elif lu < 0.61:
                        _blend(col, 248.0, 250.0, 252.0, 0.92)  # Crisp white
                    else:
                        _blend(col, 16.0, 185.0, 129.0, 0.95)  # Emerald green

                # Shield silhouette polygon edges (normalized)
                pts = [
                    (0.50, 0.21),
                    (0.77, 0.32),
                    (0.75, 0.57),
                    (0.66, 0.72),
                    (0.50, 0.83),
                    (0.34, 0.72),
                    (0.25, 0.57),
                    (0.23, 0.32),
                ]
                # Point-in-polygon for subtle dark slate shield fill
                inside = False
                j = len(pts) - 1
                for i in range(len(pts)):
                    xi, yi = pts[i]
                    xj, yj = pts[j]
                    if ((yi > lv) != (yj > lv)) and (lu < (xj - xi) * (lv - yi) / (yj - yi + 1e-9) + xi):
                        inside = not inside
                    j = i
                if inside:
                    _blend(col, 23.0, 37.0, 66.0, 0.85)

                # Shield stroke
                d_edge = min(
                    _dist_to_segment(lu, lv, pts[i][0], pts[i][1], pts[(i + 1) % len(pts)][0], pts[(i + 1) % len(pts)][1])
                    for i in range(len(pts))
                )
                if d_edge < 0.029:
                    aa = max(0.0, min(1.0, (0.029 - d_edge) / 0.009))
                    _blend(col, 56.0, 189.0, 248.0, aa)

                # Emerald check mark inside shield
                d_chk1 = _dist_to_segment(lu, lv, 0.37, 0.52, 0.47, 0.62)
                d_chk2 = _dist_to_segment(lu, lv, 0.47, 0.62, 0.66, 0.42)
                d_chk = min(d_chk1, d_chk2)
                if d_chk < 0.044:
                    aa = max(0.0, min(1.0, (0.044 - d_chk) / 0.010))
                    _blend(col, 52.0, 211.0, 153.0, aa)

                # Small golden dot emblem above check
                d_dot = math.hypot(lu - 0.50, lv - 0.35)
                if d_dot < 0.036:
                    aa = max(0.0, min(1.0, (0.036 - d_dot) / 0.008))
                    _blend(col, 251.0, 191.0, 36.0, aa)

            idx = (y * size + x) * 4
            buf[idx] = int(max(0, min(255, round(col[0]))))
            buf[idx + 1] = int(max(0, min(255, round(col[1]))))
            buf[idx + 2] = int(max(0, min(255, round(col[2]))))
            buf[idx + 3] = int(max(0, min(255, round(col[3] * 255))))
    return buf


def main() -> None:
    targets = [
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("icon-maskable-512.png", 512, True),
        ("apple-touch-icon.png", 180, True),
    ]
    for name, sz, mask in targets:
        px = render_icon(sz, maskable=mask)
        out = OUT_DIR / name
        write_png(out, sz, px)
        print(f"Generated {out.name} ({sz}x{sz}, {out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
