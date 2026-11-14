import torch

path = "sign_lstm_best.pt"

checkpoint = torch.load(
    path,
    map_location="cpu",
    weights_only=True
)

print("Checkpoint type:", type(checkpoint))

if isinstance(checkpoint, dict):
    print("Keys:", checkpoint.keys())

    for key, value in checkpoint.items():
        if isinstance(value, torch.Tensor):
            print(key, value.shape)
        elif isinstance(value, dict):
            print(key, "contains", len(value), "items")
        else:
            print(key, value if isinstance(value, (str, int, float, list, tuple)) else type(value))
            