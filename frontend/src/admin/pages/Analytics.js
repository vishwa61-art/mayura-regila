import React, { useEffect, useState } from 'react';
import { dashboardApi } from '../services/adminApi';
import { formatCurrency } from '../utils';
import { DonutChart, StockTrendChart, MultiLineChart, PieChart, DailyRevenueChart } from '../components/Charts';
import AdminIcon from '../components/AdminIcon';

const RANGES = [7, 30, 90];

const monthLabel = (ym) => {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
};

const Analytics = () => {
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [report, setReport] = useState(null);
  const [expandedChart, setExpandedChart] = useState(null);
  const [expandedDays, setExpandedDays] = useState(30);
  const [expandedReport, setExpandedReport] = useState(null);
  const [expandedLoading, setExpandedLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [sumData, repData] = await Promise.all([
          summary ? Promise.resolve(summary) : dashboardApi.summary(),
          dashboardApi.reports(days),
        ]);
        if (!active) return;
        setSummary(sumData);
        setReport(repData);
        setError('');
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [days]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!expandedChart) return;
    setExpandedLoading(true);
    dashboardApi.reports(expandedDays)
      .then(setExpandedReport)
      .catch((err) => setError(err.message))
      .finally(() => setExpandedLoading(false));
  }, [expandedChart, expandedDays]);

  if (loading && !summary) return <div className="admin-loading">Loading analytics...</div>;
  if (error) return <div className="admin-error">{error}</div>;
  if (!summary) return null;

  const periodRevenue = report ? report.salesByDay.reduce((s, r) => s + r.revenue, 0) : 0;
  const periodOrders = report ? report.salesByDay.reduce((s, r) => s + r.orders, 0) : 0;
  const avgOrderValue = periodOrders ? periodRevenue / periodOrders : 0;
  const completionPct = summary.totalOrders ? (summary.deliveredOrders / summary.totalOrders) * 100 : 0;
  const monthlyStats = (summary.monthlyRevenue || []).map((m) => ({ ...m, label: monthLabel(m.month) }));

  const openChart = (chart) => {
    setExpandedChart(chart);
    setExpandedDays(days);
    setExpandedReport(null);
  };

  const expandedData = expandedReport ? expandedReport.salesByDay.map((d) => ({
    ...d,
    label: new Date(`${d.date}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
  })) : [];

  const expandedCategoryData = expandedReport ? expandedReport.salesByCategory.map((c) => ({
    category: c.category,
    revenue: c.revenue,
  })) : [];

  return (
    <section className="dashboard-page">
      <div className="admin-toolbar">
        <div className="pill-list">
          {RANGES.map((r) => (
            <button key={r} className={`admin-btn small ${days === r ? 'primary' : ''}`} onClick={() => setDays(r)}>
              Last {r} days
            </button>
          ))}
        </div>
      </div>

      {/* Business Intelligence KPIs */}
      <div className="hero-stats">
        <div className="hero-card">
          <span className="stat-icon gold"><AdminIcon name="sales" /></span>
          <span className="hero-label">Period Revenue</span>
          <strong>{formatCurrency(periodRevenue)}</strong>
          <span className="hero-change up">Last {days} days</span>
        </div>
        <div className="hero-card">
          <span className="stat-icon teal"><AdminIcon name="orders" /></span>
          <span className="hero-label">Period Orders</span>
          <strong>{periodOrders}</strong>
          <span className="hero-change up">Last {days} days</span>
        </div>
        <div className="hero-card">
          <span className="stat-icon green"><AdminIcon name="analytics" /></span>
          <span className="hero-label">Avg Order Value</span>
          <strong>{formatCurrency(avgOrderValue)}</strong>
          <span className="hero-change up">Per order</span>
        </div>
        <div className="hero-card">
          <span className="stat-icon gold"><AdminIcon name="complete" /></span>
          <span className="hero-label">Completion Rate</span>
          <strong>{completionPct.toFixed(1)}%</strong>
          <span className="hero-change up">{summary.deliveredOrders} delivered</span>
        </div>
      </div>

      {/* Revenue by Day + 6-Month Statistic */}
      <div className="dashboard-grid">
        <div className="admin-panel-card chart-card">
          <div className="panel-heading"><div><span>LAST {days} DAYS</span><h2>Revenue by day</h2></div></div>
          <div className="expandable-chart" role="button" tabIndex={0} onClick={() => openChart('revenue')} onKeyDown={(e) => e.key === 'Enter' && openChart('revenue')}>
            {report && report.salesByDay.length ? <DailyRevenueChart data={report.salesByDay} /> : <div className="empty-table">No orders in this range.</div>}
          </div>
        </div>
        <div className="admin-panel-card">
          <div className="panel-heading"><div><span>LAST 6 MONTHS</span><h2>Revenue vs orders</h2></div></div>
          <div className="expandable-chart" role="button" tabIndex={0} onClick={() => openChart('statistic')} onKeyDown={(e) => e.key === 'Enter' && openChart('statistic')}>
            <MultiLineChart data={monthlyStats} />
          </div>
        </div>
      </div>

      {/* Category Split, Order Mix, Monthly Trend */}
      <div className="dashboard-grid dashboard-grid-charts dashboard-grid-charts-3">
        <div className="admin-panel-card table-card">
          <div className="panel-heading"><div><span>CATEGORY SPLIT</span><h2>Sales by category</h2></div></div>
          <div className="expandable-chart" role="button" tabIndex={0} onClick={() => openChart('category')} onKeyDown={(e) => e.key === 'Enter' && openChart('category')}>
            <DonutChart data={summary.categoryBreakdown || []} />
          </div>
        </div>
        <div className="admin-panel-card table-card">
          <div className="panel-heading"><div><span>ORDER MIX</span><h2>Orders by status</h2></div></div>
          <PieChart
            data={[
              { label: 'Delivered', value: summary.deliveredOrders, color: '#1F8A4C' },
              { label: 'Pending', value: summary.pendingOrders, color: '#C9A227' },
              { label: 'Processing', value: Math.max(summary.totalOrders - summary.deliveredOrders - summary.pendingOrders - summary.cancelledOrders, 0), color: '#B98B56' },
              { label: 'Cancelled', value: summary.cancelledOrders, color: '#7A1F2B' },
            ]}
          />
        </div>
        <div className="admin-panel-card table-card">
          <div className="panel-heading"><div><span>LAST 6 MONTHS</span><h2>Monthly revenue</h2></div></div>
          <div className="expandable-chart" role="button" tabIndex={0} onClick={() => openChart('monthly')} onKeyDown={(e) => e.key === 'Enter' && openChart('monthly')}>
            <StockTrendChart data={monthlyStats} />
          </div>
        </div>
      </div>

      {expandedChart && (
        <div className="chart-fullscreen-backdrop" role="dialog" aria-modal="true" aria-label="Expanded analytics chart" onClick={() => setExpandedChart(null)}>
          <div className="chart-fullscreen" onClick={(e) => e.stopPropagation()}>
            <div className="chart-fullscreen-heading">
              <div>
                <span>ANALYTICS</span>
                <h2>{expandedChart === 'category' ? 'Sales by category' : expandedChart === 'statistic' ? 'Revenue and orders' : expandedChart === 'monthly' ? 'Revenue trend' : 'Revenue by day'}</h2>
              </div>
              <button type="button" className="chart-close" onClick={() => setExpandedChart(null)} aria-label="Close chart">×</button>
            </div>
            <div className="chart-range-picker">
              {RANGES.map((d) => (
                <button type="button" key={d} className={`admin-btn small ${expandedDays === d ? 'primary' : ''}`} onClick={() => setExpandedDays(d)}>Last {d} days</button>
              ))}
            </div>
            {expandedLoading || !expandedReport ? <div className="admin-loading">Loading chart...</div> : (
              <div className="chart-fullscreen-body">
                {expandedChart === 'category'
                  ? <DonutChart data={expandedCategoryData} size={330} thickness={42} />
                  : expandedChart === 'statistic'
                    ? <MultiLineChart data={expandedData} large />
                    : <DailyRevenueChart data={expandedData} large />}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default Analytics;
