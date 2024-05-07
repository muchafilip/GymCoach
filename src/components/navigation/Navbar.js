import React from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase/config'; // Update the path to your firebase config
import { Typography } from '@mui/material';
import { FaAngleRight, FaAngleLeft, FaThLarge, FaCalendarAlt, FaList, FaVial, FaBars, FaSignOutAlt } from 'react-icons/fa';
import { NavLink, useNavigate } from "react-router-dom";
import "../../style/navbar.css";

const ICON_SIZE = 20;

function Navbar({ visible, show }) {
    const navigate = useNavigate();

    const hideNavbar = () => {
        if (visible) {
            show(false);
        }
    };
    const handleLogout = async () => {
        try {
            await signOut(auth);
            navigate('/login'); // Redirect to login after logout
            hideNavbar(); // Hide the navbar as well
        } catch (error) {
            console.error('Failed to logout:', error);
        }
    };
    return (
        <>
            <div className="mobile-nav">
                <button
                    className="mobile-nav-btn"
                    onClick={() => show(!visible)}
                >
                    <FaBars size={20} />
                </button>
                <Typography
                    variant="h5" // Adjust the variant as needed
                    style={{
                        position: 'fixed',
                        top: '0',
                        left: '0',
                        right: '0',
                        bottom: '0',
                        margin: 'auto',
                        textAlign: 'center',
                        pointerEvents: 'none',
                        color: 'white', // Set the text color to white
                    }}
                >
                    Workout Planner
                </Typography>

            </div>

            <nav className={!visible ? 'navbar' : ''}>

                <div className="nav-links" style={{ marginTop: '20px' }}>
                    <NavLink to="/" className="nav-link" onClick={hideNavbar}>
                        {/* <FaThLarge size={ICON_SIZE} /> */}
                        <Typography variant="body2">Home</Typography>
                    </NavLink>
                    {/* <NavLink to="/generate-workout-plan" className="nav-link" onClick={hideNavbar}>
                        <FaCalendarAlt size={ICON_SIZE} />
                        <span>Generate Workout Plan</span>
                    </NavLink> */}
                    <NavLink to="/current-workout-day" className="nav-link" onClick={hideNavbar}>
                        {/* <FaList size={ICON_SIZE} /> */}
                        <Typography variant="body2">Current Workout</Typography>
                    </NavLink>
                    <NavLink to="/my-workout-plans" className="nav-link" onClick={hideNavbar}>
                        {/* <FaVial size={ICON_SIZE} /> */}
                        <Typography variant="body2">My Workout Plans</Typography>
                    </NavLink>
                    <NavLink to="/test" className="nav-link" onClick={hideNavbar}>
                        {/* <FaVial size={ICON_SIZE} /> */}
                        <Typography variant="body2">Create Workout Plan</Typography>
                    </NavLink>
                    <div className="links bottom-links">
                        <NavLink to="/login" className="nav-link" onClick={handleLogout}>
                            {/* <FaSignOutAlt size={ICON_SIZE} /> */}
                            <Typography variant="body2">Sign Out</Typography>
                        </NavLink>
                    </div>
                </div>


            </nav>
        </>
    );
}

export default Navbar;
