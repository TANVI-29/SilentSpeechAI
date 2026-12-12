# import os
# import numpy as np

# from pathlib import Path
# from collections import deque
# from tensorflow.keras.models import load_model

# # =====================================================
# # CONFIGURATION
# # =====================================================

# BASE_DIR = Path(__file__).resolve().parent

# MODEL_PATH = os.getenv(
#     "SIGN_MODEL_PATH", str(BASE_DIR / "models" / "bilstm_model_add.keras")
# )

# CLASS_NAMES = ["Hello", "Good morning", "I am fine", "Help", "You", "Deaf"]

# SEQUENCE_LENGTH = 60
# FEATURE_COUNT = 178


# # =====================================================
# # PREDICTOR
# # =====================================================


# class SignPredictor:

#     def __init__(self):

#         if not os.path.exists(MODEL_PATH):
#             raise FileNotFoundError(f"BiLSTM model not found: {MODEL_PATH}")

#         self.model = load_model(MODEL_PATH, compile=False)

#         expected_shape = self.model.input_shape

#         if expected_shape != (None, SEQUENCE_LENGTH, FEATURE_COUNT):
#             raise ValueError(f"Unexpected model input shape: {expected_shape}")

#         print("BiLSTM loaded successfully.")
#         print("Input shape:", expected_shape)

#     # =================================================
#     # PREDICTION
#     # =================================================

#     def predict_sign(self, sequence):

#         sequence = np.asarray(sequence, dtype=np.float32)

#         expected_shape = (SEQUENCE_LENGTH, FEATURE_COUNT)

#         if sequence.shape != expected_shape:
#             raise ValueError(f"Expected {expected_shape}, " f"got {sequence.shape}")

#         # Add batch dimension
#         input_data = np.expand_dims(sequence, axis=0)

#         probabilities = self.model.predict(input_data, verbose=0)[0]

#         predicted_index = int(np.argmax(probabilities))

#         confidence = float(probabilities[predicted_index])

#         if predicted_index >= len(CLASS_NAMES):
#             raise ValueError("Invalid predicted class index")

#         return {
#             "label": CLASS_NAMES[predicted_index],
#             "confidence": confidence,
#             "class_id": predicted_index,
#             "probabilities": {
#                 name: float(prob) for name, prob in zip(CLASS_NAMES, probabilities)
#             },
#         }


import os
import numpy as np

from pathlib import Path
from tensorflow.keras.models import load_model

# =====================================================
# CONFIGURATION
# =====================================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = os.getenv(
    "SIGN_MODEL_PATH", str(BASE_DIR / "models" / "bilstm_model_add.keras")
)

CLASS_NAMES = ["Hello", "Good morning", "I am fine", "Help", "You", "Deaf"]

SEQUENCE_LENGTH = 60
FEATURE_COUNT = 178


# =====================================================
# SIGN PREDICTOR
# =====================================================


class SignPredictor:

    def __init__(self):

        if not os.path.exists(MODEL_PATH):

            raise FileNotFoundError(f"BiLSTM model not found: {MODEL_PATH}")

        self.model = load_model(MODEL_PATH, compile=False)

        expected_shape = self.model.input_shape

        if expected_shape != (None, SEQUENCE_LENGTH, FEATURE_COUNT):

            raise ValueError(f"Unexpected model input shape: {expected_shape}")

        if self.model.output_shape[-1] != len(CLASS_NAMES):

            raise ValueError("Model output classes do not match CLASS_NAMES")

        print("BiLSTM model loaded successfully.")
        print("Input shape:", expected_shape)

    # =================================================
    # PREDICTION
    # =================================================

    def predict_sign(self, sequence):

        sequence = np.asarray(sequence, dtype=np.float32)

        expected_shape = (SEQUENCE_LENGTH, FEATURE_COUNT)

        if sequence.shape != expected_shape:

            raise ValueError(f"Expected {expected_shape}, " f"got {sequence.shape}")

        # Add batch dimension
        input_data = np.expand_dims(sequence, axis=0)

        # Predict using BiLSTM
        probabilities = self.model.predict(input_data, verbose=0)[0]

        predicted_index = int(np.argmax(probabilities))

        predicted_class = CLASS_NAMES[predicted_index]

        confidence = float(probabilities[predicted_index])

        return {
            "label": predicted_class,
            "confidence": confidence,
            "class_id": predicted_index,
            "probabilities": {
                name: float(prob) for name, prob in zip(CLASS_NAMES, probabilities)
            },
        }
