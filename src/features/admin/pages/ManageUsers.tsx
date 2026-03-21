import React, { useState } from 'react';
import {
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiCircle,
  FiChevronLeft,
  FiChevronRight,
} from 'react-icons/fi';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import styles from './ManageUsers.module.css';

interface User {
  id: number;
  name: string;
  email: string;
  avatar: string;
  role: 'Local Gov' | 'IT Admin';
  status: 'Active' | 'Inactive';
  joinedDate: string;
}

// Mock Data
const usersData: User[] = [
  {
    id: 1,
    name: 'Nguyen Van A',
    email: 'nguyen.a@envirolytics.vn',
    avatar: 'NA',
    role: 'Local Gov',
    status: 'Active',
    joinedDate: '2025-12-15',
  },
  {
    id: 2,
    name: 'Tran Thi B',
    email: 'tran.b@envirolytics.vn',
    avatar: 'TB',
    role: 'IT Admin',
    status: 'Active',
    joinedDate: '2025-11-20',
  },
  {
    id: 3,
    name: 'Le Van C',
    email: 'le.c@envirolytics.vn',
    avatar: 'LC',
    role: 'Local Gov',
    status: 'Active',
    joinedDate: '2025-10-05',
  },
  {
    id: 4,
    name: 'Hoang Thi D',
    email: 'hoang.d@envirolytics.vn',
    avatar: 'HD',
    role: 'IT Admin',
    status: 'Inactive',
    joinedDate: '2025-09-12',
  },
  {
    id: 5,
    name: 'Pham Van E',
    email: 'pham.e@envirolytics.vn',
    avatar: 'PE',
    role: 'Local Gov',
    status: 'Active',
    joinedDate: '2025-08-30',
  },
  {
    id: 6,
    name: 'Dang Thi F',
    email: 'dang.f@envirolytics.vn',
    avatar: 'DF',
    role: 'Local Gov',
    status: 'Inactive',
    joinedDate: '2025-07-18',
  },
  {
    id: 7,
    name: 'Vu Van G',
    email: 'vu.g@envirolytics.vn',
    avatar: 'VG',
    role: 'IT Admin',
    status: 'Active',
    joinedDate: '2025-06-25',
  },
];

// Mock data for New Users chart - Daily view
const newUsersDailyData = [
  { period: 'Mon', users: 12 },
  { period: 'Tue', users: 19 },
  { period: 'Wed', users: 15 },
  { period: 'Thu', users: 25 },
  { period: 'Fri', users: 22 },
  { period: 'Sat', users: 18 },
  { period: 'Sun', users: 14 },
];

// Mock data for New Users chart - Weekly view
const newUsersWeeklyData = [
  { period: 'Week 1', users: 85 },
  { period: 'Week 2', users: 112 },
  { period: 'Week 3', users: 95 },
  { period: 'Week 4', users: 138 },
];

// Mock data for New Users chart - Monthly view
const newUsersMonthlyData = [
  { period: 'Jan', users: 320 },
  { period: 'Feb', users: 280 },
  { period: 'Mar', users: 450 },
  { period: 'Apr', users: 380 },
  { period: 'May', users: 520 },
  { period: 'Jun', users: 610 },
];

