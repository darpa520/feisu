import numpy as np
from PIL import Image
import rembg

# 读取图片
input_path = '/root/.openclaw/media/inbound/fa39dced-0aee-4d52-859a-278da45dd6f5.jpg'
output_path = '/root/.openclaw/media/outbound/result_white.jpg'

# 打开图片
input_img = Image.open(input_path)

# 移除背景
output = rembg.remove(input_img)

# 创建白色背景
white_bg = Image.new("RGBA", output.size, (255, 255, 255, 255))

# 将前景合成到白色背景上
white_bg.paste(output, mask=output.split()[3])

# 转为RGB保存为JPG
result = white_bg.convert('RGB')
result.save(output_path, quality=95)

print(f"处理完成，保存到: {output_path}")
