import cv2
import mediapipe as mp
import numpy as np
import os
import pickle

from mediapipe.tasks import python
from mediapipe.tasks.python import vision


# =========================================
# PATHS
# =========================================

DATASET_PATH = r"C:\Users\TANVI CHIMAN\Downloads\silentspeech-ai\sign model\sign_data\sign_data"

MODEL_PATH = r"C:\Users\TANVI CHIMAN\Downloads\silentspeech-ai\sign model\hand_landmarker.task"

OUTPUT_PATH = r"C:\Users\TANVI CHIMAN\Downloads\silentspeech-ai\sign model\landmark_data.pkl"


# =========================================
# CREATE MEDIAPIPE HAND LANDMARKER
# =========================================

base_options = python.BaseOptions(
    model_asset_path=MODEL_PATH
)

options = vision.HandLandmarkerOptions(
    base_options=base_options,
    num_hands=2
)

detector = vision.HandLandmarker.create_from_options(
    options
)


# =========================================
# STORAGE
# =========================================

X = []
y = []


# =========================================
# GO THROUGH EVERY WORD FOLDER
# =========================================

word_folders = os.listdir(DATASET_PATH)

print("Found folders:", len(word_folders))


for word in word_folders:

    word_path = os.path.join(DATASET_PATH, word)

    # Skip files
    if not os.path.isdir(word_path):
        continue

    print("\nProcessing word:", word)


    # =====================================
    # GO THROUGH EVERY VIDEO
    # =====================================

    videos = os.listdir(word_path)

    for video_name in videos:

        if not video_name.lower().endswith(
            (".mp4", ".avi", ".mov", ".mkv")
        ):
            continue


        video_path = os.path.join(
            word_path,
            video_name
        )

        print("  Video:", video_name)


        # =================================
        # OPEN VIDEO
        # =================================

        cap = cv2.VideoCapture(video_path)

        if not cap.isOpened():

            print("  ❌ Could not open video")

            continue


        sequence = []


        # =================================
        # READ FRAMES
        # =================================

        while True:

            ret, frame = cap.read()

            if not ret:
                break


            # BGR → RGB
            rgb_frame = cv2.cvtColor(
                frame,
                cv2.COLOR_BGR2RGB
            )


            # MediaPipe image
            mp_image = mp.Image(
                image_format=mp.ImageFormat.SRGB,
                data=rgb_frame
            )


            # Detect hands
            result = detector.detect(
                mp_image
            )


            # =================================
            # 126 FEATURES
            # =================================

            frame_landmarks = np.zeros(126)


            for hand_index, hand_landmarks in enumerate(
                result.hand_landmarks
            ):

                if hand_index >= 2:
                    break


                start = hand_index * 63


                for landmark_index, landmark in enumerate(
                    hand_landmarks
                ):

                    frame_landmarks[
                        start + landmark_index * 3
                    ] = landmark.x

                    frame_landmarks[
                        start + landmark_index * 3 + 1
                    ] = landmark.y

                    frame_landmarks[
                        start + landmark_index * 3 + 2
                    ] = landmark.z


            sequence.append(
                frame_landmarks
            )


        cap.release()


        # =================================
        # SAVE THIS VIDEO
        # =================================

        if len(sequence) > 0:

            X.append(
                np.array(sequence)
            )

            y.append(word)

            print(
                "  ✅ Frames:",
                len(sequence)
            )


# =========================================
# CLOSE MEDIAPIPE
# =========================================

detector.close()


# =========================================
# SAVE EVERYTHING
# =========================================

data = {
    "X": X,
    "y": y
}


with open(
    OUTPUT_PATH,
    "wb"
) as file:

    pickle.dump(
        data,
        file
    )


# =========================================
# FINAL RESULT
# =========================================

print("\n================================")
print("DATASET EXTRACTION COMPLETE")
print("================================")

print("Total videos:", len(X))
print("Total labels:", len(y))

print("\nExample:")
print("First video shape:", X[0].shape)
print("First label:", y[0])

print("\nSaved to:")
print(OUTPUT_PATH)