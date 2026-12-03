# Trained Model Directory

Place your trained oyster mushroom classification weights in this folder and set `MODEL_PATH` (or keep the default `./model/mycoshield_model.onnx`).

## Supported Formats
- **ONNX** (`.onnx`) — requires `onnxruntime`
- **PyTorch / TorchScript** (`.pt`, `.pth`) — requires `torch`
- **Keras / TensorFlow** (`.keras`, `.h5`) — requires `tensorflow`

## Expected Class Order (8 Categories)
Unless overridden by `class_labels.json` (a JSON array of class names matching your model's output logits), the service maps output indices `0..7` to:
1. `Healthy White`
2. `Creamy / Off-White`
3. `Green Contamination`
4. `Pink Contamination`
5. `Yellow Abnormality`
6. `Brown Blotch`
7. `Possible Insect Infestation`
8. `No / Abnormal Growth`
