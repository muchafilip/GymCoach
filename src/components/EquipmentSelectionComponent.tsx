import React, { useState } from 'react';

type EquipmentSelectionProps = {
    onGeneratePlan: (selectedEquipment: string[]) => void;
};

const EquipmentSelectionComponent: React.FC<EquipmentSelectionProps> = ({ onGeneratePlan }) => {
    const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);

    const equipmentOptions = ['barbell', 'dumbbell', 'pull-up bar', 'gymnastic rings', 'kettlebell'];

    const handleCheckboxChange = (equipment: string) => {
        setSelectedEquipment(prev => {
            const updatedEquipment = prev.includes(equipment) ?
                prev.filter(item => item !== equipment) :
                [...prev, equipment];

            onGeneratePlan(updatedEquipment); // Notify the parent component
            return updatedEquipment;
        });
    };

    return (
        <div>
            <h3>Select Your Equipment:</h3>
            {equipmentOptions.map(equipment => (
                <div key={equipment}>
                    <input
                        type="checkbox"
                        id={equipment}
                        name={equipment}
                        value={equipment}
                        checked={selectedEquipment.includes(equipment)}
                        onChange={() => handleCheckboxChange(equipment)}
                    />
                    <label htmlFor={equipment}>{equipment}</label>
                </div>
            ))}
        </div>
    );
};

export default EquipmentSelectionComponent;
