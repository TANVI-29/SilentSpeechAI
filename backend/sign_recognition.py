# import cv2
# import numpy as np

# from collections import deque
# from threading import Lock
# from fastapi import APIRouter, UploadFile, File, HTTPException

# from landmark_extractor import LandmarkExtractor
# from predictor import SignPredictor, SEQUENCE_LENGTH

# # =====================================================
# # INITIALIZATION
# # =====================================================

# router = APIRouter()

# extractor = LandmarkExtractor()
# predictor = SignPredictor()

# # Store the complete sign, not just the last 60 frames
# frame_buffer = []

# processing_lock = Lock()

# # Recognition states
# recording = False
# no_hand_counter = 0

# prediction_locked = False
# last_prediction = None

# # Configuration
# NO_HAND_LIMIT = 5
# MIN_VALID_FRAMES = 12
# TARGET_LENGTH = 60

# # router = APIRouter()

# # extractor = LandmarkExtractor()
# # predictor = SignPredictor()

# # frame_buffer = deque(maxlen=SEQUENCE_LENGTH)

# # processing_lock = Lock()

# # # State management
# # no_hand_counter = 0
# # NO_HAND_LIMIT = 5

# # prediction_locked = False
# # last_prediction = None


# # =====================================================
# # RESET SEQUENCE
# # =====================================================


# @router.post("/reset")
# def reset_sequence():

#     global no_hand_counter
#     global prediction_locked, last_prediction

#     with processing_lock:

#         frame_buffer.clear()

#         no_hand_counter = 0
#         prediction_locked = False
#         last_prediction = None

#     return {"success": True, "message": "Recognition sequence reset"}


# # =====================================================
# # FRAME RECOGNITION
# # =====================================================


# @router.post("/recognize/frame")
# def recognize_frame(file: UploadFile = File(...)):

#     global no_hand_counter
#     global prediction_locked, last_prediction

#     if not file.content_type or not file.content_type.startswith("image/"):
#         raise HTTPException(status_code=400, detail="Uploaded file must be an image")

#     try:

#         image_bytes = file.file.read()

#         if not image_bytes:
#             raise ValueError("Empty image received")

#         image_array = np.frombuffer(image_bytes, dtype=np.uint8)

#         frame = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

#         if frame is None:
#             raise ValueError("Unable to decode image")

#         with processing_lock:

#             # ---------------------------------
#             # 1. EXTRACT LANDMARKS
#             # ---------------------------------

#             features = extractor.process_frame(frame)

#             hand_detected = extractor.hand_detected

#             print("HAND DETECTED:", hand_detected)

#             # ---------------------------------
#             # 2. CHECK HAND DETECTION
#             # ---------------------------------

#             if not hand_detected:

#                 no_hand_counter += 1

#                 print("No hand frames:", no_hand_counter)

#                 # Wait for temporary detection failures
#                 if no_hand_counter < NO_HAND_LIMIT:

#                     if prediction_locked:

#                         return {
#                             "success": True,
#                             "status": "predicted",
#                             "frames_collected": len(frame_buffer),
#                             "prediction": last_prediction,
#                         }

#                     return {
#                         "success": True,
#                         "status": "collecting",
#                         "frames_collected": len(frame_buffer),
#                         "prediction": None,
#                     }

#                 # Hands have been absent long enough.
#                 # Reset and wait for the next sign.

#                 frame_buffer.clear()

#                 prediction_locked = False
#                 last_prediction = None

#                 print("SIGN ENDED - WAITING FOR NEXT SIGN")

#                 return {
#                     "success": True,
#                     "status": "waiting",
#                     "frames_collected": 0,
#                     "prediction": None,
#                 }

#             # ---------------------------------
#             # 3. HAND DETECTED
#             # ---------------------------------

#             no_hand_counter = 0

#             # ---------------------------------
#             # 4. PREVENT REPEATED PREDICTIONS
#             # ---------------------------------

#             if prediction_locked:

#                 return {
#                     "success": True,
#                     "status": "predicted",
#                     "frames_collected": len(frame_buffer),
#                     "prediction": last_prediction,
#                 }

