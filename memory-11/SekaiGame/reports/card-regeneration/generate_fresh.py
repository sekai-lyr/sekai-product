"""Generate new portrait illustrations from card names using local Krea2."""
import argparse
import copy
import json
import time
from pathlib import Path

from generate import api, COMFY, HERE
from PIL import Image


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")


def prepare():
    source = json.loads((HERE / "manifest.json").read_text(encoding="utf-8"))
    recipe = json.loads((HERE / "local-recipe-api.json").read_text(encoding="utf-8"))
    style = recipe["4"]["inputs"]["text"].split("masterpiece,", 1)[1]
    for forced in ("low angle shot, dramatic upward perspective, dynamic pose, one hand reaching toward the viewer with foreshortening, ", "slight motion blur, ", "cool tone palette with pop color accent, "):
        style = style.replace(forced, "")
    workflow = json.loads((HERE / "workflow_api.json").read_text(encoding="utf-8"))
    workflow["5"]["inputs"]["text"] = "low resolution, blurry focal subject, malformed hands, extra fingers, duplicated limbs, stretched anatomy, text, watermark, signature, logo, collage, horizontal layout"
    items = []
    for original in source["items"]:
        item = {k: v for k, v in original.items() if k not in ("reference", "prompt", "status")}
        name = item["name"]
        anchors = []
        for words, scene in [
            (("双生",), "two distinct twin characters together, both faces visible, equal visual importance"),
            (("白庭",), "a white marble garden courtyard, pale roses, theatrical final curtain at dusk"),
            (("樱", "桜"), "cherry blossom petals and flowering cherry trees"),
            (("雪", "冰", "凍"), "snow-covered landscape, crystalline ice, cold reflected light"),
            (("海",), "deep blue ocean, water reflections and luminous currents"),
            (("雨",), "falling rain and wet reflective surfaces"),
            (("黄昏", "暮", "夕", "落晖"), "warm sunset, long shadows and amber horizon"),
            (("神社", "鸟居", "鳥居", "稻荷"), "a Japanese shrine approach with vermilion torii gates"),
            (("星", "苍穹"), "a vast luminous star-filled sky"),
            (("蔷薇",), "rose blossoms and curling rose vines"),
            (("茶会",), "an intimate outdoor tea table with cups, steam and dappled light"),
            (("初音未来",), "Hatsune Miku, very long turquoise twin tails, turquoise eyes, futuristic singer costume"),
            (("五条悟",), "Satoru Gojo, white spiky hair, vivid blue eyes, black high-collar outfit"),
            (("宇智波鼬",), "Itachi Uchiha from Naruto, straight black hair tied back, red Sharingan eyes, facial tear-trough lines, scratched Leaf forehead protector, black cloak with red clouds, black crows circling an immense translucent red armored Susanoo"),
            (("佩恩",), "Pain, Nagato's Deva Path from Naruto, short spiky orange hair, concentric purple Rinnegan eyes, black facial piercings, scratched Rain forehead protector, black cloak with red clouds, standing above a ruined village as a circular shockwave lifts rubble, Shinra Tensei"),
            (("二代火影",), "Tobirama Senju from Naruto, short spiky white hair, red face markings, blue armor with white fur collar, water dragon rising through a flooded forest"),
            (("宇智波佐助",), "Sasuke Uchiha from Naruto, spiky black hair, dark eyes, grey open-collar shirt, purple rope belt, katana, enormous translucent purple armored Susanoo looming behind him"),
            (("旗木卡卡西",), "Kakashi Hatake from Naruto, spiky silver hair, forehead protector covering left eye, black face mask, green flak vest, blue lightning concentrated in one hand, forest at night"),
            (("千手纲手",), "Tsunade from Naruto, blonde hair in two low ponytails, violet diamond forehead mark, green coat, grey wrap top, fist striking fractured stone ground"),
            (("波风水门",), "Minato Namikaze from Naruto, spiky blond hair, blue eyes, white Hokage cloak with red flame hem, tri-pronged kunai, luminous golden nine-tailed fox chakra"),
            (("朝比奈真冬", "真冬"), "Mafuyu Asahina from Project Sekai, long dark purple hair in a ponytail, violet eyes, restrained melancholic expression"),
            (("宵崎奏",), "Kanade Yoisaki from Project Sekai, very long pale silver hair, blue eyes, quiet contemplative expression"),
            (("东云绘名",), "Ena Shinonome from Project Sekai, short brown bob with a small side braid, brown eyes, sketchbook and painting tools"),
            (("晓山瑞希",), "Mizuki Akiyama from Project Sekai, light pink hair in a side ponytail, pink eyes, ribbon accessories"),
            (("若叶睦",), "Mutsumi Wakaba from BanG Dream, long pale green hair, golden eyes, reserved expression, guitar"),
            (("丰川祥子", "祥子"), "Sakiko Togawa from BanG Dream, long pale blue hair, golden eyes, poised expression, piano or keyboard"),
            (("山田凉",), "Ryo Yamada from Bocchi the Rock, short blue hair, yellow eyes, bass guitar, cool reserved expression"),
            (("阿尔托莉雅",), "Artoria Pendragon from Fate, blonde hair with braided bun and ahoge, armored dress, Excalibur sword"),
            (("两面宿傩",), "Ryomen Sukuna from Jujutsu Kaisen, short pink hair, black symmetrical face and body tattoos, sinister confident expression, ruined shrine"),
            (("斯卡蒂",), "Skadi the Corrupting Heart, long white hair, red eyes, black and red dress"),
        ]:
            if any(word in name for word in words):
                anchors.append(scene)
        if item["type"] == "trap":
            direction = "风景为主体，根据名称描绘具体地形、建筑、植物、天气与时间，结界作为环境中自然的光线流动；无人物。前景、中景、远景层次清楚，纵深鲜明。"
        elif item["type"] == "spell":
            direction = "描绘名称所表达的事件、羁绊或场景；若名称明确涉及人物关系，安排相关人物自然互动；否则以相应环境和物件为主体。用具体动作与环境叙事。"
        else:
            direction = "以卡名指定的角色为视觉主体，保留该角色具有辨识度的发色、发型、服装与标志性道具，根据副标题设计动作与场景。若为原创角色名则设计符合名字意象的角色；双生或组合名称按对应人数构图。"
        item["prompt"] = (
            f"全新竖版卡牌插画，主题：{name}。{direction} "
            f"让‘{name}’的具体意象决定环境、配色、光照与构图，不在画面写出卡名。"
            "原生2:3竖幅，完整的独立插画，自由设计新构图，主体清晰，人物与场景融为一体，"
            "按本卡情节选择自然姿态和视角，避免统一伸手姿势；保留有叙事内容的环境、细致材质和前中远景。"
            "不使用旧图，不拼贴，不画卡框，不画文字或标志。 "
            + "; ".join(anchors) + ". masterpiece," + style + ", portrait composition, coherent environment, no typography"
        )
        item["status"] = "pending"
        items.append(item)
    result = {"mode": "fresh-text-to-image", "width": 1024, "height": 1536,
              "outputDirectory": str(COMFY / "output/sekai_fresh"), "items": items}
    save(HERE / "fresh-manifest.json", result)
    save(HERE / "workflow_fresh_api.json", workflow)
    return result, workflow


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=326)
    parser.add_argument("--prepare-only", action="store_true")
    args = parser.parse_args()
    manifest, template = prepare()
    print("PREPARED", len(manifest["items"]), flush=True)
    if args.prepare_only:
        return
    base = "http://127.0.0.1:8188"
    status_path = HERE / "fresh-status.json"
    status = json.loads(status_path.read_text(encoding="utf-8")) if status_path.exists() else {}
    for item in manifest["items"][:args.limit]:
        previous = status.get(item["id"], {})
        if previous.get("status") == "complete":
            continue
        workflow = copy.deepcopy(template)
        workflow["4"]["inputs"]["text"] = item["prompt"]
        workflow["7"]["inputs"]["seed"] = item["seed"]
        workflow["9"]["inputs"]["filename_prefix"] = "sekai_fresh/" + item["id"]
        try:
            pid = previous.get("prompt_id") if previous.get("status") == "running" else None
            if not pid:
                result = api(base, "/prompt", {"prompt": workflow, "client_id": "sekai-fresh-cards"})
                if result.get("node_errors"):
                    raise RuntimeError(str(result["node_errors"]))
                pid = result["prompt_id"]
            status[item["id"]] = {"status": "running", "prompt_id": pid, "name": item["name"]}
            save(status_path, status)
            print("SUBMITTED", item["id"], item["name"], pid, flush=True)
            deadline = time.monotonic() + 3600
            while time.monotonic() < deadline:
                entry = api(base, "/history/" + pid).get(pid)
                if entry:
                    if entry.get("status", {}).get("status_str") == "error":
                        raise RuntimeError(str(entry["status"]))
                    images = entry.get("outputs", {}).get("9", {}).get("images", [])
                    if not images:
                        raise RuntimeError("No saved image")
                    image = images[0]
                    path = COMFY / "output" / image.get("subfolder", "") / image["filename"]
                    with Image.open(path) as picture:
                        if picture.size != (1024, 1536):
                            raise ValueError(str(picture.size))
                    status[item["id"]].update(status="complete", path=str(path), seed=item["seed"], visual_review="pending")
                    save(status_path, status)
                    print("COMPLETE", item["id"], str(path), flush=True)
                    break
                time.sleep(3)
            else:
                raise TimeoutError(pid)
        except Exception as error:
            status.setdefault(item["id"], {"name": item["name"]}).update(status="failed", error=str(error))
            save(status_path, status)
            raise


if __name__ == "__main__":
    run()
