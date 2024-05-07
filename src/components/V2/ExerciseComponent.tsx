import React, { useState, useEffect } from 'react';

import { Exercise as ExerciseType, ExerciseSet } from '../../types';
import { fetchData, addData, updateData } from './firebaseService';
import styles from './ExerciseComponent.module.css';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell, { tableCellClasses } from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Checkbox from '@mui/material/Checkbox';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { styled } from '@mui/material/styles';
import { Box, Paper, Typography } from '@mui/material';


interface ExerciseProps {
    exercise: ExerciseType;
    workoutPlanId: string;
    dayId: string;
}

const ExerciseComponent: React.FC<ExerciseProps> = ({ exercise, workoutPlanId, dayId }) => {
    const [editableSets, setEditableSets] = useState<ExerciseSet[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSets = async () => {
            setLoading(true);
            const path = `workoutPlans/${workoutPlanId}/workoutDays/${dayId}/exercises/${exercise.id}/sets`;
            const sets = await fetchData<ExerciseSet>(path);
            sets.sort((a, b) => a.setNumber - b.setNumber);
            setEditableSets(sets);
            setLoading(false);
        };

        fetchSets();
    }, [exercise.id, workoutPlanId, dayId]);

    const handleAddSet = async () => {
        const lastSet = editableSets[editableSets.length - 1];
        const newSet = {
            setNumber: lastSet ? lastSet.setNumber + 1 : 1,
            targetReps: lastSet ? lastSet.targetReps : 0,
            weight: lastSet ? lastSet.weight : '',
            repsCompleted: null,
            completed: false
        };

        const path = `workoutPlans/${workoutPlanId}/workoutDays/${dayId}/exercises/${exercise.id}/sets`;
        const addedSet = await addData<ExerciseSet>(path, newSet);
        setEditableSets([...editableSets, addedSet]);
    };



    const handleSetChange = async (setIndex: number, field: keyof ExerciseSet, value: string | number | boolean) => {
        let updatedValue: any;

        if (field === 'repsCompleted') {
            updatedValue = typeof value === 'string' ? parseInt(value, 10) : value;
        } else {
            updatedValue = value;
        }

        const updatedSets = editableSets.map((set, index) =>
            index === setIndex ? { ...set, [field]: updatedValue } : set
        );

        setEditableSets(updatedSets);
    };


    const handleSetUpdate = async (setIndex: number) => {
        const setToUpdate = editableSets[setIndex];
        if (setToUpdate) {
            const path = `workoutPlans/${workoutPlanId}/workoutDays/${dayId}/exercises/${exercise.id}/sets/${setToUpdate.id}`;
            await updateData(path, setToUpdate);
        }
    };

    if (loading) {
        return <div>.</div>;
    }
    const generateWeightOptions = () => {
        return Array.from({ length: 1001 }, (_, i) => (
            <MenuItem key={i} value={i * 0.5}>{i * 0.5}</MenuItem>
        ));
    };

    const generateRepsOptions = () => {
        return Array.from({ length: 101 }, (_, i) => (
            <MenuItem key={i} value={i}>{i}</MenuItem>
        ));
    };


    const StyledTableCell = styled(TableCell)({
        // Adjust the TableCell width and padding as needed
        padding: '8px',
        width: '1%', // This ensures the cell takes only as much space as needed
        '&:last-child': {
            paddingRight: '8px',
        },
    });


    const StyledTableRow = styled(TableRow)(({ theme }) => ({
        '&:nth-of-type(odd)': {
            backgroundColor: theme.palette.action.hover,
        },
        // remove the height if you want the row height to be auto
        height: 10,
    }));
    const StyledSelect = styled(Select)({
        minWidth: '60px', // Adjust based on your content
        maxHeight: '30px'
    });


    return (
        <Paper elevation={2}>
            <Box display="flex" justifyContent="space-between" alignItems="center" p={2}>
                <Typography
                    variant="subtitle2"
                    sx={{
                        textTransform: 'uppercase',
                        p: 0.5,
                        backgroundColor: 'grey', // Use theme's primary color
                        color: 'primary.contrastText', // Text color for contrast
                        fontSize: '0.75rem',
                        fontWeight: 'bold',
                        borderRadius: 1

                    }}
                >
                    {exercise.primaryTarget}
                </Typography>
                <Typography variant="h6">{exercise.name}</Typography>
                <Checkbox
                    checked={editableSets.every(set => set.completed)}
                    onChange={e => editableSets.forEach((set, index) => handleSetChange(index, 'completed', e.target.checked))}
                />
            </Box>

            <Table size="small">
                <TableHead>
                    <StyledTableRow>
                        <StyledTableCell>Set</StyledTableCell>
                        <StyledTableCell>Weight</StyledTableCell>
                        <StyledTableCell>Target Reps</StyledTableCell>
                        <StyledTableCell>Reps Completed</StyledTableCell>
                        <StyledTableCell>Completed</StyledTableCell>
                    </StyledTableRow>
                </TableHead>
                <TableBody>
                    {editableSets.map((set, index) => (
                        <TableRow key={index}>
                            <StyledTableCell>{set.setNumber}</StyledTableCell>
                            <StyledTableCell>
                                <StyledSelect
                                    value={set.weight}
                                    onChange={(e) => handleSetChange(index, 'weight', e.target.value as string)}
                                    onBlur={() => handleSetUpdate(index)}
                                >
                                    {generateWeightOptions()}
                                </StyledSelect>

                            </StyledTableCell>
                            <StyledTableCell>{set.targetReps}</StyledTableCell>
                            <StyledTableCell>
                                <StyledSelect
                                    value={set.repsCompleted || ''}
                                    onChange={(e) => handleSetChange(index, 'repsCompleted', e.target.value as number)}
                                    onBlur={() => handleSetUpdate(index)}
                                >
                                    {generateRepsOptions()}
                                </StyledSelect>
                            </StyledTableCell>
                            <StyledTableCell>
                                <Checkbox
                                    checked={set.completed}
                                    onChange={(e) => handleSetChange(index, 'completed', e.target.checked)}
                                    onBlur={() => handleSetUpdate(index)}
                                />
                            </StyledTableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            <Button variant="contained" onClick={handleAddSet}>
                Add
            </Button>
        </Paper>
    );
};

export default ExerciseComponent;
