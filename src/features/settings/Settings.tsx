import { useState } from 'react';
import Pencil from 'lucide-react/dist/esm/icons/pencil';
import CalendarCheck from 'lucide-react/dist/esm/icons/calendar-check';
import Eye from 'lucide-react/dist/esm/icons/eye';
import MessageSquare from 'lucide-react/dist/esm/icons/message-square';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import styles from './Settings.module.css';
import avatarPanda from '../../assets/avatar/panda.jpg';

const chartData = [
  { day: 'MON', value: 8 },
  { day: 'TUE', value: 6 },
  { day: 'WED', value: 9 },
  { day: 'THU', value: 17 },
  { day: 'FRI', value: 7 },
  { day: 'SAT', value: 5 },
  { day: 'SUN', value: 4 },
];

const Settings = () => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const maxValue = Math.max(...chartData.map((d) => d.value));

  return (
    <div className={styles.settingsContainer}>
      <div className={styles.settingsContent}>
        {/* Account Settings Section */}
        <section className={styles.section}>
          <h1 className={styles.sectionTitle}>Account Settings</h1>

          <div className={styles.profileSection}>
            {/* Profile Avatar */}
            <div className={styles.profileAvatarWrapper}>
              <img src={avatarPanda} alt="profile avatar" className={styles.profileAvatar} />
              <div className={styles.verifiedBadge}>
                <svg viewBox="0 0 24 24" fill="#1b7b4f">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
              </div>
            </div>

            {/* Form Section */}
            <div className={styles.formSection}>
              <div className={styles.formHeader}>
                <div className={styles.formTitleRow}>
                  <h2 className={styles.formTitle}>Personal Information</h2>
                  <button className={styles.editBtn}>
                    <Pencil size={14} />
                    <span>Edit</span>
                  </button>
                </div>
                <button className={styles.changePasswordBtn}>Change Password</button>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <label>Name</label>
                  <input type="text" value="Le Nhan Van" readOnly />
                </div>
                <div className={styles.formField}>
                  <label>Email</label>
                  <input type="text" value="lenhancvan@example.com" readOnly />
                </div>
                <div className={styles.formField}>
                  <label>Birth Place</label>
                  <input type="text" value="Ho Chi Minh City" readOnly />
                </div>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <label>Age</label>
                  <input type="text" value="28" readOnly />
                </div>
                <div className={styles.formField}>
                  <label>Role</label>
                  <input type="text" value="Local Government" readOnly />
                </div>
                <div className={styles.formField}>
                  <label>Phone number</label>
                  <input type="text" value="+84 912 345 678" readOnly />
                </div>
              </div>

              <h3 className={styles.locationTitle}>Location</h3>
              <div className={styles.formGrid2}>
                <div className={styles.formField}>
                  <label>City</label>
                  <input type="text" value="Ho Chi Minh City" readOnly />
                </div>
                <div className={styles.formField}>
                  <label>Address</label>
                  <input type="text" value="District 1, HCMC" readOnly />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Activity Section */}
        <section className={styles.activitySection}>
          <h2 className={styles.sectionTitle}>Activity</h2>

          <div className={styles.activityContent}>
            <div className={styles.chartContainer}>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={chartData}
                  margin={{ top: 20, right: 10, left: -20, bottom: 0 }}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#888' }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#888' }}
                    domain={[0, 20]}
                    ticks={[0, 5, 10, 15, 20]}
                  />
                  <Tooltip
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <div className={styles.chartTooltip}>{payload[0].value}</div>
                      ) : null
                    }
                    cursor={false}
                  />
                  <Bar 
                    dataKey="value" 
                    radius={[6, 6, 6, 6]} 
                    maxBarSize={24}
                    onMouseEnter={(_, index) => setHoveredIndex(index)}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={hoveredIndex === index ? '#1b7b4f' : (entry.value === maxValue ? '#D8FFDD' : '#D8FFDD')}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  <CalendarCheck size={16} />
                  <span>Participated in</span>
                </div>
                <div className={styles.statValue}>
                  <span style={{ fontSize: '28px', fontWeight: 700, color: '#1b7b4f' }}>12</span>
                  <span className={styles.statSublabel}>Activities</span>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  <Eye size={16} />
                  <span>Viewed</span>
                </div>
                <div className={styles.statValue}>
                  <span style={{ fontSize: '28px', fontWeight: 700, color: '#1b7b4f' }}>22</span>
                  <span className={styles.statSublabel}>Forecasts</span>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  <MessageSquare size={16} />
                  <span>Send</span>
                </div>
                <div className={styles.statValue}>
                  <span style={{ fontSize: '28px', fontWeight: 700, color: '#1b7b4f' }}>16</span>
                  <span className={styles.statSublabel}>Feedback</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Settings;
