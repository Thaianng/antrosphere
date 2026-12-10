# Render-time device setup (preferences are not stored in the .blend): OptiX on NVIDIA if available, else CUDA; never CPU.
# (cloud containers sometimes lack the OptiX driver library -> CUDA fallback instead of a silent CPU render)
import bpy, sys
p = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        p.compute_device_type = kind
    except TypeError:
        continue
    p.get_devices()
    devs = [d for d in p.devices if d.type == kind]
    if devs:
        for d in p.devices: d.use = d.type == kind
        break
else:
    print('DEV none: no NVIDIA GPU visible'); sys.exit(3)
bpy.context.scene.cycles.device = 'GPU'; print('DEV', kind, [d.name for d in p.devices if d.use], flush=True)
# denoise on the GPU too: CPU OpenImageDenoise was the slowest step (7-10 s per 1080p frame on the 3060 Ti; GPU OIDN ~1.3 s)
try: bpy.context.scene.cycles.denoising_use_gpu = True
except Exception: pass
