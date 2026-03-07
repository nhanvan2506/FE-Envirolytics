# Dark Mode - Quick Start Snippets

## Files Already Updated ✅

All integration is complete. The following have been done:

### ✅ App.tsx
```tsx
import { ThemeProvider } from "../context/ThemeContext";

function App() {
  return (
    <ThemeProvider>
      <Router>
        {/* Your routes */}
      </Router>
    </ThemeProvider>
  );
}
```

### ✅ Header.tsx
```tsx
import ThemeToggle from "../../components/ThemeToggle";

const Header: React.FC = () => {
  return (
    <header className="header">
      {/* ... other content ... */}
      <div className="header__user">
        <ThemeToggle /> {/* Added */}
        <img src={avatarImg} alt="User Avatar" className="avatar" />
        {/* ... rest of header ... */}
      </div>
    </header>
  );
};
```

## How to Use in Your Component Files

### Option 1: Using the Hook

```tsx
import { useTheme } from "../context/ThemeContext";

export const MyComponent = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div>
      <p>Current theme: {theme}</p>
      <button onClick={toggleTheme}>Toggle Theme</button>
    </div>
  );
};
```

### Option 2: Using CSS Variables

```css
/* In your CSS file */
.my-card {
  background-color: var(--bg-card);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.my-button {
  background-color: var(--primary-color);
  color: white;
}

/* Automatically dark mode compatible! */
```

### Option 3: Conditional Styling with data-theme Attribute

```css
/* Light mode (default) */
.my-element {
  background: #ffffff;
  color: #1a202c;
}

/* Dark mode */
html[data-theme="dark"] .my-element {
  background: #1f2937;
  color: #f9fafb;
}
```

## Available CSS Variables

### Background Colors
- `--bg-primary` - Main page background
- `--bg-card` - Card/container background
- `--bg-card-hover` - Hover state background

### Text Colors
- `--text-primary` - Main text color
- `--text-secondary` - Secondary/muted text

### UI Elements
- `--border-color` - Border and divider colors
- `--primary-color` - Brand color (green in light, bright green in dark)
- `--primary-color-light` - Light variant
- `--primary-color-dark` - Dark variant

## Quick Tips

### 1. Update Existing Hardcoded Colors
**Before:**
```css
.sidebar {
  background: #EFFFEC;
  color: #064E3B;
}
```

**After:**
```css
.sidebar {
  background: var(--sidebar-bg);
  color: var(--sidebar-fg);
}
```

### 2. Check Current Theme in JS
```tsx
const isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark';
```

### 3. Add Smooth Transitions
```css
* {
  transition: background-color 0.3s ease, color 0.3s ease;
}
```

### 4. Exclude Elements from Theme
```css
.logo img {
  /* No transition for images */
  transition: none;
}
```

## Testing Dark Mode

1. **Toggle via button** - Click the sun/moon icon in the header
2. **Via Developer Tools**:
   ```javascript
   // In browser console
   localStorage.setItem('theme', 'dark');
   location.reload();
   ```

3. **Respect System Preference**:
   - Settings → Display → Dark mode (OS level)
   - App will auto-detect on first visit

## Component Styling Examples

### Card Component
```tsx
// MyCard.tsx
export const MyCard = () => (
  <div className={styles.card}> {/* card uses --bg-card */}
    <h2 className={styles.title}> {/* title uses --text-primary */}
      Card Title
    </h2>
    <p className={styles.text}> {/* text uses --text-secondary */}
      Card content here
    </p>
  </div>
);
```

```css
/* MyCard.module.css */
.card {
  background-color: var(--bg-card);
  border: 1px solid var(--border-color);
  padding: 16px;
  border-radius: 8px;
}

.title {
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.text {
  color: var(--text-secondary);
}
```

### Button Component
```tsx
// Button.tsx
export const Button = ({ children, onClick }: Props) => (
  <button className={styles.button} onClick={onClick}>
    {children}
  </button>
);
```

```css
/* Button.module.css */
.button {
  background-color: var(--primary-color);
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  transition: opacity 0.2s;
}

.button:hover {
  opacity: 0.9;
}
```

## Customizing Colors

Edit `src/app/App.css`:

```css
:root {
  /* Change light mode colors */
  --bg-primary: #f8f9fa; /* ← Modify here */
  --primary-color: #1b7b4f; /* ← Or here */
}

html[data-theme="dark"] {
  /* Change dark mode colors */
  --bg-primary: #111827; /* ← Modify here */
  --primary-color: #34d399; /* ← Or here */
}
```

## Files Reference

| File | Purpose |
|------|---------|
| `src/context/ThemeContext.tsx` | Theme state management & localStorage |
| `src/components/ThemeToggle.tsx` | Toggle button component |
| `src/components/ThemeToggle.css` | Toggle button styles |
| `src/app/App.css` | CSS Variables definitions |
| `src/app/App.tsx` | ThemeProvider wrapper |
| `src/features/layout/Header.tsx` | ThemeToggle placement |
| `src/features/layout/layout.css` | Layout dark mode styles |

## Need Help?

1. Check `DARK_MODE_GUIDE.md` for detailed documentation
2. Look for `var(--variable-name)` usage examples
3. Use browser DevTools to inspect `[data-theme]` attribute
4. Check localStorage: `console.log(localStorage.getItem('theme'))`

---

**Status:** ✅ Fully Integrated and Ready to Use
