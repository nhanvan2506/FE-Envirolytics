# Sidebar Hide/Show - Visual & Code Reference

## 🎨 Visual States

### State 1: Sidebar Visible (Default)

```
┌─────────────────────────────────────────────────────────────┐
│  [☰] [Search.........................] 🌙 👤 Notifications │ ← Header (z: 100)
├──────────┬────────────────────────────────────────────────┤
│          │                                                │
│  SIDEBAR │          MAIN CONTENT AREA                    │
│  (Fixed) │                                                │
│ 250px    │  Full Dashboard / Report / Table               │
│  left    │                                                │
│          │  Responsive to sidebar presence                │
│          │  Width: calc(100% - 250px)                     │
│          │                                                │
│          │                                                │
│          │                                                │
│          │                                                │
└──────────┴────────────────────────────────────────────────┘
```

**Measurements:**
- Sidebar: 250px width
- Main Content: calc(100% - 250px) width
- Margin-left: 250px
- Animation: Not active (visible already)

---

### State 2: Sidebar Hidden

```
┌────────────────────────────────────────────────────────────┐
│ [☰] [Search.........................] 🌙 👤 Notifications │ ← Header
├────────────────────────────────────────────────────────────┤
│                                                            │
│                  MAIN CONTENT (FULL WIDTH!)               │
│                                                            │
│  +170px More Horizontal Space Available                    │
│                                                            │
│  Perfect for:                                              │
│  • Wide Data Tables                                        │
│  • Dashboard Visualizations                                │
│  • Full-width Reports                                      │
│  • Maximized Working Area                                  │
│                                                            │
│                                                            │
└────────────────────────────────────────────────────────────┘

[Sidebar is at: margin-left: -250px (hidden off-screen)]
```

**Measurements:**
- Sidebar: margin-left: -250px (off-screen)
- Main Content: 100% width
- Margin-left: 0
- Animation: Active (0-300ms)

---

## 🔄 Animation Sequence

### Frame 0ms (Initial - Visible State)

```
┌──────────────┬─────────────────┐
│ Sidebar      │ Main Content    │
│ ml: 0        │ ml: 250px       │
│ 250px        │ 100% - 250px    │
└──────────────┴─────────────────┘
```

### Frame 75ms (Halfway Through Animation)

```
┌──────────────┬─────────────────────────┐
│ Sidebar      │ Main Content            │
│ ml: -125px   │ ml: 125px               │
│ Sliding...   │ Expanding...            │
└──────────────┴─────────────────────────┘
```

### Frame 150ms (3/4 Through)

```
┌──────────┬──────────────────────────────┐
│ Sidebar  │ Main Content                 │
│ ml: -187 │ ml: 63px                     │
│ Almost.. │ Almost full width            │
└──────────┴──────────────────────────────┘
```

### Frame 300ms (Final - Hidden State)

```
┌──────────────────────────────────────┐
│ Main Content (Full Width!)           │
│ ml: 0                                │
│ 100% width                           │
│ Sidebar at ml: -250px (off-screen)   │
└──────────────────────────────────────┘
```

---

## 📐 Dimension Reference

### Sidebar Dimensions

| Property | Value | Purpose |
|----------|-------|---------|
| width | 250px | Fixed width when visible |
| height | 100vh | Full viewport height |
| position | fixed | Stays in place when scrolling |
| left | 0 | Aligned to left edge |
| margin-left (visible) | 0 | Normal position |
| margin-left (hidden) | -250px | Slide left to hide |
| z-index | 102 | Above main content |
| transition | 0.3s ease | Smooth animation |

### Main Content Dimensions

| Property | Value (Visible) | Value (Hidden) |
|----------|---|---|
| margin-left | 250px | 0 |
| width | calc(100% - 250px) | 100% |
| transition | 0.3s ease | 0.3s ease |
| Effective Width | ~750px (on 1000px screen) | ~1000px (full width) |

---

## 🔌 Code Implementation Reference

### 1. MainLayout.tsx (State Management)

