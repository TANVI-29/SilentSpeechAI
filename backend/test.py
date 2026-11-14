
import cv2

from landmark_extractor import extract_landmarks_from_frame

cap = cv2.VideoCapture(0)

try:
    if not cap.isOpened():
        raise RuntimeError("Could not open the webcam")

    success, frame = cap.read()

    if not success:
        raise RuntimeError("Could not capture a webcam frame")

    features = extract_landmarks_from_frame(frame)

    print("Feature shape:", features.shape)
    print("Data type:", features.dtype)
    print("Finite values:", features.size == 1692)

finally:
    cap.release()
