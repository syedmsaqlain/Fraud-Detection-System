import React, { useState } from 'react';
import axios from 'axios';

function TransactionForm({ addTransaction }) {
  const [txn, setTxn] = useState({txn_id:'txn_'+Date.now(), card_id:'card_1', amount:50, geo:[24.86,67.01], timestamp: Math.floor(Date.now()/1000)});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const {name, value} = e.target;
    setTxn(prev => ({...prev, [name]: name==='amount'? Number(value): value}));
  };
  const handleGeo = (e) => setTxn(prev => ({...prev, geo: e.target.value.split(',').map(Number)}));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/score', txn);
      setResult(res.data);
      addTransaction(res.data);
    } catch (err) {
      alert('Error calling backend. Make sure backend is running on http://localhost:8000');
      console.error(err);
    } finally { setLoading(false); }
  };

  return (
    <div className="bg-white p-4 rounded shadow mb-4">
      <h2 className="text-2xl font-bold mb-3">Test Transaction</h2>
      <form onSubmit={submit} className="space-y-3">
        <input name="txn_id" value={txn.txn_id} onChange={handleChange} className="w-full p-2 border rounded" />
        <input name="card_id" value={txn.card_id} onChange={handleChange} className="w-full p-2 border rounded" />
        <input name="amount" value={txn.amount} type="number" onChange={handleChange} className="w-full p-2 border rounded" />
        <input name="geo" defaultValue={txn.geo.join(',')} onChange={handleGeo} className="w-full p-2 border rounded" />
        <div className="flex gap-2">
          <button disabled={loading} type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded">Submit</button>
          <button type="button" onClick={()=>{ setTxn({...txn, amount: Math.round(Math.random()*5000)}); }} className="px-4 py-2 border rounded">Random Amount</button>
        </div>
      </form>
      {result && (
        <div className="mt-4 p-3 bg-gray-50 border rounded">
          <p><strong>Decision:</strong> {result.decision}</p>
          <p><strong>Score:</strong> {result.score}</p>
          <p><strong>Rule Triggered:</strong> {result.rule_override}</p>
        </div>
      )}
    </div>
  );
}

export default TransactionForm;