#             # ---------------------------------
#             # 5. VALIDATE FEATURES
#             # ---------------------------------

#             if features.shape != (178,):
#                 raise ValueError(f"Expected 178 features, got {features.shape}")

#             # ---------------------------------
#             # 6. COLLECT FRAMES
#             # ---------------------------------

#             frame_buffer.append(features)

#             frames_collected = len(frame_buffer)

#             print(
#                 f"Frames collected: {frames_collected} | "
#                 f"Features shape: {features.shape}"
#             )

#             if frames_collected < SEQUENCE_LENGTH:

#                 return {
#                     "success": True,
#                     "status": "collecting",
#                     "frames_collected": frames_collected,
#                     "frames_required": SEQUENCE_LENGTH,
#                     "prediction": None,
#                 }

#             # ---------------------------------
#             # 7. NORMALIZATION
#             # ---------------------------------

#             sequence = np.array(frame_buffer, dtype=np.float32)

#             sequence = extractor.normalize_sequence(sequence)

#             # ---------------------------------
#             # 8. PREDICT ONLY ONCE
#             # ---------------------------------

#             result = predictor.predict_sign(sequence)

#             print("\n========== LIVE PREDICTION ==========")
#             print("Sequence shape:", sequence.shape)
#             print("Predicted sign:", result["label"])
#             print("Confidence:", round(result["confidence"] * 100, 2), "%")
#             print("=====================================\n")

#             # Lock the prediction until hands are lowered
#             last_prediction = result.copy()
#             prediction_locked = True

#             return {
#                 "success": True,
#                 "status": "predicted",
#                 "frames_collected": frames_collected,
#                 "prediction": last_prediction,
#             }

#     except HTTPException:
#         raise

#     except Exception as e:

#         print("SIGN RECOGNITION ERROR:", repr(e))

#         raise HTTPException(status_code=500, detail=str(e))


import cv2
import numpy as np

from threading import Lock
from fastapi import APIRouter, UploadFile, File, HTTPException

from landmark_extractor import LandmarkExtractor
from predictor import SignPredictor, SEQUENCE_LENGTH

# =====================================================
# INITIALIZATION
# =====================================================

router = APIRouter()

extractor = LandmarkExtractor()
predictor = SignPredictor()

frame_buffer = []

processing_lock = Lock()


# =====================================================
# RECOGNITION STATE
# =====================================================

recording = False

no_hand_counter = 0
NO_HAND_LIMIT = 5

prediction_locked = False
last_prediction = None

MIN_VALID_FRAMES = 12


# =====================================================
# TEMPORAL RESAMPLING
# SAME AS COLAB
# =====================================================


def temporal_resampling(sequence, target_length=60):

    total_frames = len(sequence)

    if total_frames == 0:

        raise ValueError("Empty sequence")

    indices = np.linspace(0, total_frames - 1, target_length).round().astype(int)

    return sequence[indices]


# =====================================================
# PREDICT COMPLETED SIGN
# =====================================================


def predict_completed_sign():

    if len(frame_buffer) < MIN_VALID_FRAMES:

        return None

    # Original collected sequence
    sequence = np.array(frame_buffer, dtype=np.float32)

    print("\n========== PREPROCESSING ==========")

    print("Original sequence:", sequence.shape)

    # 1. NORMALIZATION
    sequence = extractor.normalize_sequence(sequence)

    print("Normalized sequence:", sequence.shape)

    # 2. TEMPORAL RESAMPLING
    sequence = temporal_resampling(sequence, target_length=SEQUENCE_LENGTH)

    print("Resampled sequence:", sequence.shape)

    # 3. PREDICTION USING ALL MODELS
    results = predictor.predict_sign(sequence)

    print("\n========== LIVE PREDICTIONS ==========")

    print("\n========== LIVE PREDICTION ==========")

    print("Predicted sign:", results["label"])

    print("Confidence:", round(results["confidence"] * 100, 2), "%")

    print("\nClass probabilities:")

    for class_name, probability in results["probabilities"].items():

        print(f"{class_name}: " f"{probability * 100:.2f}%")

    print("=====================================\n")

    return results


