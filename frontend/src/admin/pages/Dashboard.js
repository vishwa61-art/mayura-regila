import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardApi } from '../services/adminApi';
import { formatCurrency, formatDate, StatusPill } from '../utils';
import { GaugeChart } from '../components/Charts';
import AdminIcon from '../components/AdminIcon';

const Dashboard = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = async () => {
    setLoading(true);
    try {
      setSummary(await dashboardApi.summary());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (loading) return <div className="admin-loading">Loading dashboard...</div>;
  if (error) return <div className="admin-error">{error}</div>;
  if (!summary) return null;

  const completionPct = summary.totalOrders ? (summary.deliveredOrders / summary.totalOrders) * 100 : 0;
  const cancelPct = summary.totalOrders ? (summary.cancelledOrders / summary.totalOrders) * 100 : 0;

  return (
    <section className="dashboard-page">
      {/* Executive KPI Overview */}
      <div className="hero-stats">
        <div className="hero-card">
          <span className="stat-icon gold"><AdminIcon name="sales" /></span>
          <span className="hero-label">Total Sales</span>
          <strong>{formatCurrency(summary.totalRevenue)}</strong>
          <span className="hero-change up">▲ All-time revenue</span>
        </div>
        <div className="hero-card">
          <span className="stat-icon teal"><AdminIcon name="orders" /></span>
          <span className="hero-label">Total Orders</span>
          <strong>{summary.totalOrders}</strong>
          <span className="hero-change up">{summary.pendingOrders}<small>pending</small></span>
        </div>
        <div className="hero-card">
          <span className="stat-icon green"><AdminIcon name="complete" /></span>
          <span className="hero-label">Order Complete</span>
          <strong>{summary.deliveredOrders}</strong>
          <span className="hero-change up">▲ {completionPct.toFixed(1)}%<small>vs total</small></span>
        </div>
        <div className="hero-card">
          <span className="stat-icon red"><AdminIcon name="cancel" /></span>
          <span className="hero-label">Cancel Order</span>
          <strong>{summary.cancelledOrders}</strong>
          <span className="hero-change down">▲ {cancelPct.toFixed(1)}%<small>vs total</small></span>
        </div>
      </div>

      {/* Store Snapshot */}
      <div className="stats-grid">
        <div className="stat-card"><span className="stat-icon purple"><AdminIcon name="customers" /></span><span>Customers</span><strong>{summary.totalCustomers}</strong><em>Registered buyers</em></div>
        <div className="stat-card"><span className="stat-icon gold"><AdminIcon name="product" /></span><span>Products</span><strong>{summary.totalProducts}</strong><em>{summary.outOfStock} out of stock</em></div>
        <div className="stat-card"><span className="stat-icon red"><AdminIcon name="warning" /></span><span>Low Stock</span><strong>{summary.lowStock}</strong><em>Needs restock</em></div>
        <div className="stat-card"><span className="stat-icon gold"><AdminIcon name="offers" /></span><span>Active Coupons</span><strong>{summary.activeCoupons || 0}</strong><em>Currently running</em></div>
        <div className="stat-card"><span className="stat-icon teal"><AdminIcon name="reviews" /></span><span>Pending Reviews</span><strong>{summary.pendingReviews || 0}</strong><em>Awaiting moderation</em></div>
        <div className="stat-card"><span className="stat-icon green"><AdminIcon name="rating" /></span><span>Avg Rating</span><strong>{Number(summary.avgRating).toFixed(1)}</strong><em>Across catalogue</em></div>
      </div>

      {/* Order Progress + Quick Controls */}
      <div className="dashboard-grid">
        <div className="admin-panel-card">
          <div className="panel-heading"><div><span>ORDER COMPLETION</span><h2>Target</h2></div></div>
          <GaugeChart percent={completionPct} />
          <p className="gauge-caption">
            <strong>{summary.deliveredOrders}</strong> of <strong>{summary.totalOrders}</strong> orders delivered
          </p>
          <div className="gauge-breakdown">
            <div><span>Total</span><strong>{summary.totalOrders}</strong></div>
            <div><span>Delivered</span><strong>{summary.deliveredOrders}</strong></div>
            <div><span>Pending</span><strong>{summary.pendingOrders}</strong></div>
          </div>
        </div>
        <div className="admin-panel-card quick-card">
          <div className="panel-heading"><div><span>QUICK ACTIONS</span><h2>Store controls</h2></div></div>
          <button onClick={() => navigate('/admin/analytics')}><AdminIcon name="analytics" size={16} /> View Full Analytics</button>
          <button onClick={() => navigate('/admin/products')}><AdminIcon name="product" size={16} /> Add New Product</button>
          <button onClick={() => navigate('/admin/orders')}><AdminIcon name="orders" size={16} /> Manage Orders</button>
          <button onClick={() => navigate('/admin/offers')}><AdminIcon name="offers" size={16} /> Create Offer</button>
          <button onClick={() => navigate('/admin/inventory')}><AdminIcon name="inventory" size={16} /> Check Inventory</button>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="admin-panel-card table-card">
        <div className="panel-heading"><div><span>RECENT ORDERS</span><h2>Latest activity</h2></div><button onClick={() => navigate('/admin/orders')}>View all</button></div>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>ORDER</th><th>CUSTOMER</th><th>TOTAL</th><th>STATUS</th><th>PAYMENT</th><th>DATE</th></tr></thead>
            <tbody>
              {summary.recentOrders.map((o) => (
                <tr key={o.id}>
                  <td>{o.orderNumber}</td>
                  <td>{o.customerName}</td>
                  <td>{formatCurrency(o.total)}</td>
                  <td><StatusPill value={o.orderStatus} /></td>
                  <td><StatusPill value={o.paymentStatus} /></td>
                  <td>{formatDate(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!summary.recentOrders.length && <div className="empty-table">No orders yet.</div>}
        </div>
      </div>

      {summary.topProducts.length > 0 && (
        <div className="admin-panel-card table-card">
          <div className="panel-heading"><div><span>BEST SELLERS</span><h2>Top products</h2></div></div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>PRODUCT</th><th>UNITS SOLD</th><th>REVENUE</th></tr></thead>
              <tbody>
                {summary.topProducts.map((p) => (
                  <tr key={p.name}><td>{p.name}</td><td>{p.unitsSold}</td><td>{formatCurrency(p.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

export default Dashboard;