```tsx
import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import "./layout.css";

const MainLayout: React.FC = () => {
  // State: isSidebarVisible
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);

  // Toggle function
  const toggleSidebar = () => {
    setIsSidebarVisible(!isSidebarVisible);
  };

  return (
    <div className="layout">
      {/* Pass state to Sidebar */}
      <Sidebar isSidebarVisible={isSidebarVisible} />

      <div className="main-column">
        {/* Pass state and toggle to Header */}
        <Header 
          onToggleSidebar={toggleSidebar} 
          isSidebarVisible={isSidebarVisible} 
        />

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
```

**Key Points:**
- State at parent level
- Pass to both children
- Toggle function defined here
- Single source of truth

---

### 2. Sidebar.tsx (Display Component)

```tsx
import React from "react";
import { NavLink } from "react-router-dom";
import "./layout.css";
import logo from "../../assets/full_logo-optimized.png";
import type { UserRole } from "./SidebarConfig";
import { SIDEBAR_ITEMS } from "./SidebarConfig";
import LogOut from "lucide-react/dist/esm/icons/log-out";

interface SidebarProps {
  isSidebarVisible: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ isSidebarVisible }) => {
  const userRole: UserRole = "local_government";
  const navSections = SIDEBAR_ITEMS[userRole];

  const handleLogout = () => {
    console.log("Logout clicked");
  };

  return (
    // Dynamic className based on visibility
    <aside className={`sidebar ${isSidebarVisible ? "" : "hidden"}`}>
      <div className="sidebar__brand">
        <img 
          src={logo} 
          alt="Envirolytic" 
          width="180" 
          height="61"
        />
      </div>

      <nav className="sidebar__nav">
        {/* Navigation items */}
      </nav>

      <button className="sidebar__logout" onClick={handleLogout}>
        <LogOut size={18} />
        <span>Log Out</span>
      </button>
    </aside>
  );
};

export default Sidebar;
```

**Key Points:**
- Props interface for TypeScript
- Conditional className logic
- "" when visible, "hidden" when not
- Rest of component unchanged

---

### 3. Header.tsx (Control Component)

```tsx
import React from "react";
import "./layout.css";
import ThemeToggle from "../../components/ThemeToggle";
import avatarImg from "../../assets/avatar/cow-optimized.jpg";
import notificationIcon from "../../assets/notificationn.svg";
import { FiMenu } from "react-icons/fi";

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarVisible: boolean;
}

const Header: React.FC<HeaderProps> = ({ onToggleSidebar, isSidebarVisible }) => {
  return (
    <header className="header">
      {/* Menu Toggle Button */}
      <button
        className="header__menu-toggle"
        onClick={onToggleSidebar}
        title={isSidebarVisible ? "Hide sidebar" : "Show sidebar"}
        aria-label={isSidebarVisible ? "Hide sidebar" : "Show sidebar"}
      >
        <FiMenu size={24} />
      </button>

      {/* Search Bar */}
      <div className="header__search">
        <input type="search" placeholder="Search..." />
      </div>

      {/* User Section */}
      <div className="header__user">
        <ThemeToggle />
        <img src={avatarImg} alt="User Avatar" className="avatar" />
        <div>
          <div>uyhunghang</div>
        </div>
        <button className="header__notification-btn">
          <img src={notificationIcon} alt="Notifications" />
        </button>
      </div>
    </header>
  );
};

export default Header;
```

**Key Points:**
- FiMenu icon from react-icons/fi
- onClick calls onToggleSidebar function
- Title/aria-label change based on state
- Button has styling for hover/active states

---

### 4. layout.css (Styling)

#### Sidebar Base Styles

```css
.sidebar {
  width: 250px;
  background: var(--sidebar-bg);
  color: var(--sidebar-fg);
  height: 100vh;
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(0,0,0,0.05);
  
  /* KEY: Smooth animation */
  transition: margin-left 0.3s ease, width 0.3s ease;
  
  overflow: hidden;
  flex-shrink: 0;
  z-index: 102;
}

/* KEY: Hidden State */
.sidebar.hidden {
  margin-left: -250px;
}
```

#### Main Column Adjustment

