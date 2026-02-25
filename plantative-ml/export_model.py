"""
Script to export PyTorch models to TorchScript (.pt) for production.
"""
import torch
import os
from ml.models import DEVICE

MODEL_DIR = os.environ.get("MODEL_DIR", "models")
MODELS = ["model_A_classifier.pth", "model_B_stage.pth", "model_C_disease.pth"]

def export_to_torchscript():
    if not os.path.exists(MODEL_DIR):
        print(f"Directory {MODEL_DIR} not found.")
        return

    for model_name in MODELS:
        path = os.path.join(MODEL_DIR, model_name)
        if not os.path.exists(path):
            print(f"Skipping {model_name} (not found)")
            continue
            
        print(f"Exporting {model_name} to TorchScript...")
        try:
            # We must load the model architecture first to trace it
            from ml.models import load_model
            # Determine classes count from naming or config
            num_classes = 4 if "classifier" in model_name else 3
            model = load_model(path, num_classes=num_classes, arch="resnet18")
            
            # Create a dummy input tensor
            dummy_input = torch.randn(1, 3, 224, 224, device=DEVICE)
            
            # Trace the model
            traced_model = torch.jit.trace(model, dummy_input)
            
            # Save the traced model
            out_path = path.replace(".pth", ".pt")
            traced_model.save(out_path)
            print(f"Successfully saved TorchScript model to {out_path}")
        except Exception as e:
            print(f"Failed to export {model_name}: {e}")

if __name__ == "__main__":
    export_to_torchscript()
