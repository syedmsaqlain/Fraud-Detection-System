from fastapi import FastAPI
from pydantic import BaseModel
import numpy as np, time
from model import FraudEnsemble
from feature_store import FeatureStore
from rules import simple_rules
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI(title='FraudShield AI - Enhanced')
# Allow frontend (React) to talk to backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or ["http://localhost:3000"] for stricter control
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
model = FraudEnsemble()
model.load()
fs = FeatureStore()

class Transaction(BaseModel):
    txn_id: str
    card_id: str
    amount: float
    currency: str = 'USD'
    merchant: str = None
    ip: str = None
    geo: list = None
    timestamp: int = None
    device: dict = None
    card_blacklisted: bool = False

@app.get('/health')
def health():
    return {'status':'ok','model_loaded': model.iforest is not None or model.stack is not None}

@app.post('/score')
def score(txn: Transaction):
    txn_dict = txn.dict()
    fs_key = f"card:{txn.card_id}"
    features = fs.get_features(fs_key) or {}
    override, reason = simple_rules(txn_dict, features)
    amt = txn.amount
    avg = features.get('avg_amount_30d', 0.0)
    cnt10 = features.get('txn_count_10min', 0)
    hours = features.get('hours_since_last_txn', 24)
    X = np.array([[amt, avg, cnt10, hours]], dtype=float)
    score_val = float(model.predict_score(X)[0])
    decision = 'ALLOW'
    if override == 'BLOCK':
        decision = 'BLOCK'
    elif override == 'REVIEW':
        decision = 'REVIEW'
    else:
        if score_val > 0.95:
            decision = 'BLOCK'
        elif score_val > 0.7:
            decision = 'REVIEW'
    now = int(time.time())
    updated = features.copy()
    updated['last_txn_ts'] = txn.timestamp or now
    updated['last_txn_geo'] = txn.geo
    prev_avg = updated.get('avg_amount_30d', 0.0)
    prev_count = updated.get('count_30d', 0)
    new_count = prev_count + 1
    new_avg = (prev_avg * prev_count + amt) / new_count if new_count>0 else amt
    updated['count_30d'] = new_count
    updated['avg_amount_30d'] = new_avg
    updated['txn_count_10min'] = updated.get('txn_count_10min', 0) + 1
    updated['hours_since_last_txn'] = 0
    fs.set_features(fs_key, updated, ttl=24*3600)
    return {'txn_id': txn.txn_id, 'score': round(score_val,4), 'decision': decision, 'rule_override': reason, 'features': updated}

@app.post('/feedback')
def feedback(payload: dict):
    txn_id = payload.get('txn_id')
    key = f"feedback:{txn_id}"
    fs.set_features(key, {'payload': payload}, ttl=7*24*3600)
    return {'status':'ok'}
