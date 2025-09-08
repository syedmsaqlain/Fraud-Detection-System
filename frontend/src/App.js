import React, { useState } from "react";
import "./App.css";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

function App() {
  const [formData, setFormData] = useState({
    txn_id: Date.now().toString(),
    card_id: "",
    amount: "",
    currency: "USD",
    merchant: "",
    ip: "",
    geo: "",
    device_os: "",
    device_browser: "",
    card_blacklisted: false,
  });

  const [score, setScore] = useState(null);
  const [decision, setDecision] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]); // line chart
  const [decisionCounts, setDecisionCounts] = useState({
    ALLOW: 0,
    REVIEW: 0,
    BLOCK: 0,
  }); // pie chart

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        txn_id: formData.txn_id,
        card_id: formData.card_id,
        amount: parseFloat(formData.amount),
        currency: formData.currency,
        merchant: formData.merchant || null,
        ip: formData.ip || null,
        geo:
          formData.geo && formData.geo.includes(",")
            ? formData.geo.split(",").map((n) => parseFloat(n.trim()))
            : null,
        timestamp: Math.floor(Date.now() / 1000),
        device: {
          os: formData.device_os || null,
          browser: formData.device_browser || null,
        },
        card_blacklisted: formData.card_blacklisted,
      };

      const res = await fetch("http://localhost:8000/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);

      const data = await res.json();
      const newScore = data.score.toFixed(2);

      setScore(newScore);
      setDecision(data.decision);
      setError(null);

      // history for line chart
      setHistory((prev) => [
        ...prev,
        { txn: payload.txn_id, score: parseFloat(newScore) },
      ]);

      // counts for pie chart
      setDecisionCounts((prev) => ({
        ...prev,
        [data.decision]: prev[data.decision] + 1,
      }));
    } catch (err) {
      console.error(err);
      setError("Failed to get response from backend");
    }
  };

  // colors for decisions
  const COLORS = {
    ALLOW: "#28a745", // green
    REVIEW: "#ffc107", // yellow
    BLOCK: "#dc3545", // red
  };

  const pieData = Object.keys(decisionCounts).map((key) => ({
    name: key,
    value: decisionCounts[key],
  }));

  return (
    <div className="app-container">
      <h1>
          <div className="logo">FS</div>
          FraudShield AI
      </h1>


      {/* Transaction Form */}
      <div className="panel">
        <h2>Transaction Test</h2>
        <form onSubmit={handleSubmit} className="txn-form grid-form">
          <label>
            Card ID
            <input
              type="text"
              name="card_id"
              placeholder="4111 1111 1111 1111"
              value={formData.card_id}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Amount
            <input
              type="number"
              name="amount"
              placeholder="5000"
              value={formData.amount}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Currency
            <input
              type="text"
              name="currency"
              value={formData.currency}
              onChange={handleChange}
            />
          </label>
          <label>
            Merchant
            <input
              type="text"
              name="merchant"
              value={formData.merchant}
              onChange={handleChange}
            />
          </label>
          <label>
            IP Address
            <input
              type="text"
              name="ip"
              value={formData.ip}
              onChange={handleChange}
            />
          </label>
          <label>
            Geo (lat,lon)
            <input
              type="text"
              name="geo"
              value={formData.geo}
              onChange={handleChange}
            />
          </label>
          <label>
            Device OS
            <input
              type="text"
              name="device_os"
              value={formData.device_os}
              onChange={handleChange}
            />
          </label>
          <label>
            Device Browser
            <input
              type="text"
              name="device_browser"
              value={formData.device_browser}
              onChange={handleChange}
            />
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              name="card_blacklisted"
              checked={formData.card_blacklisted}
              onChange={handleChange}
            />
            Blacklisted Card
          </label>
          <div className="full-width">
            <button type="submit" className="submit-btn">
              Run Fraud Check
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      <div className="panel results-panel">
        <h2>Results</h2>
        {error && <p className="error">{error}</p>}
        {score !== null && decision && (
          <div className="results">
            <p>
              Fraud Score: <strong>{score}</strong>
            </p>
            <p>
              Decision: <strong>{decision}</strong>
            </p>
          </div>
        )}
      </div>

      {/* Analytics */}
      <div className="panel">
        <h2>Analytics</h2>
        {history.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={history}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="txn" hide />
              <YAxis domain={[0, 1]} />
              <Tooltip />
              <Line type="monotone" dataKey="score" stroke="#007bff" />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p>No data yet. Run some transactions.</p>
        )}
      </div>

      {/* Decision Distribution */}
      <div className="panel">
        <h2>Decision Distribution</h2>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              outerRadius={100}
              label
            >
              {pieData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[entry.name] || "#8884d8"}
                />
              ))}
            </Pie>
            <Legend />
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default App;
