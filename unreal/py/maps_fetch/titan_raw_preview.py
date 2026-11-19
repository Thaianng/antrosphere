import sys; sys.path.insert(0, "c:/space_web/unreal/source/maps_dl/_scripts")
from common import *
a = read_tif("titan/Titan_ISS_P19658_Mosaic_Global_4km.tif")
preview(a, "_preview/titan_4km_raw.jpg")
b = read_tif("titan/Titan_ISS_Globe_65Sto45N_450M_AvgMsg_8bit_dd0.tif")
print(b.shape)
s = b[::10, ::10]
preview(np.vstack([np.zeros((450*1, 3600), np.uint8)[:int(45/0.1)], s, np.zeros((int(25/0.1), 3600), np.uint8)]), "_preview/titan_450_raw.jpg", 2048)
