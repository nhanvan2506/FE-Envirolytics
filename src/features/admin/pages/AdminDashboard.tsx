import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  FiUsers,
  FiTrendingUp,
  FiAlertCircle,
  FiClock,
  FiArrowUpRight,
  FiArrowDownRight,
} from 'react-icons/fi';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; name?: string }>;
}
import styles from './AdminDashboard.module.css';

// Mock Data
const statsData = [
  {
    id: 1,
    title: 'Total Users',
    value: '2,543',
    change: '+12.5%',
    isPositive: true,
    icon: FiUsers,
    color: '#1b7b4f',
  },
  {
    id: 2,
    title: 'Active Campaigns',
    value: '48',
    change: '+8.2%',
    isPositive: true,
    icon: FiTrendingUp,
    color: '#3b82f6',
  },
  {
    id: 3,
    title: 'Pending Approvals',
    value: '23',
    change: '-3.1%',
    isPositive: false,
    icon: FiClock,
    color: '#f59e0b',
  },
  {
    id: 4,
    title: 'System Alerts',
    value: '5',
    change: '+2.0%',
    isPositive: false,
    icon: FiAlertCircle,
    color: '#ef4444',
  },
];

const userGrowthData = [
  { month: 'Jan', users: 340 },
  { month: 'Feb', users: 420 },
  { month: 'Mar', users: 580 },
  { month: 'Apr', users: 720 },
  { month: 'May', users: 890 },
  { month: 'Jun', users: 1120 },
];

const roleStatisticsData = [
  { name: 'Local Government', value: 45, color: '#00724c' },
  { name: 'Citizen', value: 35, color: '#8cd895' },
  { name: 'IT/Admin', value: 20, color: '#bdfbc6' },
];

const recentAlerts = [
  {
    id: 1,
    type: 'Database',
    description: 'Database backup completed successfully',
    time: '2 hours ago',
    status: 'resolved',
  },
  {
    id: 2,
    type: 'Server',
    description: 'High CPU usage detected on Server 2',
    time: '4 hours ago',
    status: 'critical',
  },
  {
    id: 3,
    type: 'API',
    description: 'API response time exceeds threshold',
    time: '6 hours ago',
    status: 'warning',
  },
  {
    id: 4,
    type: 'Security',
    description: 'Failed login attempts detected',
    time: '8 hours ago',
    status: 'critical',
  },
];

const pendingFeedbacks = [
  {
    id: 1,
    user: 'Nguyen Van A',
    topic: 'Water Quality Issue in District 1',
    date: '2026-03-21',
  },
  {
    id: 2,
    user: 'Tran Thi B',
    topic: 'Air Pollution Reporting',
    date: '2026-03-20',
  },
  {
    id: 3,
    user: 'Le Hoang C',
    topic: 'Waste Management Feedback',
    date: '2026-03-19',
  },
];

// Stat Card Component
const StatCard: React.FC<{
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  icon: React.ComponentType;
  color: string;
}> = ({ title, value, change, isPositive, icon: Icon, color }) => (
  <div className={styles.statCard}>
    <div className={styles.statHeader}>
      <h3 className={styles.statTitle}>{title}</h3>
      <div className={styles.statIcon} style={{ color }}>
        <Icon />
      </div>
    </div>
    <div className={styles.statValue}>{value}</div>
    <div className={styles.statFooter}>
      <span className={`${styles.statChange} ${isPositive ? styles.positive : styles.negative}`}>
        {isPositive ? <FiArrowUpRight /> : <FiArrowDownRight />}
        {change}
      </span>
      <span className={styles.statChangeText}>vs last month</span>
    </div>
  </div>
);

// Chart Tooltip
const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          backgroundColor: '#37375C',
          border: 'none',
          borderRadius: '6px',
          padding: '8px 12px',
          color: '#ffffff',
        }}
      >
        <p style={{ margin: 0, color: '#ffffff', fontSize: '12px', fontWeight: '600' }}>
          {payload[0].value}
        </p>
      </div>
    );
  }
  return null;
};