const ManageUsers: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [newUsersPeriod, setNewUsersPeriod] = useState('Daily');

  // Filter users based on search
  const filteredUsers = usersData.filter((user) =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, startIndex + itemsPerPage);

  const handleSelectUser = (userId: number) => {
    setSelectedUsers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === paginatedUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(paginatedUsers.map((user) => user.id));
    }
  };

  const handleAddUser = () => {
    // TODO: Open modal or redirect to add user page
    console.log('Add user clicked');
  };

  const handleEditUser = (userId: number) => {
    console.log('Edit user:', userId);
  };

  const handleDeleteUser = (userId: number) => {
    console.log('Delete user:', userId);
  };

  const handleViewUser = (userId: number) => {
    console.log('View user:', userId);
  };

  return (
    <div className={styles.manageUsers}>
      {/* Header */}
      <div className={styles.header}>
        <h2 className={styles.title}>Manage Users</h2>
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.searchContainer}>
          <FiSearch className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by name, email, or role..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <button className={styles.addButton} onClick={handleAddUser}>
          + Add User
        </button>
      </div>

      {/* User Table Card */}
      <div className={styles.card}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.checkboxTh}>
                  <input
                    type="checkbox"
                    checked={selectedUsers.length === paginatedUsers.length && paginatedUsers.length > 0}
                    onChange={handleSelectAll}
                    className={styles.checkbox}
                  />
                </th>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.map((user) => (
                <tr key={user.id}>
                  <td className={styles.checkboxTd}>
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user.id)}
                      onChange={() => handleSelectUser(user.id)}
                      className={styles.checkbox}
                    />
                  </td>
                  <td>
                    <div className={styles.userCell}>
                      <div className={styles.avatar}>{user.avatar}</div>
                      <div className={styles.userInfo}>
                        <div className={styles.userName}>{user.name}</div>
                        <div className={styles.userEmail}>{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`${styles.roleBadge} ${
                        user.role === 'Local Gov' ? styles.badgeLocalGov : styles.badgeAdmin
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td>
                    <div
                      className={styles.statusCell}
                    >
                      <FiCircle
                        className={styles.statusDot}
                        style={{
                          color: user.status === 'Active' ? '#10b981' : '#a0aec0',
                          fill: user.status === 'Active' ? '#10b981' : '#a0aec0',
                        }}
                      />
                      <span
                        style={{
                          color: user.status === 'Active' ? '#10b981' : '#a0aec0',
                          fontWeight: '500',
                        }}
                      >
                        {user.status}
                      </span>
                    </div>
                  </td>
                  <td className={styles.dateCell}>{user.joinedDate}</td>
                  <td>
                    <div className={styles.actionsContainer}>
                      <button
                        className={`${styles.iconButton} ${styles.editButton}`}
                        onClick={() => handleEditUser(user.id)}
                        title="Edit user"
                      >
                        <FiEdit2 />
                      </button>
                      <button
                        className={`${styles.iconButton} ${styles.viewButton}`}
                        onClick={() => handleViewUser(user.id)}
                        title="View user"
                      >
                        <FiEye />
                      </button>
                      <button
                        className={`${styles.iconButton} ${styles.deleteButton}`}
                        onClick={() => handleDeleteUser(user.id)}
                        title="Delete user"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className={styles.paginationFooter}>
          <span className={styles.paginationText}>
            Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredUsers.length)} of {filteredUsers.length} users
          </span>
          <div className={styles.paginationButtons}>
            <button
              className={styles.paginationBtn}
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              <FiChevronLeft />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                className={`${styles.paginationBtn} ${currentPage === page ? styles.active : ''}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}
            <button
              className={styles.paginationBtn}
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              <FiChevronRight />
            </button>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className={styles.chartsGrid}>
        {/* New Users Chart */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>New Users</h2>
            <select
              value={newUsersPeriod}
              onChange={(e) => setNewUsersPeriod(e.target.value)}
              className={styles.periodSelect}
            >
              <option>Daily</option>
              <option>Weekly</option>
              <option>Monthly</option>
            </select>
          </div>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={
                  newUsersPeriod === 'Daily'
                    ? newUsersDailyData
                    : newUsersPeriod === 'Weekly'
                      ? newUsersWeeklyData
                      : newUsersMonthlyData
                }
                margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e8e8e8" />
                <XAxis dataKey="period" stroke="#718096" />
                <YAxis stroke="#718096" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#37375C',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
                <Bar dataKey="users" fill="#1b7b4f" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Placeholder Chart */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Placeholder Chart</h2>
          </div>
          <div className={styles.placeholderChart}>
            <div className={styles.placeholderContent}>
              <p>Chart placeholder - Coming soon</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManageUsers;
