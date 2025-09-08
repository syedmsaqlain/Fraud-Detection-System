import os, json, time
try:
    import redis
except Exception:
    redis = None

REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')

class FeatureStore:
    def __init__(self):
        self.client = None
        if redis:
            try:
                self.client = redis.from_url(REDIS_URL)
                self.client.ping()
            except Exception:
                self.client = None
        self.memory = {}

    def set_features(self, key, features: dict, ttl=3600):
        val = json.dumps({'ts': int(time.time()), 'features': features})
        if self.client:
            self.client.setex(key, ttl, val)
        else:
            self.memory[key] = (int(time.time()), features)

    def get_features(self, key):
        if self.client:
            raw = self.client.get(key)
            if not raw:
                return None
            obj = json.loads(raw)
            return obj.get('features')
        else:
            val = self.memory.get(key)
            if not val:
                return None
            return val[1]
