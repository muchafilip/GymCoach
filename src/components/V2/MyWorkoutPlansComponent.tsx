import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { firestore } from '../../firebase/config'; // Adjust import path as necessary
import { where, doc, deleteDoc } from 'firebase/firestore';
import { fetchData, updateData, fetchDocument } from './firebaseService'; // Adjust the import path
import { WorkoutPlan, WorkoutDay, UserType } from '../../types'; // Adjust import path as necessary
import { Link as RouterLink } from 'react-router-dom';
import { Card, CardActionArea, CardContent, Typography, Button, LinearProgress, Box, Tooltip } from '@mui/material';

import { CardActions, IconButton, Menu, MenuItem, Dialog, DialogTitle, DialogActions } from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import DeleteIcon from '@mui/icons-material/Delete';


interface UserWorkoutPlansProps {
    currentUser: User;
}

const MyWorkoutPlansComponent: React.FC<UserWorkoutPlansProps> = ({ currentUser }) => {
    const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlan[]>([]);
    const [subscribedPlanId, setSubscribedPlanId] = useState<string | null>(null);
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [planToDelete, setPlanToDelete] = useState<null | WorkoutPlan>(null);


    useEffect(() => {
        const fetchUserWorkoutPlans = async () => {
            if (!currentUser) return;

            try {
                const userDoc = await fetchDocument<UserType>(`users/${currentUser.uid}`);
                setSubscribedPlanId(userDoc.subscribedWorkoutPlanId || null);
                const userWorkoutPlansPath = `workoutPlans`;
                const plans = await fetchData<WorkoutPlan>(userWorkoutPlansPath, [
                    where('userId', '==', currentUser.uid)
                ]);

                const plansWithDays = [];
                for (let plan of plans) {
                    const workoutDaysPath = `workoutPlans/${plan.id}/workoutDays`;
                    const workoutDays = await fetchData<WorkoutDay>(workoutDaysPath);
                    plansWithDays.push({ ...plan, workoutDays });
                }

                setWorkoutPlans(plansWithDays);
            } catch (error) {
                console.error("Error fetching user's subscribed plan ID:", error);
            }
        };

        fetchUserWorkoutPlans();
    }, [currentUser]);



    /**
     * Subscribes the current user to the plan with the given ID. 
     * Updates the user's subscribedPlanId field, finds the first incomplete
     * workout day in the plan, and sets it as the user's currentWorkoutDayId.
     */
    const subscribeToPlan = async (planId: string | undefined) => {
        if (!planId || !currentUser) return;

        const userPath = `users/${currentUser.uid}`;
        await updateData(userPath, { subscribedWorkoutPlanId: planId });
        console.log('subscribed')

        const workoutDaysPath = `workoutPlans/${planId}/workoutDays`;
        const workoutDays = await fetchData<WorkoutDay>(workoutDaysPath);
        const firstNonCompletedDay = workoutDays
            .sort((a, b) => a.name.localeCompare(b.name))
            .find(day => !day.isCompleted);

        if (firstNonCompletedDay) {
            await updateData(userPath, { currentWorkoutDayId: firstNonCompletedDay.id });
            console.log('current workout day saved')
            console.log(firstNonCompletedDay.id)

        } else {
            console.log("No non-completed workout days available in this plan.");
        }
    };

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleDeleteClick = (plan: WorkoutPlan) => {
        setPlanToDelete(plan);
        setDeleteDialogOpen(true);
        handleClose();
    };

    const handleConfirmDelete = async () => {
        if (!planToDelete) {
            return;
        }

        const docRef = doc(firestore, `workoutPlans/${planToDelete.id}`);
        await deleteDoc(docRef);
        setWorkoutPlans(workoutPlans.filter(plan => plan.id !== planToDelete.id));
        setDeleteDialogOpen(false);
    };

    return (
        <div>
            <Typography variant="h3" marginTop="25px">Your Workout Plans</Typography>
            {workoutPlans.map(plan => {
                const completedDaysCount = plan.workoutDays.filter(day => day.isCompleted).length;

                return (
                    <Card key={plan.id} style={{ marginBottom: '1rem', border: plan.id === subscribedPlanId ? '2px solid green' : 'none' }}>
                        <CardActionArea component={RouterLink} to={`/workout-plans/${plan.id}`}>
                            <CardContent>
                                <Typography variant="h4">{plan.title}</Typography>
                                <Typography variant="body1">{`${completedDaysCount}/${plan.workoutDaysCount} days completed`}</Typography>
                                <Box display="flex">
                                    {Array.from({ length: plan.workoutDaysCount }).map((_, index) => (
                                        <Tooltip key={index} title={plan.workoutDays[index]?.isCompleted ? 'Completed' : 'Not completed'}>
                                            <Box width="6px" height="20px" margin="2px" bgcolor={plan.workoutDays[index]?.isCompleted ? 'blue' : 'lightblue'} />
                                        </Tooltip>
                                    ))}
                                </Box>
                            </CardContent>
                        </CardActionArea>
                        <CardActions>
                            <Button onClick={handleClick}>
                                More Options
                            </Button>
                            <Menu
                                anchorEl={anchorEl}
                                keepMounted
                                open={Boolean(anchorEl)}
                                onClose={handleClose}
                            >
                                <MenuItem onClick={() => handleDeleteClick(plan)}>
                                    {/* <DeleteIcon /> */}
                                    Delete
                                </MenuItem>
                            </Menu>
                        </CardActions>
                        {plan.id === subscribedPlanId ? (
                            <Typography variant="h6">Current Plan</Typography>
                        ) : (
                            <Button variant="contained" color="primary" onClick={() => subscribeToPlan(plan.id)}>Subscribe</Button>
                        )}
                    </Card>
                );
            })}
            <Dialog
                open={deleteDialogOpen}
                onClose={() => setDeleteDialogOpen(false)}
            >
                <DialogTitle>Are you sure you want to delete this plan?</DialogTitle>
                <DialogActions>
                    <Button onClick={() => setDeleteDialogOpen(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirmDelete} color="primary">
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
export default MyWorkoutPlansComponent;
