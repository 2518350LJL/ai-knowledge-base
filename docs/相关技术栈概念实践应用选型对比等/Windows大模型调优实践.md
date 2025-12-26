
### 🔧 1. 进环境 + 启动 WebUI（复制即用）

```bash
# === 1. 进 WSL 后 ===
source ~/factory-env/bin/activate        # 加载 LLaMA-Factory 依赖
cd /mnt/d/LLaMA-Factory                  # 必须在工作目录

# === 2. 启动 WebUI（浏览器自动打开）===
llamafactory-cli webui

# === 3. 常用命令 ===
deactivate # 退出环境
cd ~ # 切回主目录
```

浏览器地址：**http://localhost:7860**

---

### 🧪 2. WebUI 页面选项（1.8B 版）

| 区域 | 推荐值 | 含义 |
|----|--------|------|
| **模型名称** | Qwen-1_8B-Chat | 下拉选 |
| **模型路径** | `/mnt/d/llm_models/qwen/Qwen-1_8B-Chat` | 手动填 |
| **训练阶段** | 监督微调（SFT） | 有监督指令跟随 |
| **微调方法** | LoRA | 只训小矩阵，省显存 |
| **数据集** | 上传 `/mnt/d/llm_data.jsonl` | Alpaca 格式，20 条即可 |
| **迭代轮数** | 10 | 数据少，快 |
| **LoRA 秩** | 8 | 默认值 |
| **学习率** | 5e-4 | LoRA 常用区间 |
| **输出目录** | `/mnt/d/llm_output/qwen1_8b_lora` | 合并前权重 |
| **开始** | 点橙色按钮 | 10 分钟完成 |

---

### 🔗 3. 合并 LoRA → 完整 1.8B 模型（V1 引擎通用）

```bash
# 仍在 LLaMA-Factory 目录
llamafactory-cli export \
  --model_name_or_path /mnt/d/llm_models/qwen/Qwen-1_8B-Chat \
  --adapter_name_or_path saves/Qwen-1.8B-Chat/lora/train_2025-11-13-11-55-57 \
  --export_dir /mnt/d/llm_output/qwen1_8b_lora_merged \
  --template qwen \
  --trust_remote_code                # 必须，否则报 custom code 错
```

**输出**：`/mnt/d/llm_output/qwen1_8b_lora_merged`（完整 HF 格式，≈3.7 GB）

---

### 🚀 4. 后台拉起 vLLM（**V1 引擎**，常驻后台）

```bash
# === 切回 vLLM 环境 ===
source ~/vllm-env/bin/activate

# === 后台启动（日志落文件）===
nohup vllm serve /mnt/d/llm_output/qwen1_8b_lora_merged \
  --host 0.0.0.0 --port 8001 \
  --max-model-len 1024 \
  --trust-remote-code \
  --gpu-memory-utilization 0.55 \
  --disable-custom-all-reduce > vllm.log 2>&1 &

# === 看日志 ===
tail -f vllm.log
```

**看到** `Uvicorn running on http://0.0.0.0:8001` **即成功**。

---

### 📦 5. 常用附加参数（可选，按需追加）

| 参数 | 作用 |
|----|------|
| `--max-model-len 2048` | 更长上下文（**更耗显存**） |
| `--gpu-memory-utilization 0.75` | **提高占用上限**（>0.55 可能爆） |
| `--disable-custom-all-reduce` | **WSL 下关闭无效 AllReduce**（必加） |
| `--enforce-eager` | **关 torch.compile**，省显存 |
| `--quantization awq` | **INT4 量化**（需模型支持 AWQ） |

---

### 6. 一键停服务 & 查状态

```bash
# 停掉后台 vLLM
pkill -f "vllm serve"

# 看 GPU 占用
nvidia-smi

# 看端口
netstat -tunlp | grep 8001
```

---

### ✅ 7. 面试一句话（背下来）

> “我独立跑通 **1.8B 模型 LoRA 微调 → 合并 → V1 引擎 vLLM 部署** 全套流水线，**6 GB 显存**下 **后续可直接 GGUF 导入 Ollama**。”

---

# ① 合并 LoRA → 完整 HF 模型（WSL 内）
cd /mnt/d/LLaMA-Factory
source ~/factory-env/bin/activate
llamafactory-cli export \
  --model_name_or_path /mnt/d/llm_models/qwen/Qwen-1_8B-Chat \
  --adapter_name_or_path saves/Qwen-1.8B-Chat/lora/train_2025-11-13-11-55-57 \
  --export_dir /mnt/d/llm_output/qwen1_8b_lora_merged \
  --template qwen \
  --trust_remote_code

# ② HF → F16 GGUF（无量化，原生脚本）
python convert_hf_to_gguf.py \
  /mnt/d/llm_output/qwen1_8b_lora_merged \
  --outtype f16 \
  --outfile /mnt/d/llm_output/qwen1_8b_lora_merged.f16.gguf

# ③ 量化 F16 → Q4_K_M（1/3 体积，几乎无损）
cmake -B build -DLLAMA_BUILD_CONVERT=ON -DLLAMA_CURL=OFF
cmake --build build --target llama-quantize -j$(nproc)
./build/bin/llama-quantize \
  /mnt/d/llm_output/qwen1_8b_lora_merged.f16.gguf \
  /mnt/d/llm_output/qwen1_8b_lora_merged.q4.gguf \
  q4_k_m

# ④ 一键导入 Ollama（Windows 端 PowerShell）
ollama create qwen-1.8b-lora-v1 -f D:\llm_output\Modelfile
# Modelfile 内容示例↓↓↓
FROM qwen1_8b_lora_merged.q4.gguf
TEMPLATE """{{ if .System }}<|im_start|>system
{{ .System }}<|im_end|>
{{ end }}{{ if .Prompt }}<|im_start|>user
{{ .Prompt }}<|im_end|>
{{ end }}<|im_start|>assistant
{{ .Response }}<|im_end|>"""
PARAMETER temperature 0.7
PARAMETER top_p 0.95
PARAMETER stop "<|im_end|>"

# ⑤ 验证双模型并存
ollama list
ollama run qwen-1.8b-lora-v1 "你好，请自我介绍"