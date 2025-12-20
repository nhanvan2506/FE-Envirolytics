import React from 'react';
import styles from './WindCompass.module.css';
import windspeedSvg from '../../assets/windspeed.svg';

interface WindCompassProps {
  windSpeed: number; // in km/h
  direction: number; // in degrees (0-360)  
}

const WindCompass: React.FC<WindCompassProps> = ({ windSpeed, direction }) => {
  const centerX = 65;
  const centerY = 64;
  const innerRadius = 29.85; // radius of the inner circle
  const outerRadius = 45; // radius where arrow tip reaches

  // Calculate arrow end point based on direction
  // 0° = North (top), 90° = East (right), 180° = South (bottom), 270° = West (left)
  const rad = (direction - 90) * (Math.PI / 180); // Adjust for SVG coordinate system
  const arrowTipX = centerX + outerRadius * Math.cos(rad);
  const arrowTipY = centerY + outerRadius * Math.sin(rad);

  const arrowTipX1 = centerX - outerRadius * Math.cos(rad);
  const arrowTipY1 = centerY - outerRadius * Math.sin(rad);

  // Dot position (on the inner circle edge)
  const dotX = centerX + innerRadius * Math.cos(rad);
  const dotY = centerY + innerRadius * Math.sin(rad);

  return (
    <div className={styles.windCompassContainer}>
      <div className={styles.svgWrapper}>
        <img src={windspeedSvg} alt="Wind Compass Background" className={styles.compassBg} />
        
        {/* SVG Overlay for Arrow */}
        <svg
          className={styles.arrowOverlay}
          viewBox="0 0 131 130"
          preserveAspectRatio="xMidYMid meet"
        >
        <line
            x1={arrowTipX1}
            y1={arrowTipY1}
            x2={centerX - innerRadius * Math.cos(rad)}
            y2={centerY - innerRadius * Math.sin(rad)}
            stroke="#0F6045"
            strokeWidth="1"
            strokeLinecap="round"
          />
          {/* Arrow Tail: Dot on inner circle edge */}
          <circle cx={arrowTipX1} cy={arrowTipY1} r="3" fill="#0F6045" />

          {/* Arrow Shaft: Line from dot to tip */}
          <line
            x1={dotX}
            y1={dotY}
            x2={arrowTipX}
            y2={arrowTipY}
            stroke="#0F6045"
            strokeWidth="1"
            strokeLinecap="round"
          />

          {/* Arrow Head: Triangle pointing toward tip */}
          <ArrowHead x={centerX + 47 * Math.cos(rad)} y={centerY + 47 * Math.sin(rad)} direction={direction} />
        </svg>
      </div>

      {/* Center Circle with Wind Speed */}
      <div className={styles.centerDisplay}>
        <div className={styles.windSpeedNumber}>{windSpeed}</div>
      </div>
    </div>
  );
};

/**
 * Arrow Head Triangle
 * Points toward the specified direction
 */
const ArrowHead: React.FC<{ x: number; y: number; direction: number }> = ({
  x,
  y,
  direction,
}) => {
  const arrowSize = 6;
  const rad = (direction - 90) * (Math.PI / 180);

  // Create triangle points for arrowhead
  // Point 1: Tip of arrow
  const p1x = x;
  const p1y = y;

  // Point 2 & 3: Base of triangle (perpendicular to direction)
  const angle1 = rad + (150 * Math.PI) / 180;
  const angle2 = rad - (150 * Math.PI) / 180;

  const p2x = x + arrowSize * Math.cos(angle1);
  const p2y = y + arrowSize * Math.sin(angle1);

  const p3x = x + arrowSize * Math.cos(angle2);
  const p3y = y + arrowSize * Math.sin(angle2);

  const points = `${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y}`;

  return <polygon points={points} fill="#0F6045" />;
};

export default WindCompass;
