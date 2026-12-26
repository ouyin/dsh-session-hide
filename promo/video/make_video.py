"""Build the 22s dsh-session-hide promo video from the screenshots with Pillow + ffmpeg."""
from PIL import Image, ImageDraw, ImageFont
import os, shutil, subprocess, imageio_ffmpeg

ROOT = r"E:\GrowthCurve\dsh-plugins\archived-session-cleanup"
SHOTS = os.path.join(ROOT, "docs", "screenshots")
OUT = os.path.join(ROOT, "promo", "video")
FRAMES = os.path.join(OUT, "frames")
if os.path.isdir(FRAMES):
    shutil.rmtree(FRAMES)
os.makedirs(FRAMES, exist_ok=True)

W, H = 1280, 720
BG = (10, 15, 28)
FG = (240, 244, 250)
ACCENT = (124, 196, 255)
GOLD = (255, 208, 100)
FONT = r"C:\Windows\Fonts\msyh.ttc"
FONT_B = r"C:\Windows\Fonts\msyhbd.ttc"


def f(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size)


def base():
    return Image.new("RGB", (W, H), BG)


def ctext(d, text, y, size, fill=FG, bold=False):
    font = f(size, bold)
    w = d.textlength(text, font=font)
    d.text(((W - w) / 2, y), text, font=font, fill=fill)


def ltext(d, text, x, y, size, fill=FG, bold=False):
    d.text((x, y), text, font=f(size, bold), fill=fill)


def shot(img_path, max_w, max_h):
    im = Image.open(os.path.join(SHOTS, img_path)).convert("RGB")
    im.thumbnail((max_w, max_h))
    return im


frame_idx = 0


def emit(img, seconds):
    global frame_idx
    for _ in range(int(seconds * 30)):
        img.save(os.path.join(FRAMES, "f_%05d.png" % frame_idx))
        frame_idx += 1


# 1. intro
img = base()
d = ImageDraw.Draw(img)
ctext(d, "DSH 插件", 120, 30, ACCENT)
ctext(d, "DSH 会话太多？", 200, 76, FG, True)
ctext(d, "官方只有归档，没有删除？", 320, 46, FG)
ctext(d, "我写了个插件 · dsh-session-hide", 500, 34, GOLD)
emit(img, 4.6)

# 2. hide menu
img = base()
d = ImageDraw.Draw(img)
ltext(d, "① 隐藏会话", 70, 80, 58, ACCENT, True)
ltext(d, "右键任意会话 →「隐藏会话」", 70, 230, 34)
ltext(d, "当前打开的会话也能隐藏", 70, 300, 34)
ltext(d, "侧栏 + 上下文洞察 同步消失", 70, 370, 34)
ltext(d, "还能一键「显示」恢复", 70, 440, 34)
ltext(d, "不需要先归档", 70, 540, 30, GOLD)
mh = shot("menu-hide.png", 440, 660)
img.paste(mh, (800, 40))
emit(img, 6.9)

# 3. hide toast
img = base()
d = ImageDraw.Draw(img)
ctext(d, "隐藏成功，点「显示」立刻恢复", 120, 52, ACCENT, True)
th = shot("toast-hide.png", 920, 180)
img.paste(th, ((W - th.width) // 2, 260))
ctext(d, "侧栏 + 上下文洞察 同步消失", 470, 38)
ctext(d, "（也可以从「显示已隐藏的会话」恢复全部）", 540, 30, GOLD)
emit(img, 3.5)

# 4. delete menu
img = base()
d = ImageDraw.Draw(img)
ltext(d, "② 永久删除已归档会话", 60, 70, 56, ACCENT, True)
ltext(d, "筛选「仅显示已归档」", 60, 210, 34)
ltext(d, "右键会话 →「永久删除已归档会话…」", 60, 280, 32)
ltext(d, "确认框提示：不可恢复", 60, 350, 34)
ltext(d, "日志 / 缓存 / 归档标记 一起清掉", 60, 470, 32, GOLD)
md = shot("menu-delete.png", 540, 620)
img.paste(md, (720, 60))
emit(img, 4.0)

# 5. confirm dialog
img = base()
d = ImageDraw.Draw(img)
ctext(d, "确认后一次清理干净", 110, 54, ACCENT, True)
cf = shot("confirm.png", 640, 300)
img.paste(cf, ((W - cf.width) // 2, 260))
ctext(d, "日志 · 投影缓存 · 上下文洞察缓存 · 归档标记", 520, 32)
ctext(d, "不可恢复，请谨慎操作", 590, 30, GOLD)
emit(img, 4.2)

# 6. outr
img = base()
d = ImageDraw.Draw(img)
ctext(d, "dsh-session-hide", 160, 78, FG, True)
ctext(d, "npm install dsh-session-hide", 330, 42, ACCENT)
ctext(d, "github.com/ouyin/dsh-session-hide", 420, 36)
ctext(d, "MIT · DSH 0.3.0-rc.5 · 社区实验性插件", 540, 24, GOLD)
emit(img, 5.4)

mp4 = os.path.join(OUT, "dsh-session-hide-promo.mp4")
exe = imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([
    exe, "-y", "-framerate", "30", "-i", os.path.join(FRAMES, "f_%05d.png"),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
    "-movflags", "+faststart", mp4,
], check=True)
print("frames:", frame_idx, "video:", mp4, os.path.getsize(mp4))
