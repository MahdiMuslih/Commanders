"""Turns the studio's 832x464 logo animation into web/studio.mp4 and .webm: python3 video/logo.py ORIGINAL.mp4 OUTDIR
The picture is continued above and below (its corner stripes and diagonal wipes are straight lines, so they are measured and
extended), so it fills an upright phone, and its purple and green become the game's maroon, coral and teal."""
import subprocess, sys
import numpy as np
SRC, OUT = sys.argv[1:3]; W, H, TALL, FPS = 832, 464, 2000, 60; TOP = (TALL - H) // 2
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3); N = len(v)
CREAM, DARK, BLACK, GREEN, LILAC = [np.array(c, np.float32) for c in ((250, 242, 221), (54, 32, 65), (27, 14, 35), (27, 167, 51), (178, 141, 237))]
K, C = 226 / 459, .815  # how far the wipes and the corner stripes lean, in pixels per row

def front(i, edges):
    """where a wipe is, as u = x + K * y: each edge is a colour, the next colour, how far that is from the wipe's start,
    the least width of the first colour (the corner stripes are narrower) and the row to look in"""
    found = []
    for a, b, off, wide, y in edges:
        r = v[i][y].astype(np.float32); A, B = np.abs(r - a).sum(1) < 45, np.abs(r - b).sum(1) < 45; run = 0
        for x in range(W - 1):
            run = run + 1 if A[x] else 0
            if run >= wide and not A[x + 1] and (j := np.flatnonzero(B[x + 1:x + 14])).size: found.append(x + 1 + j[0] / 2 + K * y - off)
    return np.median(found) if found else None
def track(frames, *edges):
    """the wipe's place in every frame: measured while it can be seen, then carried on at the same speed"""
    p = [(i, u) for i in frames if (u := front(i, edges)) is not None]; t, u = np.array(p).T; s0, s1 = np.polyfit(t[:3], u[:3], 1), np.polyfit(t[-3:], u[-3:], 1)
    print(' '.join('%d:%d' % q for q in p)); return lambda i: u[0] + s0[0] * (i - t[0]) if i < t[0] else u[-1] + s1[0] * (i - t[-1]) if i > t[-1] else np.interp(i, t, u)
A, Z = 2, 461  # top and bottom rows
one = track(range(76, 101), *[e for y in (A, Z) for e in ((DARK, GREEN, 0, 60, y), (GREEN, LILAC, 92, 8, y), (LILAC, BLACK, 129, 8, y))])
two = track(range(99, 121), (GREEN, DARK, 0, 37, A), (CREAM, GREEN, -38, 5, A), (CREAM, GREEN, -38, 5, Z))
three = track(range(328, 352), *[e for y in (A, Z) for e in ((CREAM, GREEN, 0, 5, y), (GREEN, DARK, 69, 50, y), (DARK, CREAM, 204, 60, y))])

yy, xx = np.mgrid[0:TALL, 0:W].astype(np.float32); yy -= TOP; U = xx + K * yy; ext = (yy < 0) | (yy >= H)
def paint(im, d, c):  # colour c wherever d > 0, with a soft edge
    a = np.clip(d / 3 + .5, 0, 1)[..., None]; im += (c - im) * a
def corners(im):
    a, b = xx + C * yy, xx + C * (yy - 463)
    for e, c in ((101, DARK), (85, GREEN), (47, DARK)): paint(im, e - a, c)
    for e, c in ((740, DARK), (753, GREEN), (792, DARK)): paint(im, b - e, c)
plate = np.empty((TALL, W, 3), np.float32); plate[:] = CREAM; plain = plate.copy(); corners(plate)
empty = np.median(v[:4], 0).astype(np.float32); y = np.arange(H); edge = np.clip(np.minimum(y, H - 1 - y) / 110, 0, 1)[:, None, None]
dots = (np.abs(empty - CREAM).sum(2) < 130)[..., None]

def lut(path, n=33):
    A = np.array([(250, 242, 221), (221, 212, 194), (255, 255, 255), (54, 32, 65), (27, 14, 35), (27, 167, 51), (18, 110, 38), (130, 215, 140), (178, 141, 237), (245, 218, 190), (82, 62, 108), (0, 0, 0)]) / 255
    B = np.array([(255, 244, 226), (238, 215, 198), (255, 255, 255), (74, 10, 31), (43, 5, 18), (28, 200, 186), (14, 132, 126), (150, 236, 226), (232, 80, 106), (245, 218, 190), (112, 28, 56), (0, 0, 0)]) / 255
    r = lambda p, q: np.linalg.norm(p[:, None] - q[None], axis=2); P = np.c_[np.ones(len(A)), A]; M = np.block([[r(A, A), P], [P.T, np.zeros((4, 4))]])
    w = np.linalg.solve(M, np.r_[B - A, np.zeros((4, 3))]); g = np.linspace(0, 1, n); q = np.stack(np.meshgrid(g, g, g, indexing='ij'), -1).reshape(-1, 3); q = q[:, ::-1]  # red moves fastest
    o = np.clip(q + r(q, A) @ w[:len(A)] + np.c_[np.ones(len(q)), q] @ w[len(A):], 0, 1); open(path, 'w').write(f'LUT_3D_SIZE {n}\n' + '\n'.join('%.5f %.5f %.5f' % tuple(c) for c in o))
lut(OUT + '/game.cube')

pic = ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{TALL}', '-r', str(FPS), '-i', '-', '-i', SRC, '-map', '0:v', '-map', '1:a', '-shortest', '-af', 'alimiter=limit=0.7:level=0:attack=1:release=50', '-vf', f'lut3d={OUT}/game.cube:interp=tetrahedral,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
ff = [subprocess.Popen(['ffmpeg', '-v', 'error', '-y', *pic, *a], stdin=subprocess.PIPE) for a in (
    ['-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', OUT + '/studio.mp4'],
    ['-c:v', 'libvpx-vp9', '-crf', '33', '-b:v', '0', '-deadline', 'good', '-cpu-used', '3', '-row-mt', '1', '-threads', '4', '-c:a', 'libopus', '-b:a', '128k', OUT + '/studio.webm'])]
for i in range(N):
    p1, p2, p3 = one(i), two(i), three(i); calm = p1 < -400 - 148 or p2 > 1450 and p3 > 1450; im = plate.copy()
    if not calm:
        if p2 < 1450:
            for w, c in ((148, BLACK), (129, LILAC), (92, GREEN), (0, DARK)): paint(im, p1 + w - U, c)
            if p2 > -400: paint(im, p2 - U, GREEN); a = np.clip((p2 - 38 - U) / 3 + .5, 0, 1)[..., None]; im += (plate - im) * a
        if p3 < 1450:
            for w, c in ((0, GREEN), (69, DARK)): paint(im, U - p3 - w, c)
            a = np.clip((U - p3 - 204) / 3 + .5, 0, 1)[..., None]; im += (plain - im) * a
    f = v[i].astype(np.float32); still = dots & (np.abs(f - empty).sum(2) < 24)[..., None]
    im[TOP:TOP + H] = np.where(still, CREAM + (f - CREAM) * edge, f)  # the halftone dots melt away towards the seams
    b = im.clip(0, 255).astype(np.uint8).tobytes()
    for p in ff: p.stdin.write(b)
for p in ff: p.stdin.close()
for p in ff: assert p.wait() == 0
