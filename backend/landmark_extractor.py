import os
import cv2
import numpy as np
import mediapipe as mp

from pathlib import Path
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

# =====================================================
# CONFIGURATION
# =====================================================

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "models"

HAND_MODEL = os.getenv("HAND_MODEL_PATH", str(MODEL_DIR / "hand_landmarker.task"))

POSE_MODEL = os.getenv("POSE_MODEL_PATH", str(MODEL_DIR / "pose_landmarker_lite.task"))

POSE_INDICES = [0, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

FEATURE_COUNT = 178


# =====================================================
# LANDMARK EXTRACTOR
# =====================================================


class LandmarkExtractor:

    def __init__(self):

        self.hand_detected = False
        self.timestamp_ms = 0

        if not os.path.exists(HAND_MODEL):
            raise FileNotFoundError(HAND_MODEL)

        if not os.path.exists(POSE_MODEL):
            raise FileNotFoundError(POSE_MODEL)

        hand_options = vision.HandLandmarkerOptions(
            base_options=python.BaseOptions(model_asset_path=HAND_MODEL),
            running_mode=vision.RunningMode.VIDEO,
            num_hands=2,
        )

        pose_options = vision.PoseLandmarkerOptions(
            base_options=python.BaseOptions(model_asset_path=POSE_MODEL),
            running_mode=vision.RunningMode.VIDEO,
            num_poses=1,
        )

        self.hand_detector = vision.HandLandmarker.create_from_options(hand_options)

        self.pose_detector = vision.PoseLandmarker.create_from_options(pose_options)

        print("MediaPipe detectors initialized.")

    # =================================================
    # EXTRACT FEATURES
    # =================================================

    def extract_features(self, pose_result, hand_result):

        # -------------------------
        # POSE FEATURES (52)
        # -------------------------

        pose_features = []

        if pose_result.pose_landmarks:

            landmarks = pose_result.pose_landmarks[0]

            for idx in POSE_INDICES:

                lm = landmarks[idx]

                pose_features.extend([lm.x, lm.y, lm.z, lm.visibility])

        else:

            pose_features = [0.0] * 52

        # -------------------------
        # HAND FEATURES (126)
        # -------------------------

        left_hand = [0.0] * 63
        right_hand = [0.0] * 63

        for hand, handedness in zip(hand_result.hand_landmarks, hand_result.handedness):

            label = handedness[0].category_name

            hand_features = []

            for lm in hand:

                hand_features.extend([lm.x, lm.y, lm.z])

            if label == "Left":
                left_hand = hand_features

            elif label == "Right":
                right_hand = hand_features

        # -------------------------
        # COMBINE FEATURES
        # -------------------------

        features = np.array(pose_features + left_hand + right_hand, dtype=np.float32)

        if features.shape != (FEATURE_COUNT,):

            raise ValueError(f"Expected 178 features, got {features.shape}")

        return features

    # =================================================
    # NORMALIZATION
    # SAME AS COLAB
    # =================================================

    @staticmethod
    def normalize_sequence(sequence):

        normalized = sequence.copy().astype(np.float32)

        for frame in normalized:

            # Left and right shoulder coordinates
            left_shoulder = frame[4:7]
            right_shoulder = frame[8:11]

            # Shoulder visibility
            left_visibility = frame[7]
            right_visibility = frame[11]

            # Skip if shoulders are not reliably detected
            if left_visibility < 0.5 or right_visibility < 0.5:
                continue

            # Shoulder center
            shoulder_center = (left_shoulder + right_shoulder) / 2

            # Shoulder width
            shoulder_width = np.linalg.norm(left_shoulder - right_shoulder)

            if shoulder_width < 1e-6:
                continue

            # Normalize pose coordinates
            for i in range(13):

                start = i * 4

                if np.all(frame[start : start + 4] == 0):
                    continue

                frame[start : start + 3] = (
                    frame[start : start + 3] - shoulder_center
                ) / shoulder_width

            # Normalize left and right hand coordinates
            for hand_start in [52, 115]:

                hand = frame[hand_start : hand_start + 63]

                if np.any(hand != 0):

                    for j in range(21):

                        start = hand_start + j * 3

                        frame[start : start + 3] = (
                            frame[start : start + 3] - shoulder_center
                        ) / shoulder_width

        return normalized

    # =================================================
    # PROCESS ONE WEBCAM FRAME
    # =================================================

    def process_frame(self, frame):

        if frame is None or frame.size == 0:

            raise ValueError("Invalid webcam frame")

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        rgb = np.ascontiguousarray(rgb)

        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)

        # Strictly increasing timestamps
        self.timestamp_ms += 33

        pose_result = self.pose_detector.detect_for_video(mp_image, self.timestamp_ms)

        hand_result = self.hand_detector.detect_for_video(mp_image, self.timestamp_ms)

        self.hand_detected = len(hand_result.hand_landmarks) > 0

        features = self.extract_features(pose_result, hand_result)

        return features

    # =================================================
    # CLEANUP
    # =================================================

    def close(self):

        self.hand_detector.close()
        self.pose_detector.close()

        print("MediaPipe detectors closed.")