```css
.main-column {
  margin-left: 250px;
  flex: 1;
  display: flex;
  flex-direction: column;
  width: calc(100% - 250px);
  
  /* KEY: Smooth animation */
  transition: margin-left 0.3s ease, width 0.3s ease;
}

/* KEY: When sidebar is hidden */
.sidebar.hidden ~ .main-column {
  margin-left: 0;
  width: 100%;
}
```

#### Menu Toggle Button

```css
.header__menu-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: none;
  background: transparent;
  color: var(--sidebar-fg);
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s ease;
  padding: 0;
  margin-right: 1rem;
  flex-shrink: 0;
}

.header__menu-toggle:hover {
  background-color: rgba(16, 185, 129, 0.1);
  color: var(--accent);
}

.header__menu-toggle:active {
  transform: scale(0.95);
}

/* Dark Mode */
html[data-theme="dark"] .header__menu-toggle {
  color: var(--sidebar-fg);
}

html[data-theme="dark"] .header__menu-toggle:hover {
  background-color: rgba(16, 185, 129, 0.2);
}
```

---

## 🔄 State Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    User Action                              │
│                  (Click Menu Icon)                          │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              onClick Handler Triggered                       │
│              onToggleSidebar() called                        │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│           State Update in MainLayout                         │
│   setIsSidebarVisible(!isSidebarVisible)                    │
│                                                              │
│   true  → false  (Hide)                                     │
│   false → true   (Show)                                     │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              Components Re-render                            │
│                                                              │
│  Sidebar:      isSidebarVisible prop updates                │
│  Header:       isSidebarVisible prop updates                │
│  Main-column:  Responds via CSS sibling combinator          │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│          CSS Classes Updated                                │
│                                                              │
│  Sidebar:  className="sidebar" or "sidebar hidden"          │
│  Main:     CSS sibling selector applies new styles          │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│         CSS Animation Triggered (0.3s)                       │
│                                                              │
│  Sidebar margin-left:  0 → -250px (or reverse)             │
│  Main-column ml + w:   Updates to fill space                │
│                                                              │
│  GPU-accelerated animation: 60fps smooth motion             │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│            Visual Result Presented                           │
│                                                              │
│  • Sidebar slides out or in (0.3s)                          │
│  • Content expands or contracts smoothly                    │
│  • User sees responsive layout change                       │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎯 CSS Selector Specificity

| Selector | Specificity | Wins Over |
|----------|-------------|-----------|
| `.sidebar` | (0,1,0) | Element selectors |
| `.sidebar.hidden` | (0,2,0) | `.sidebar` alone |
| `.sidebar.hidden ~ .main-column` | (0,2,1) | General element rules |
| `#layout .sidebar` | (1,1,0) | Classes only |

**Winner:** More specific selector always wins

---

## 🧮 Layout Math

### Visible State (Default)

```
Total Width = 100vw (viewport)

Sidebar Width = 250px
Main Content Width = 100vw - 250px
Main Content Margin-Left = 250px

Example (1000px viewport):
  Sidebar: 250px
  Main: 750px
```

### Hidden State

```
Total Width = 100vw (viewport)

Sidebar Width = 250px (still in DOM, but off-screen)
Sidebar Margin-Left = -250px (hidden)
Main Content Width = 100vw (full)
Main Content Margin-Left = 0

Example (1000px viewport):
  Sidebar: Hidden (-250px position)
  Main: 1000px (full width!)
  
Bonus Space: +250px for main content
```

---

## ⏱️ Animation Timeline

```
Time (ms)  Progress  Sidebar ML  Main CM  Main W
0          0%        0           250px    750px
75         25%       -62.5px     187px    812px
150        50%       -125px      125px    875px
225        75%       -187px      62px     937px
300        100%      -250px      0        1000px

↓ Reverse animation when toggling back ↓
```

---

## 🎯 Summary

**State Management:** boolean flag in parent
**Animation:** CSS transitions (300ms ease)
**Triggers:** Button click in header
**Result:** Sidebar slides off-screen, content expands

---

**Visual Reference Created:** March 7, 2026
**Status:** ✅ Complete with all diagrams and code samples
