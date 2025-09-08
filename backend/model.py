import os
import joblib
import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import StackingClassifier

MODEL_DIR = os.getenv('MODEL_DIR', 'models')

class FraudEnsemble:
    def __init__(self):
        self.iforest = None
        self.stack = None

    def load(self):
        if os.path.exists(f"{MODEL_DIR}/iforest.joblib"):
            self.iforest = joblib.load(f"{MODEL_DIR}/iforest.joblib")
        if os.path.exists(f"{MODEL_DIR}/stack.joblib"):
            self.stack = joblib.load(f"{MODEL_DIR}/stack.joblib")

    def save(self):
        os.makedirs(MODEL_DIR, exist_ok=True)
        if self.iforest is not None:
            joblib.dump(self.iforest, f"{MODEL_DIR}/iforest.joblib")
        if self.stack is not None:
            joblib.dump(self.stack, f"{MODEL_DIR}/stack.joblib")

    def predict_score(self, X):
        if self.iforest:
            anom = -1.0 * self.iforest.score_samples(X)
            anom = (anom - anom.min()) / (np.ptp(anom) + 1e-9)
        else:
            anom = np.zeros(X.shape[0])
        if self.stack:
            # append anomaly as last column expected by stack training
            X_aug = np.hstack([X, anom.reshape(-1,1)])
            prob = self.stack.predict_proba(X_aug)[:,1]
        else:
            prob = np.zeros(X.shape[0])
        w_supervised = 0.75 if self.stack else 0.0
        w_anom = 1.0 - w_supervised
        score = w_supervised * prob + w_anom * anom
        return score