# =====================================================
# RESET SEQUENCE
# =====================================================


@router.post("/reset")
def reset_sequence():

    global recording
    global no_hand_counter
    global prediction_locked
    global last_prediction

    with processing_lock:

        frame_buffer.clear()

        recording = False
        no_hand_counter = 0

        prediction_locked = False
        last_prediction = None

    return {"success": True, "message": "Recognition sequence reset"}


# =====================================================
# FRAME RECOGNITION
# =====================================================


@router.post("/recognize/frame")
def recognize_frame(file: UploadFile = File(...)):

    global recording
    global no_hand_counter
    global prediction_locked
    global last_prediction

    if not file.content_type or not file.content_type.startswith("image/"):

        raise HTTPException(status_code=400, detail="Uploaded file must be an image")

    try:

        image_bytes = file.file.read()

        if not image_bytes:

            raise ValueError("Empty image received")

        image_array = np.frombuffer(image_bytes, dtype=np.uint8)

        frame = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

        if frame is None:

            raise ValueError("Unable to decode image")

        with processing_lock:

            # ---------------------------------
            # 1. EXTRACT LANDMARKS
            # ---------------------------------

            features = extractor.process_frame(frame)

            hand_detected = extractor.hand_detected

            # ---------------------------------
            # 2. NO HAND DETECTED
            # ---------------------------------

            if not hand_detected:

                if not recording:

                    if prediction_locked:

                        return {
                            "success": True,
                            "status": "predicted",
                            "frames_collected": 0,
                            "prediction": last_prediction,
                        }

                    return {
                        "success": True,
                        "status": "waiting",
                        "frames_collected": 0,
                        "prediction": None,
                    }

                no_hand_counter += 1

                # Allow temporary detection gaps
                if no_hand_counter < NO_HAND_LIMIT:

                    return {
                        "success": True,
                        "status": "collecting",
                        "frames_collected": len(frame_buffer),
                        "prediction": None,
                    }

                # ---------------------------------
                # 3. SIGN COMPLETED
                # ---------------------------------

                print("SIGN COMPLETED")

                recording = False
                no_hand_counter = 0

                results = predict_completed_sign()

                frame_buffer.clear()
                print(results)

                if results is None:

                    prediction_locked = False
                    last_prediction = None

                    return {
                        "success": True,
                        "status": "waiting",
                        "frames_collected": 0,
                        "prediction": None,
                    }

                # ---------------------------------
                # 4. LOCK PREDICTION
                # ---------------------------------

                last_prediction = results.copy()

                prediction_locked = True

                return {
                    "success": True,
                    "status": "predicted",
                    "frames_collected": 0,
                    "prediction": last_prediction,
                }

            # ---------------------------------
            # 5. HAND DETECTED
            # ---------------------------------

            no_hand_counter = 0

            # ---------------------------------
            # 6. START NEW SIGN
            # ---------------------------------

            if not recording:

                print("NEW SIGN STARTED")

                frame_buffer.clear()

                prediction_locked = False
                last_prediction = None

                recording = True

            # ---------------------------------
            # 7. VALIDATE FEATURES
            # ---------------------------------

            if features is None or np.asarray(features).shape != (178,):

                raise ValueError(
                    f"Expected 178 features, "
                    f"got {None if features is None else np.asarray(features).shape}"
                )

            # ---------------------------------
            # 8. COLLECT SIGN FRAMES
            # ---------------------------------

            frame_buffer.append(np.asarray(features, dtype=np.float32))

            print(f"Frames recorded: {len(frame_buffer)}")

            return {
                "success": True,
                "status": "collecting",
                "frames_collected": len(frame_buffer),
                "prediction": None,
            }

    except HTTPException:

        raise

    except Exception as e:

        print("SIGN RECOGNITION ERROR:", repr(e))

        raise HTTPException(status_code=500, detail=str(e))
