import React, { useState } from 'react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { styled } from '@mui/material/styles';
import { Typography, Box } from '@mui/material';

type EquipmentSelectionProps = {
    onGeneratePlan: (selectedEquipment: string[]) => void;
};

const StyledToggleButtonGroup = styled(ToggleButtonGroup)(({ theme }) => ({
    '& .MuiToggleButtonGroup-grouped': {
        margin: theme.spacing(0.5),
        border: 0,
        '&.Mui-selected': {
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
        },
        '&:not(:first-of-type)': {
            borderRadius: theme.shape.borderRadius,
        },
        '&:first-of-type': {
            borderRadius: theme.shape.borderRadius,
        },
    },
}));

const EquipmentSelectionComponent: React.FC<EquipmentSelectionProps> = ({ onGeneratePlan }) => {
    const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);

    const equipmentOptions = ['barbell', 'dumbbell', 'pull-up bar', 'gymnastic rings', 'kettlebell'];

    const handleEquipmentChange = (
        event: React.MouseEvent<HTMLElement>,
        newEquipment: string[],
    ) => {
        setSelectedEquipment(newEquipment);
        onGeneratePlan(newEquipment); // Notify the parent component
    };

    return (
        <div>
            <Box mt={3}>
                <Typography variant="h6">Select Your Equipment</Typography>
            </Box>
            <StyledToggleButtonGroup
                value={selectedEquipment}
                onChange={handleEquipmentChange}
                aria-label="equipment selection"
            >
                {equipmentOptions.map((equipment) => (
                    <ToggleButton key={equipment} value={equipment} aria-label={equipment}>
                        {equipment}
                    </ToggleButton>
                ))}
            </StyledToggleButtonGroup>
        </div>
    );
};

export default EquipmentSelectionComponent;
