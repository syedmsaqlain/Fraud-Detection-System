import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

function Dashboard({ transactions }) {
  const buckets = Array.from({length:10}, (_,i)=>({bucket: (i*0.1).toFixed(1)+'-'+((i+1)*0.1).toFixed(1), count:0}));
  const decisions = {ALLOW:0, REVIEW:0, BLOCK:0};
  transactions.forEach(txn=>{
    const s = Number(txn.score) || 0;
    const idx = Math.min(9, Math.floor(s*10));
    buckets[idx].count++;
    if (txn.decision) decisions[txn.decision] = (decisions[txn.decision]||0)+1;
  });
  const barData = buckets;
  const pieData = [{name:'ALLOW', value:decisions.ALLOW},{name:'REVIEW',value:decisions.REVIEW},{name:'BLOCK',value:decisions.BLOCK}];
  const COLORS = ['#28a745','#ffc107','#dc3545'];
  return (
    <div className="bg-white p-4 rounded shadow mt-4">
      <h2 className="text-2xl font-bold mb-3">Analytics</h2>
      <div style={{width:'100%', height:260}}>
        <ResponsiveContainer>
          <BarChart data={barData}><XAxis dataKey="bucket" tick={{fontSize:10}}/><YAxis/><Tooltip/><Bar dataKey="count" fill="#8884d8" /></BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4" style={{width:'100%', height:260}}>
        <ResponsiveContainer>
          <PieChart><Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>{pieData.map((e,i)=>(<Cell key={i} fill={COLORS[i%COLORS.length]} />))}</Pie><Tooltip/><Legend/></PieChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4">
        <h3 className="font-semibold mb-2">Recent Transactions</h3>
        <div className="space-y-2">
          {transactions.slice(0,10).map((t,idx)=>(<div key={t.txn_id+idx} className="p-2 border rounded flex justify-between items-center"><div><div className="text-sm font-medium">{t.txn_id} — {t.card_id}</div><div className="text-xs text-gray-600">Score: {t.score}</div></div><div><span className={`px-2 py-1 rounded text-white ${t.decision==='BLOCK'?'bg-red-600':t.decision==='REVIEW'?'bg-yellow-500':'bg-green-600'}`}>{t.decision}</span></div></div>))}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
