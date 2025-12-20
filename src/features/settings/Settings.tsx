// import { Bell, Pencil, CalendarCheck, Eye, MessageSquare } from "lucide-react";
// import Bell from "lucide-react/dist/esm/icons/bell";
import Pencil from "lucide-react/dist/esm/icons/pencil";
import CalendarCheck from "lucide-react/dist/esm/icons/calendar-check";
import Eye from "lucide-react/dist/esm/icons/eye";
import MessageSquare from "lucide-react/dist/esm/icons/message-square";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import "./Settings.css";

const chartData = [
  { day: "MON", value: 8 },
  { day: "TUE", value: 6 },
  { day: "WED", value: 9 },
  { day: "THU", value: 17 },
  { day: "FRI", value: 7 },
  { day: "SAT", value: 5 },
  { day: "SUN", value: 4 },
];

const Index = () => {
  const maxValue = Math.max(...chartData.map((d) => d.value));

  return (
    <div className="page">
      <main className="main-content">
        {/* Account Settings Section */}
        <section className="section">
          <h1 className="section-title">Account Settings</h1>

          <div className="profile-section">
            {/* Profile Avatar */}
            <div className="profile-avatar-wrapper">
              <div className="profile-avatar">
                <svg viewBox="0 0 200 200">
                  <circle cx="100" cy="100" r="95" fill="#c8e6c9" />
                  <ellipse cx="100" cy="145" rx="50" ry="40" fill="#4caf50" />
                  <circle cx="100" cy="90" r="45" fill="#4caf50" />
                  <path d="M70 55 L75 70 L65 68 Z" fill="#4caf50" />
                  <path d="M90 45 L95 60 L85 58 Z" fill="#4caf50" />
                  <path d="M110 45 L115 60 L105 58 Z" fill="#4caf50" />
                  <path d="M130 55 L135 70 L125 68 Z" fill="#4caf50" />
                  <ellipse cx="80" cy="85" rx="12" ry="10" fill="white" />
                  <ellipse cx="120" cy="85" rx="12" ry="10" fill="white" />
                  <path
                    d="M68 75 L92 80"
                    stroke="#2e7d32"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M132 75 L108 80"
                    stroke="#2e7d32"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <circle cx="82" cy="88" r="5" fill="#1b5e20" />
                  <circle cx="118" cy="88" r="5" fill="#1b5e20" />
                  <path
                    d="M85 115 Q100 105 115 115"
                    stroke="#2e7d32"
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="65"
                    cy="100"
                    rx="8"
                    ry="5"
                    fill="#f48fb1"
                    opacity="0.5"
                  />
                  <ellipse
                    cx="135"
                    cy="100"
                    rx="8"
                    ry="5"
                    fill="#f48fb1"
                    opacity="0.5"
                  />
                  <ellipse cx="100" cy="155" rx="25" ry="20" fill="#66bb6a" />
                </svg>
              </div>
              <div className="verified-badge">
                <svg viewBox="0 0 24 24" fill="#4caf50">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
              </div>
            </div>

            {/* Form Section */}
            <div className="form-section">
              <div className="form-header">
                <div className="form-title-row">
                  <h2 className="form-title">Personal Information</h2>
                  <button className="edit-btn">
                    <Pencil size={12} />
                    Edit
                  </button>
                </div>
                <button className="change-password-btn">Change Password</button>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label>Name</label>
                  <input type="text" value="Le Nhan Van" readOnly />
                </div>
                <div className="form-field">
                  <label>Email</label>
                  <input type="text" value="Le Nhan Van" readOnly />
                </div>
                <div className="form-field">
                  <label>Birth Place</label>
                  <input type="text" value="TP.HCM" readOnly />
                </div>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label>Age</label>
                  <input type="text" value="Le Nhan Van" readOnly />
                </div>
                <div className="form-field">
                  <label>Role</label>
                  <input type="text" value="Local Government" readOnly />
                </div>
                <div className="form-field">
                  <label>Phone number</label>
                  <input type="text" value="Le Nhan Van" readOnly />
                </div>
              </div>

              <h3 className="location-title">Location</h3>
              <div className="form-grid-2">
                <div className="form-field">
                  <label>City</label>
                  <input type="text" value="TP.HCM" readOnly />
                </div>
                <div className="form-field">
                  <label>Address</label>
                  <input type="text" value="TP.HCM" readOnly />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Activity Section */}
        <section className="section activity-section">
          <h2 className="section-title">Activity</h2>

          <div className="activity-content">
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={chartData}
                  margin={{ top: 20, right: 10, left: -20, bottom: 0 }}
                >
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#888" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#888" }}
                    domain={[0, 20]}
                    ticks={[0, 5, 10, 15, 20]}
                  />
                  <Tooltip
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <div className="chart-tooltip">{payload[0].value}</div>
                      ) : null
                    }
                    cursor={false}
                  />
                  <Bar dataKey="value" radius={[6, 6, 6, 6]} maxBarSize={24}>
                    {chartData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={entry.value === maxValue ? "#4caf50" : "#c8e6c9"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">
                  <CalendarCheck size={16} />
                  <span>Participated in</span>
                </div>
                <span className="stat-value">12</span>
                <span className="stat-sublabel">Activities</span>
              </div>
              <div className="stat-card">
                <div className="stat-label">
                  <Eye size={16} />
                  <span>Viewed</span>
                </div>
                <span className="stat-value">22</span>
                <span className="stat-sublabel">Forecasts</span>
              </div>
              <div className="stat-card">
                <div className="stat-label">
                  <MessageSquare size={16} />
                  <span>Send</span>
                </div>
                <span className="stat-value">16</span>
                <span className="stat-sublabel">Feedback</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Index;
