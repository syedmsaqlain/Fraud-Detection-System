import numpy as np
import os, joblib
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.ensemble import IsolationForest, RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import StackingClassifier
from sklearn.metrics import roc_auc_score, classification_report

MODEL_DIR = os.getenv('MODEL_DIR', 'models')
os.makedirs(MODEL_DIR, exist_ok=True)

X, y = make_classification(n_samples=30000, n_features=4, n_informative=4, n_redundant=0,
                           weights=[0.995], flip_y=0.01, class_sep=2.0, random_state=42)
X[:,0] = np.abs(X[:,0]); X[:,0] = (X[:,0]/X[:,0].max())*5000
X[:,1] = np.abs(X[:,1]); X[:,1] = (X[:,1]/X[:,1].max())*2000
X[:,2] = np.abs(X[:,2]); X[:,2] = (X[:,2]/X[:,2].max())*20
X[:,3] = np.abs(X[:,3]); X[:,3] = (X[:,3]/X[:,3].max())*48

iforest = IsolationForest(n_estimators=200, contamination=0.005, random_state=42)
X_norm = X[y==0]
iforest.fit(X_norm)
joblib.dump(iforest, f"{MODEL_DIR}/iforest.joblib")

anom = -1.0 * iforest.score_samples(X)
anom = (anom - anom.min()) / (np.ptp(anom) + 1e-9)
X_with_anom = np.hstack([X, anom.reshape(-1,1)])

X_train, X_test, y_train, y_test = train_test_split(X_with_anom, y, test_size=0.2, random_state=42, stratify=y)

estimators = [
    ('rf', RandomForestClassifier(n_estimators=100, random_state=42)),
    ('hgb', HistGradientBoostingClassifier(random_state=42)),
]
stack = StackingClassifier(estimators=estimators, final_estimator=LogisticRegression(), n_jobs=-1, passthrough=False)
stack.fit(X_train, y_train)
preds = stack.predict_proba(X_test)[:,1]
print('ROC AUC:', roc_auc_score(y_test, preds))
print(classification_report(y_test, stack.predict(X_test)))
joblib.dump(stack, f"{MODEL_DIR}/stack.joblib")
print('Saved models to', MODEL_DIR)
