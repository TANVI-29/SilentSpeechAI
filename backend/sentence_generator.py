# sentence_generator.py

import re
import pickle
from pathlib import Path

import numpy as np
import tensorflow as tf

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "sentence_generator.keras"
GLOSS_VECTORIZER_PATH = MODEL_DIR / "gloss_vectorizer.pkl"
TARGET_VECTORIZER_PATH = MODEL_DIR / "target_vectorizer.pkl"

MAX_TARGET_LEN = 20


class SentenceGenerator:

    def __init__(self):

        self.model = None
        self.gloss_vectorizer = None
        self.target_vectorizer = None

        self.loaded = False

    def load(self):

        if self.loaded:
            return

        self.model = tf.keras.models.load_model(MODEL_PATH, compile=False)

        with open(GLOSS_VECTORIZER_PATH, "rb") as f:
            self.gloss_vectorizer = pickle.load(f)

        with open(TARGET_VECTORIZER_PATH, "rb") as f:
            self.target_vectorizer = pickle.load(f)

        self.vocabulary = self.target_vectorizer.get_vocabulary()

        self.start_id = self.vocabulary.index("[START]")
        self.end_id = self.vocabulary.index("[END]")

        self.loaded = True

        print("Sentence generation model loaded successfully")

    def generate(self, gloss_text):

        self.load()

        # Convert gloss sequence into encoder input
        encoder_input = self.gloss_vectorizer(tf.constant([gloss_text]))

        # Start decoder with START token
        decoder_length = MAX_TARGET_LEN - 1

        generated_ids = [self.start_id]

        for step in range(decoder_length):

            decoder_input = np.zeros((1, decoder_length), dtype=np.int32)

            decoder_input[0, : len(generated_ids)] = generated_ids

            # Predict next token
            predictions = self.model([encoder_input, decoder_input], training=False)

            predicted_id = int(tf.argmax(predictions[0, step, :], axis=-1).numpy())

            if predicted_id == self.end_id:
                break

            generated_ids.append(predicted_id)

        # Convert token IDs into words
        words = [
            self.vocabulary[token_id]
            for token_id in generated_ids[1:]
            if token_id > 1 and token_id < len(self.vocabulary)
        ]

        sentence = " ".join(words)

        # Fix spaces before punctuation
        sentence = re.sub(r"\s+([.,!?;:])", r"\1", sentence)

        return sentence.strip()


# Create one reusable instance
sentence_generator = SentenceGenerator()


def generate_sentence(gloss_text):

    return sentence_generator.generate(gloss_text)
