def simple_rules(txn, features):
    if txn.get('card_blacklisted'):
        return 'BLOCK', 'card_blacklisted'
    if features and 'last_txn_ts' in features and 'last_txn_geo' in features:
        last_ts = features['last_txn_ts']
        last_geo = features['last_txn_geo']
        cur_geo = txn.get('geo')
        if last_geo and cur_geo and last_ts:
            time_diff = max(1, txn.get('timestamp', last_ts) - last_ts)
            dist = ((last_geo[0]-cur_geo[0])**2 + (last_geo[1]-cur_geo[1])**2)**0.5
            speed = dist / (time_diff / 3600.0)
            if speed > 2000:
                return 'REVIEW', 'impossible_travel'
    if features and 'avg_amount_30d' in features:
        avg = features['avg_amount_30d'] or 0
        if avg > 0 and txn.get('amount',0) > 10 * avg:
            return 'REVIEW', 'amount_spike'
    if features and 'txn_count_10min' in features:
        if features['txn_count_10min'] >= 5 and txn.get('amount',0) < 2:
            return 'REVIEW', 'card_testing'
    return None, None