const AdminDashboard: React.FC = () => {
  const [approvalAction, setApprovalAction] = useState<{
    id: number;
    action: string;
  } | null>(null);
  const [userTrendPeriod, setUserTrendPeriod] = useState('6 Months');

  const formatLastUpdated = (date: Date): string => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    return `${hours}:${minutes}, ${day}/${month}/${year}`;
  };

  const [lastUpdated, setLastUpdated] = useState<string>(() => formatLastUpdated(new Date()));

  useEffect(() => {
    // Update every minute
    const interval = setInterval(() => {
      setLastUpdated(formatLastUpdated(new Date()));
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const handleApprove = (id: number) => {
    setApprovalAction({ id, action: 'approved' });
    setTimeout(() => setApprovalAction(null), 2000);
  };

  const handleReject = (id: number) => {
    setApprovalAction({ id, action: 'rejected' });
    setTimeout(() => setApprovalAction(null), 2000);
  };

  return (
    <div className={styles.adminDashboard}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>IT/Admin Dashboard</h1>
        <p className={styles.lastUpdated}>Last updated: {lastUpdated}</p>
      </div>

      {/* Stats Grid */}
      <div className={styles.statsGrid}>
        {statsData.map((stat) => (
          <StatCard
            key={stat.id}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            isPositive={stat.isPositive}
            icon={stat.icon}
            color={stat.color}
          />
        ))}
      </div>

      {/* Charts Grid */}
      <div className={styles.chartsGrid}>
        {/* User Registration Trend */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Online User Trend</h2>
            <select
              value={userTrendPeriod}
              onChange={(e) => setUserTrendPeriod(e.target.value)}
              className={styles.periodSelect}
            >
              <option>3 Months</option>
              <option>6 Months</option>
              <option>1 Year</option>
            </select>
          </div>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={userGrowthData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8e8e8" />
                <XAxis dataKey="month" stroke="#718096" />
                <YAxis stroke="#718096" />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="users"
                  stroke="#1b7b4f"
                  strokeWidth={3}
                  dot={{ fill: '#1b7b4f', r: 5 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Role Statistics */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Role Statistics</h2>
          </div>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={roleStatisticsData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={0}
                  dataKey="value"
                >
                  {roleStatisticsData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => `${value}%`}
                  contentStyle={{
                    backgroundColor: '#37375C',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#123456',
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Database Storage */}
        <div className={`${styles.card} ${styles.storageCard}`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Database Storage</h2>
          </div>
          <div className={styles.storageContent}>
            <div style={{ width: '100%', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#1a202c' }}>Total Capacity</span>
                <span style={{ fontSize: '13px', color: '#718096' }}>320GB / 500GB (64%)</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  height: '12px',
                  backgroundColor: '#e8e8e8',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
                }}
              >
                <div
                  style={{
                    width: '64%',
                    backgroundColor: '#1b7b4f',
                    transition: 'all 0.3s ease',
                  }}
                />
                <div
                  style={{
                    width: '36%',
                    backgroundColor: '#e8e8e8',
                  }}
                />
              </div>
            </div>

            <div className={styles.storageStats}>
              <div className={styles.storageStat}>
                <div className={styles.storageIndicator} style={{ backgroundColor: '#1b7b4f' }} />
                <span>Used: 320GB</span>
              </div>
              <div className={styles.storageStat}>
                <div className={styles.storageIndicator} style={{ backgroundColor: '#e8e8e8' }} />
                <span>Free: 180GB</span>
              </div>
            </div>

            {/* Warning */}
            <div className={styles.storageWarning}>
              <FiAlertCircle />
              <span>Storage usage is at 64%. Consider archiving old data when it exceeds 80%.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tables Grid */}
      <div className={styles.tablesGrid}>
        {/* Recent System Alerts */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Recent System Alerts</h2>
          </div>
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentAlerts.map((alert) => (
                  <tr key={alert.id}>
                    <td className={styles.typeBadge}>{alert.type}</td>
                    <td>{alert.description}</td>
                    <td className={styles.timeText}>{alert.time}</td>
                    <td>
                      <span
                        className={`${styles.badge} ${styles[`badge-${alert.status}`]}`}
                      >
                        {alert.status.charAt(0).toUpperCase() + alert.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Feedback Approvals */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Pending Feedback Approvals</h2>
          </div>
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Topic</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingFeedbacks.map((feedback) => (
                  <tr key={feedback.id}>
                    <td className={styles.userName}>{feedback.user}</td>
                    <td>{feedback.topic}</td>
                    <td className={styles.dateText}>{feedback.date}</td>
                    <td>
                      <div className={styles.actionButtons}>
                        <button
                          className={`${styles.actionBtn} ${styles.approveBtn}`}
                          onClick={() => handleApprove(feedback.id)}
                          disabled={approvalAction?.id === feedback.id}
                        >
                          {approvalAction?.id === feedback.id && approvalAction?.action === 'approved'
                            ? '✓ Approved'
                            : 'Approve'}
                        </button>
                        <button
                          className={`${styles.actionBtn} ${styles.rejectBtn}`}
                          onClick={() => handleReject(feedback.id)}
                          disabled={approvalAction?.id === feedback.id}
                        >
                          {approvalAction?.id === feedback.id && approvalAction?.action === 'rejected'
                            ? '✗ Rejected'
                            : 'Reject'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
