import math
from PIL import Image, ImageDraw

def bezier_point(p0, p1, p2, p3, t):
    mt = 1 - t
    x = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
    y = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
    return (x, y)

def sample_cubic_bezier(p0, p1, p2, p3, steps=50):
    return [bezier_point(p0, p1, p2, p3, i / steps) for i in range(steps + 1)]

def generate_hasha_icon(size=512):
    # Supersample at 4x for smooth anti-aliasing
    scale = 4
    canvas_size = size * scale
    img = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Unit mapping: 0-100 coordinates to canvas_size
    def u(val):
        return val * (canvas_size / 100.0)

    # 1. Background Rounded Shield with Gradient (#D84B78 to #BE3863)
    # Draw linear gradient across the shield
    shield_rx = int(u(28))
    # Create mask for rounded rect
    mask = Image.new("L", (canvas_size, canvas_size), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle([0, 0, canvas_size, canvas_size], radius=shield_rx, fill=255)

    # Generate gradient image
    grad = Image.new("RGBA", (canvas_size, canvas_size))
    c1 = (216, 75, 120)  # #D84B78
    c2 = (190, 56, 99)   # #BE3863
    for y in range(canvas_size):
        for x in range(0, canvas_size, 4):  # block fill for speed
            t = (x + y) / (2.0 * canvas_size)
            r = int(c1[0] + (c2[0] - c1[0]) * t)
            g = int(c1[1] + (c2[1] - c1[1]) * t)
            b = int(c1[2] + (c2[2] - c1[2]) * t)
            for dx in range(4):
                if x + dx < canvas_size:
                    grad.putpixel((x + dx, y), (r, g, b, 255))
    
    img.paste(grad, (0, 0), mask)
    draw = ImageDraw.Draw(img)

    # 2. Outer Heart Curve (FDECF1, opacity 0.55, strokeWidth 3.5)
    # d="M 50,82 C 22,62 16,42 25,28 C 32,17 44,20 50,30 C 56,20 68,17 75,28 C 84,42 78,62 50,82 Z"
    heart_pts = []
    # Segment 1: (50, 82) to (25, 28) with cp1(22, 62), cp2(16, 42)
    heart_pts.extend(sample_cubic_bezier((u(50), u(82)), (u(22), u(62)), (u(16), u(42)), (u(25), u(28))))
    # Segment 2: (25, 28) to (50, 30) with cp1(32, 17), cp2(44, 20)
    heart_pts.extend(sample_cubic_bezier((u(25), u(28)), (u(32), u(17)), (u(44), u(20)), (u(50), u(30))))
    # Segment 3: (50, 30) to (75, 28) with cp1(56, 20), cp2(68, 17)
    heart_pts.extend(sample_cubic_bezier((u(50), u(30)), (u(56), u(20)), (u(68), u(17)), (u(75), u(28))))
    # Segment 4: (75, 28) to (50, 82) with cp1(84, 42), cp2(78, 62)
    heart_pts.extend(sample_cubic_bezier((u(75), u(28)), (u(84), u(42)), (u(78), u(62)), (u(50), u(82))))

    heart_color = (253, 236, 241, int(255 * 0.55))
    draw.line(heart_pts, fill=heart_color, width=int(u(3.5)), joint="curve")

    # 3. Inner Stethoscope Loop (White, strokeWidth 4)
    # d="M 28,34 C 20,44 26,62 50,75 C 74,62 80,44 72,34"
    steth_pts = []
    steth_pts.extend(sample_cubic_bezier((u(28), u(34)), (u(20), u(44)), (u(26), u(62)), (u(50), u(75))))
    steth_pts.extend(sample_cubic_bezier((u(50), u(75)), (u(74), u(62)), (u(80), u(44)), (u(72), u(34))))
    draw.line(steth_pts, fill=(255, 255, 255, 255), width=int(u(4.0)), joint="curve")

    # 4. Microphone Arc Bracket (White, strokeWidth 4)
    # d="M 36,38 C 36,49 42,56 50,56 C 58,56 64,49 64,38"
    bracket_pts = []
    bracket_pts.extend(sample_cubic_bezier((u(36), u(38)), (u(36), u(49)), (u(42), u(56)), (u(50), u(56))))
    bracket_pts.extend(sample_cubic_bezier((u(50), u(56)), (u(58), u(56)), (u(64), u(49)), (u(64), u(38))))
    draw.line(bracket_pts, fill=(255, 255, 255, 255), width=int(u(4.0)), joint="curve")

    # 5. Microphone Base Stand & Foot (White, strokeWidth 4)
    draw.line([(u(50), u(56)), (u(50), u(65))], fill=(255, 255, 255, 255), width=int(u(4.0)))
    draw.line([(u(42), u(65)), (u(58), u(65))], fill=(255, 255, 255, 255), width=int(u(4.0)))

    # 6. Center Microphone Capsule (White)
    # x="42" y="26" width="16" height="26" rx="8"
    draw.rounded_rectangle([u(42), u(26), u(58), u(52)], radius=int(u(8)), fill=(255, 255, 255, 255))

    # 7. Pulse Dot (Circle cx="50" cy="20" r="3")
    r_dot = u(3.2)
    draw.ellipse([u(50) - r_dot, u(20) - r_dot, u(50) + r_dot, u(20) + r_dot], fill=(255, 255, 255, 255))

    # Downsample cleanly to target size
    return img.resize((size, size), Image.Resampling.LANCZOS)

if __name__ == "__main__":
    import os

    os.makedirs("public", exist_ok=True)
    os.makedirs("assets", exist_ok=True)

    print("Generating 512x512 HASHA Master Icon...")
    icon_512 = generate_hasha_icon(512)
    icon_512.save("assets/icon.png", format="PNG")
    icon_512.save("assets/adaptive-icon.png", format="PNG")
    icon_512.save("public/icon-512.png", format="PNG")

    print("Generating 192x192 Favicon...")
    icon_192 = icon_512.resize((192, 192), Image.Resampling.LANCZOS)
    icon_192.save("public/icon-192.png", format="PNG")

    print("Generating Favicon 64x64...")
    icon_64 = icon_512.resize((64, 64), Image.Resampling.LANCZOS)
    icon_64.save("public/favicon.png", format="PNG")
    icon_64.save("assets/favicon.png", format="PNG")

    print("Generating Favicon 32x32 & 16x16 ICO...")
    icon_512.save("public/favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])

    print("ALL LOGO ASSETS GENERATED SUCCESSFULLY!")
