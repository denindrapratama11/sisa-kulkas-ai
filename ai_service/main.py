import os
import io
import logging
from threading import Lock
from fastapi import FastAPI, File, UploadFile, HTTPException
from pydantic import BaseModel, Field
from typing import Annotated
from PIL import Image, ImageOps

from recipes_data import recommend
from chef import router as chef_router, providers

app = FastAPI(title="Sisa Kulkas AI - Vision & Smart Combo Matching", version="1.1.0")
app.include_router(chef_router)


MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "best_50epoch.pt")
if not os.path.isfile(MODEL_PATH):
    MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "best_50epoch.pt")
predict_lock = Lock()
yolo_model = None

if os.path.exists(MODEL_PATH):
    try:
        from ultralytics import YOLO
        # Initialize inference before accepting the first time-limited PHP request.
        model = YOLO(MODEL_PATH)
        model.predict(Image.new("RGB", (640, 640)), conf=0.1, verbose=False)
        yolo_model = model
    except Exception:
        logging.exception("Model YOLO gagal dimuat")

class RecommendRequest(BaseModel):
    ingredients: list[Annotated[str, Field(max_length=100)]] = Field(max_length=256)

@app.get("/health")
def health_check():
    return {"status": "online", "model_loaded": yolo_model is not None, "providers": providers()}

@app.post("/api/detect")
def detect_ingredients(file: UploadFile = File(...)):
    if yolo_model is None:
        raise HTTPException(503, "Model belum siap")
    contents = file.file.read(10 * 1024 * 1024 + 1)
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(413, "Foto terlalu besar")
    with predict_lock:
        try:
            with Image.open(io.BytesIO(contents), formats=["JPEG", "PNG", "WEBP"]) as source:
                if source.width * source.height > 25000000:
                    raise HTTPException(422, "Resolusi foto terlalu tinggi")
                source.draft("RGB", (1280, 1280))
                source.thumbnail((1280, 1280))
                image = ImageOps.exif_transpose(source).convert("RGB")
        except (OSError, ValueError, Image.DecompressionBombError):
            raise HTTPException(422, "Foto tidak dapat dibaca")
        results = [yolo_model.predict(image, imgsz=size, conf=0.25, verbose=False)[0]
                   for size in (640, 960)]
    detections = merge_detections(results)
    return {"success": True, "detected_ingredients": list(detections.values()), "recommended_recipes": recommend(list(detections))}

def box_iou(a, b):
    width = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    height = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    intersection = width * height
    union = sum((x2-x1)*(y2-y1) for x1,y1,x2,y2 in (a,b)) - intersection
    return intersection / union if union > 0 else 0

def merge_detections(results):
    """Require spatial agreement across scales for weaker detections."""
    aliases = {"beef": "daging sapi", "onion": "bawang bombai", "toge": "tauge"}
    detections = {}
    candidates = {}
    for scale, result in enumerate(results):
        boxes = result.boxes
        for cls, score, box in zip(boxes.cls.tolist(), boxes.conf.tolist(), boxes.xyxyn.tolist()):
            label = result.names[int(cls)].lower().replace("_", " ").replace("-", " ")
            name = "udang" if label.startswith("shrimp") else aliases.get(label, label)
            if score >= 0.35:
                candidates.setdefault(name, []).append((score, scale, box))
    for name, items in candidates.items():
        for score, scale, box in sorted(items, reverse=True):
            if score >= 0.60 or any(other != scale and box_iou(box, b) >= 0.30
                                    for _, other, b in items):
                detections[name] = {"name": name, "confidence": score, "box": box}
                break
    return detections

@app.post("/api/recommend")
def smart_combo_matching(req: RecommendRequest):
    return {"success": True, "results": recommend(req.ingredients)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8001)
