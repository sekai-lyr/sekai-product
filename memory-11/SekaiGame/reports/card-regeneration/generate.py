"""Preserve original card subjects; generate only missing portrait margins via local ComfyUI."""
import argparse, json, shutil, time, urllib.request, urllib.error
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

HERE = Path(__file__).resolve().parent
COMFY = Path(r"F:/Sekai_Development_Tools/ComfyUI/ComfyUI")

def api(base, path, data=None):
    request = urllib.request.Request(base + path, data=None if data is None else json.dumps(data).encode(), headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=90) as response: return json.load(response)
    except urllib.error.HTTPError as error: raise RuntimeError(error.read().decode(errors="replace")) from error

def build(item):
    workflow = json.loads((HERE / "workflow_preserve_outpaint_api.json").read_text(encoding="utf-8"))
    reference = Path(item["reference"])
    target = COMFY / "input/sekai-card-references" / reference.name
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists(): shutil.copy2(reference, target)
    with Image.open(reference) as image: width, height = image.size
    scale = min(1024 / width, 1536 / height)
    fitted_width = min(1024, max(8, round(width * scale / 8) * 8))
    fitted_height = min(1536, max(8, round(height * scale / 8) * 8))
    left, top = (1024 - fitted_width) // 2, (1536 - fitted_height) // 2
    workflow["10"]["inputs"]["image"] = "sekai-card-references/" + reference.name
    workflow["11"]["inputs"]["prompt"] = item["prompt"] + " Generate only the missing masked margins as a seamless continuation of the original background. The original central image and subject must remain intact."
    workflow["13"]["inputs"].update(width=fitted_width, height=fitted_height)
    workflow["14"]["inputs"].update(left=left, top=top, right=1024-fitted_width-left, bottom=1536-fitted_height-top)
    workflow["7"]["inputs"]["seed"] = item["seed"]
    workflow["9"]["inputs"]["filename_prefix"] = "sekai_preserved/" + item["id"]
    return workflow

def export(item, image, manifest):
    source = (COMFY / "output" / image.get("subfolder", "") / image["filename"]).resolve()
    assert source.is_relative_to((COMFY / "output").resolve())
    with Image.open(source) as picture, Image.open(item["reference"]) as original:
        if picture.size != (1024, 1536): raise ValueError("Unexpected output dimensions: " + str(picture.size))
        width, height = original.size
        scale = min(1024 / width, 1536 / height)
        fitted_width = min(1024, max(8, round(width * scale / 8) * 8))
        fitted_height = min(1536, max(8, round(height * scale / 8) * 8))
        left, top = (1024-fitted_width)//2, (1536-fitted_height)//2
        inset = min(32, fitted_width//4, fitted_height//4)
        expected = original.convert("RGB").resize((fitted_width, fitted_height), Image.Resampling.LANCZOS).crop((inset,inset,fitted_width-inset,fitted_height-inset))
        actual = picture.convert("RGB").crop((left+inset,top+inset,left+fitted_width-inset,top+fitted_height-inset))
        error = sum(ImageStat.Stat(ImageChops.difference(expected, actual)).mean)/3
        if error > 3: raise ValueError("Original subject preservation failed: " + str(error))
    quality_path = HERE / "quality-results.json"
    quality = json.loads(quality_path.read_text(encoding="utf-8")) if quality_path.exists() else {}
    quality[item["id"]] = {"dimensions":[1024,1536],"original_center_rgb_mae":round(error,4),"source":str(source),"exported":True}
    quality_path.write_text(json.dumps(quality,indent=2),encoding="utf-8")
    for folder in [Path(manifest["portraitOutputDirectory"]), Path(manifest["classifiedOutputDirectory"]).joinpath(*item["category"])]:
        folder.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, folder / item["filename"])

def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--api", default="http://127.0.0.1:8188")
    parser.add_argument("--limit", type=int, default=1)
    parser.add_argument("--start", type=int, default=0)
    parser.add_argument("--ids", default="")
    parser.add_argument("--export", action="store_true")
    args = parser.parse_args()
    manifest = json.loads((HERE / "manifest.json").read_text(encoding="utf-8"))
    path = HERE / "generation-status.json"
    status = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    jobs = [item for item in manifest["items"] if item["id"] in args.ids.split(",")] if args.ids else manifest["items"][args.start:args.start+args.limit]
    for item in jobs:
        previous = status.get(item["id"], {})
        if previous.get("status") == "complete" and previous.get("mode") == "original-preserving":
            if args.export: export(item, previous["images"][0], manifest)
            continue
        result = api(args.api, "/prompt", {"prompt": build(item), "client_id": "sekai-original-card-restoration"})
        if result.get("node_errors"): raise RuntimeError(json.dumps(result["node_errors"]))
        pid = result["prompt_id"]
        status[item["id"]] = {"status":"running", "prompt_id":pid, "mode":"original-preserving"}
        path.write_text(json.dumps(status, indent=2), encoding="utf-8")
        print("SUBMITTED", item["id"], pid, flush=True)
        deadline = time.monotonic() + 3600
        while time.monotonic() < deadline:
            history = api(args.api, "/history/" + pid)
            if pid in history:
                entry = history[pid]
                if entry.get("status", {}).get("status_str") == "error": raise RuntimeError(json.dumps(entry["status"], ensure_ascii=False))
                images = entry.get("outputs", {}).get("9", {}).get("images", [])
                if not images: raise RuntimeError("No saved image: " + pid)
                status[item["id"]] = {"status":"complete", "mode":"original-preserving", "prompt_id":pid, "images":images, "seed":item["seed"]}
                path.write_text(json.dumps(status, indent=2), encoding="utf-8")
                if args.export: export(item, images[0], manifest)
                print("COMPLETE", item["id"], flush=True)
                break
            time.sleep(3)
        else: raise TimeoutError("Generation exceeded one hour: " + pid)
if __name__ == "__main__": run()
