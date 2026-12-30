#!/usr/bin/env bash
set -euo pipefail
TASK_ROOT=/root/autodl-tmp/sekai-card-generation
mkdir -p "$TASK_ROOT"
if [ ! -d "$TASK_ROOT/ComfyUI/.git" ]; then
 git clone --depth 1 https://github.com/comfyanonymous/ComfyUI.git "$TASK_ROOT/ComfyUI"
fi
mkdir -p "$TASK_ROOT/ComfyUI/models/diffusion_models" "$TASK_ROOT/ComfyUI/models/text_encoders" "$TASK_ROOT/ComfyUI/models/vae"
ln -sfn /root/autodl-tmp/models/Krea-2-Raw-ms/raw.safetensors "$TASK_ROOT/ComfyUI/models/diffusion_models/sekai_krea2_raw.safetensors"
ln -sfn /root/autodl-tmp/models/Krea-2-Raw-ms/text_encoder/model.safetensors "$TASK_ROOT/ComfyUI/models/text_encoders/sekai_qwen3vl_4b.safetensors"
ln -sfn /root/autodl-tmp/models/Krea-2-Raw-ms/vae/diffusion_pytorch_model.safetensors "$TASK_ROOT/ComfyUI/models/vae/sekai_krea2_vae.safetensors"
printf 'Sources and model links prepared; enable GPU before installing a separate Python environment and generating.\n'
