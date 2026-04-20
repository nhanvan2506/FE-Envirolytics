import React, { useState } from 'react';
import { FiCheck, FiX, FiPaperclip } from 'react-icons/fi';
import styles from './ApproveFeedback.module.css';

interface Feedback {
  id: number;
  user: {
    name: string;
    avatar: string;
  };
  role: 'Citizen' | 'Local Gov';
  category: 'Hazard' | 'UI/System' | 'Forecast';
  title: string;
  description: string;
  date: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  attachments?: string[];
}

// Mock Data
const mockFeedbacks: Feedback[] = [
  {
    id: 1,
    user: {
      name: 'Nguyen Van A',
      avatar: 'NA',
    },
    role: 'Citizen',
    category: 'Hazard',
    title: 'Dashboard not loading on mobile',
    description:
      'When I try to access the dashboard on my mobile device, the page takes too long to load and sometimes shows a blank screen. This happens specifically when using 4G network.',
    date: '2026-03-28',
    status: 'Pending',
    attachments: ['screenshot_1.png', 'error_log.txt'],
  },
  {
    id: 2,
    user: {
      name: 'Tran Thi B',
      avatar: 'TB',
    },
    role: 'Local Gov',
    category: 'UI/System',
    title: 'Add export to Excel functionality',
    description:
      'It would be very helpful if we could export the environmental data reports to Excel format. This would make data analysis and sharing with stakeholders much easier.',
    date: '2026-03-27',
    status: 'Pending',
  },
  {
    id: 3,
    user: {
      name: 'Le Van C',
      avatar: 'LC',
    },
    role: 'Local Gov',
    category: 'Forecast',
    title: 'Missing air quality data for March 15-20',
    description:
      'The air quality monitoring data is missing for the period of March 15-20 in District 1. All other periods show data correctly, but these specific dates have no records.',
    date: '2026-03-26',
    status: 'Pending',
    attachments: ['data_report.pdf'],
  },
  {
    id: 4,
    user: {
      name: 'Hoang Thi D',
      avatar: 'HD',
    },
    role: 'Citizen',
    category: 'Hazard',
    title: 'Filter not working on Feedback page',
    description: 'The category filter on the feedback page is not responding to clicks. I tried filtering by "Hazard" but the list did not update.',
    date: '2026-03-25',
    status: 'Approved',
  },
  {
    id: 5,
    user: {
      name: 'Pham Van E',
      avatar: 'PE',
    },
    role: 'Local Gov',
    category: 'UI/System',
    title: 'Real-time notifications for alerts',
    description:
      'It would be beneficial to receive real-time notifications when environmental thresholds are exceeded or when new critical alerts are generated, rather than having to check the dashboard manually.',
    date: '2026-03-24',
    status: 'Approved',
  },
  {
    id: 6,
    user: {
      name: 'Dang Thi F',
      avatar: 'DF',
    },
    role: 'Citizen',
    category: 'Forecast',
    title: 'Temperature values seem incorrect',
    description:
      'The recorded temperature values in Ho Chi Minh City dashboard seem unusually high. It shows 65°C but the actual weather is around 28-30°C. Please verify the sensor data.',
    date: '2026-03-23',
    status: 'Rejected',
  },
];

const ApproveFeedback: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'Pending' | 'Approved' | 'Rejected'>('Pending');
  const [actionMessage, setActionMessage] = useState<{ id: number; action: string } | null>(null);

  // Filter feedbacks based on active tab
  const filteredFeedbacks = mockFeedbacks.filter((feedback) => feedback.status === activeTab);

  const handleApproveFeedback = (id: number) => {
    setActionMessage({ id, action: 'approved' });
    setTimeout(() => setActionMessage(null), 2000);
  };

  const handleRejectFeedback = (id: number) => {
    setActionMessage({ id, action: 'rejected' });
    setTimeout(() => setActionMessage(null), 2000);
  };

  return (
    <div className={styles.approveFeedback}>
      {/* Header */}
      <div className={styles.header}>
        <h2 className={styles.title}>Feedback Management</h2>
      </div>

      {/* Filter Tabs */}
      <div className={styles.tabs}>
        {(['Pending', 'Approved', 'Rejected'] as const).map((tab) => (
          <button
            key={tab}
            className={`${styles.tab} ${activeTab === tab ? styles.activeTab : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
            {activeTab === tab && <span className={styles.tabCount}>{filteredFeedbacks.length}</span>}
          </button>
        ))}
      </div>

      {/* Feedback List */}
      <div className={styles.feedbackGrid}>
        {filteredFeedbacks.length > 0 ? (
          filteredFeedbacks.map((feedback) => (
            <div key={feedback.id} className={styles.card}>
              {/* Card Header */}
              <div className={styles.cardHeader}>
                <div className={styles.userInfo}>
                  <div className={styles.avatar}>{feedback.user.avatar}</div>
                  <div className={styles.userDetails}>
                    <h4 className={styles.userName}>{feedback.user.name}</h4>
                    <div className={styles.userMeta}>
                      <span
                        className={`${styles.roleBadge} ${
                          feedback.role === 'Local Gov' ? styles.roleBadgeGov : styles.roleBadgeCitizen
                        }`}
                      >
                        {feedback.role}
                      </span>
                      <span className={styles.date}>{feedback.date}</span>
                    </div>
                  </div>
                </div>
                <span 
                  className={`${styles.categoryBadge} ${
                    feedback.category === 'Hazard' ? styles.catHazard :
                    feedback.category === 'UI/System' ? styles.catSystem :
                    feedback.category === 'Forecast' ? styles.catForecast :
                    ''
                  }`}
                >
                  {feedback.category}
                </span>
              </div>

              {/* Card Body */}
              <div className={styles.cardBody}>
                <h3 className={styles.feedbackTitle}>{feedback.title}</h3>
                <p className={styles.description}>{feedback.description}</p>

                {/* Attachments */}
                {feedback.attachments && feedback.attachments.length > 0 && (
                  <div className={styles.attachments}>
                    {feedback.attachments.map((file, index) => (
                      <div key={index} className={styles.attachmentItem}>
                        <FiPaperclip className={styles.attachmentIcon} />
                        <span>{file}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Card Footer - Only for Pending */}
              {feedback.status === 'Pending' && (
                <div className={styles.cardFooter}>
                  <button
                    className={`${styles.btn} ${styles.rejectBtn}`}
                    onClick={() => handleRejectFeedback(feedback.id)}
                  >
                    <FiX />
                    <span>Reject</span>
                  </button>
                  <button
                    className={`${styles.btn} ${styles.approveBtn}`}
                    onClick={() => handleApproveFeedback(feedback.id)}
                  >
                    <FiCheck />
                    <span>Approve</span>
                  </button>
                </div>
              )}

              {/* Status Badge for Approved/Rejected */}
              {feedback.status !== 'Pending' && (
                <div className={styles.statusBadge}>
                  <span
                    className={`${styles.status} ${
                      feedback.status === 'Approved' ? styles.statusApproved : styles.statusRejected
                    }`}
                  >
                    {feedback.status === 'Approved' ? '✓ Approved' : '✗ Rejected'}
                  </span>
                </div>
              )}

              {/* Action Message */}
              {actionMessage && actionMessage.id === feedback.id && (
                <div className={`${styles.actionMessage} ${styles[actionMessage.action]}`}>
                  {actionMessage.action === 'approved' ? 'Feedback approved ✓' : 'Feedback rejected ✗'}
                </div>
              )}
            </div>
          ))
        ) : (
          <div className={styles.emptyState}>
            <p>No {activeTab.toLowerCase()} feedback at the moment</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApproveFeedback;
