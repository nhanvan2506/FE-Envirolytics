import { useNavigate } from 'react-router-dom';
import fullLogo from '../../../assets/full_logo-optimized.png';
import ThemeToggle from '../../../components/ThemeToggle';
import '../public.css';

const PublicNavbar = () => {
    const navigate = useNavigate();

    return (
        <nav className="public-navbar">
            <div className="navbar-container">
                {/* Brand Logo - Center */}
                <button
                    className="navbar-brand"
                    type="button"
                    onClick={() => navigate('/')}
                    aria-label="Go to Envirolytics home"
                >
                    <img
                        src={fullLogo}
                        alt="Envirolytics Logo"
                        className="brand-logo-img"
                    />
                </button>

                {/* Action Buttons - Right */}
                <div className="navbar-actions">
                    <ThemeToggle />
                    <button
                        className="btn btn-ghost"
                        onClick={() => navigate('/login')}
                    >
                        Log In
                    </button>
                    <button
                        className="btn btn-primary"
                        onClick={() => navigate('/register')}
                    >
                        Sign Up
                    </button>
                </div>
            </div>
        </nav>
    );
};

export default PublicNavbar;
