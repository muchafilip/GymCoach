import { BottomNavigation } from "@mui/material";
import { BottomNavigationAction } from "@mui/material";
import { Home } from "@mui/icons-material";
import { FitnessCenter } from "@mui/icons-material";
import { AccountCircle } from "@mui/icons-material";
import { useState } from "react";

export const MuiBottomNav = () => {
    const [value, setValue] = useState(0)
    return (
        <BottomNavigation
            sx={{ width: 500 }}
            value={value}
            onChange={(event, newValue) => {
                setValue(newValue);
            }}
        >
            <BottomNavigationAction label="Home" icon={<Home />} />
            <BottomNavigationAction label="Current Workout" icon={<FitnessCenter />} />
            <BottomNavigationAction label="Profile" icon={<AccountCircle />} />
        </BottomNavigation>
    );
}