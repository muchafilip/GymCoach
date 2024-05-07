import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { writeBatch, doc, collection, query, getDocs } from 'firebase/firestore';
import { firestore } from '../../firebase/config';
import { templates } from '../templates';
import EquipmentSelectionComponent from '../EquipmentSelectionComponent';
import { FormControl, InputLabel, Select, MenuItem, Typography, Button, Tooltip } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';


type Exercise = {
  name: string;
  primaryTarget: string;
  secondaryTargets: string[];
  defaultSets: number;
  defaultReps: number;
  sets?: ExerciseSet[];
};

type ExerciseSet = {
  id?: string;
  setNumber: number;
  targetReps: number;
  weight: string;
  repsCompleted: number | null;
  isCompleted: boolean;
  isUserAdded?: boolean;
}

type WorkoutPlan = {
  name: string;
  daysPerWeek: number;
  days: WorkoutPlanDay[];
};

type WorkoutPlanDay = {
  name: string;
  bodyparts: {
    name: string;
    exercises: Exercise[];
    selectedExercise: Exercise;
  }[];
};


interface MyProps {
  currentUser: User | null;
}

const Test: React.FC<MyProps> = ({ currentUser }) => {

  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlan | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState(templates[0].name);
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);
  const [totalWeeks, setTotalWeeks] = useState(4);
  const navigate = useNavigate();


  async function fetchExercisesForEquipment(equipmentList: string[]): Promise<Exercise[]> {
    let availableExercises: Exercise[] = [];

    for (const equipment of equipmentList) {
      const collectionName = `${equipment}Exercises`;
      console.log(`Fetching exercises from collection: ${collectionName}`);
      const q = query(collection(firestore, collectionName));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        console.log(`No exercises found in collection: ${collectionName}`);
      }

      querySnapshot.forEach((doc) => {
        availableExercises.push(doc.data() as Exercise);
        console.log(`Fetched exercise: ${doc.data().name}`);
      });
    }

    return availableExercises;
  }

  function createSetsForExercise(defaultSets: number, defaultReps: number) {
    return Array.from({ length: defaultSets }, (_, index) => ({
      setNumber: index + 1,
      weight: '',
      targetReps: defaultReps,
      isCompleted: false,
      completedReps: 0

    }));
  }
  async function saveWorkoutPlanToFirestore(plan: WorkoutPlan) {
    try {
      const batch = writeBatch(firestore);
      const uid = currentUser?.uid;
      const workoutPlanDocRef = doc(collection(firestore, 'workoutPlans'));
      const workoutDaysCount = totalWeeks * plan.daysPerWeek;
      const currentDate = new Date();
      batch.set(workoutPlanDocRef, {
        title: plan.name,
        userId: uid,
        dateCreated: currentDate.toISOString(),
        daysPerWeek: plan.daysPerWeek,
        workoutDaysCount: workoutDaysCount
      });

      plan.days.forEach((day, dayIndex) => {
        const dayDocRef = doc(collection(firestore, `workoutPlans/${workoutPlanDocRef.id}/workoutDays`));
        batch.set(dayDocRef, { name: `Day ${dayIndex + 1} - ${day.name}`, isCompleted: false });

        day.bodyparts.forEach(bodypart => {
          const selectedExercise = bodypart.selectedExercise;
          const exerciseDocRef = doc(collection(firestore, `workoutPlans/${workoutPlanDocRef.id}/workoutDays/${dayDocRef.id}/exercises`));

          batch.set(exerciseDocRef, {
            name: selectedExercise.name,
            primaryTarget: selectedExercise.primaryTarget,
            secondaryTargets: selectedExercise.secondaryTargets,
            defaultSets: selectedExercise.defaultSets,
            defaultReps: selectedExercise.defaultReps
          });

          const sets = createSetsForExercise(selectedExercise.defaultSets, selectedExercise.defaultReps);

          sets.forEach(set => {
            const setDocRef = collection(firestore, `workoutPlans/${workoutPlanDocRef.id}/workoutDays/${dayDocRef.id}/exercises/${exerciseDocRef.id}/sets`);
            batch.set(doc(setDocRef), {
              setNumber: set.setNumber,
              weight: set.weight,
              targetReps: set.targetReps,
              isCompleted: set.isCompleted,
              repsCompleted: set.completedReps || null
            });
          });
        });
      });

      await batch.commit();
      console.log('Workout plan saved successfully.');
      return workoutPlanDocRef.id;
    } catch (error) {
      console.error('Error saving workout plan:', error);
    }
  }


  const adaptTemplate = async (template: any, exercises: Exercise[]): Promise<WorkoutPlan> => {
    const adaptedDays = template.days.map((day: any) => ({
      name: day.name,
      bodyparts: day.bodyparts.map((bodypartName: string) => {
        const exercisesForBodyPart = exercises.filter((exercise: Exercise) =>
          exercise.primaryTarget === bodypartName || exercise.secondaryTargets.includes(bodypartName)
        );

        if (exercisesForBodyPart.length === 0) {
          console.error(`No exercises found for bodypart: ${bodypartName}`);
          return null;
        }

        const selectedExercise = exercisesForBodyPart[0];
        if (!selectedExercise) {
          console.error('Selected exercise is undefined.');
          return null;
        }

        return {
          name: bodypartName,
          exercises: exercisesForBodyPart,
          selectedExercise: selectedExercise
        };
      }).filter((bodypart: { name: string; exercises: Exercise[]; selectedExercise: Exercise } | null) => bodypart !== null) // Add explicit type for bodypart
    }));

    return { ...template, days: adaptedDays };
  };

  const handleGeneratePlan = async () => {
    if (!currentUser) {
      toast.error('No user data available');
      return;
    }

    if (selectedEquipment.length === 0) {
      toast.error("Please select at least one equipment option");
      return;
    }

    console.log("Selected equipment: ", selectedEquipment)
    const exercises = await fetchExercisesForEquipment(selectedEquipment);
    console.log("Fetched Exercises:", exercises);

    const template = templates.find(t => t.name === selectedTemplateId);
    console.log("Selected Template:", template);
    if (!template) {
      console.error('Selected template not found');
      return;
    }

    const adaptedTemplate = await adaptTemplate(template, exercises);
    console.log("Adapted Template:", adaptedTemplate);
    setWorkoutPlan(adaptedTemplate);
  };

  const handleSavePlan = async () => {
    if (!workoutPlan) {
      console.error('No workout plan to save');
      return;
    }

    try {
      const workoutPlanId = await saveWorkoutPlanToFirestore(workoutPlan);
      toast("Workout plan saved");
      navigate(`/workout-plans/${workoutPlanId}`);
    } catch (error) {
      console.error('Error saving workout plan:', error);
      toast.error("Error saving workout plan");
    }
  };

  const handleExerciseChange = (
    dayIndex: number,
    bodyPartIndex: number,
    selectedExerciseName: string
  ) => {
    setWorkoutPlan((currentPlan: WorkoutPlan | null) => {
      if (currentPlan === null) return null;

      const newPlan: WorkoutPlan = JSON.parse(JSON.stringify(currentPlan));

      const bodyPartExercises = newPlan.days[dayIndex].bodyparts[bodyPartIndex].exercises;
      const selectedExercise = bodyPartExercises.find(
        (exercise) => exercise.name === selectedExerciseName
      );

      if (selectedExercise) {
        newPlan.days[dayIndex].bodyparts[bodyPartIndex].selectedExercise = selectedExercise;
      }

      return newPlan;
    });
  };

  const renderTable = () => {
    if (!workoutPlan) {
      return null;
    }

    return (
      <div>
        {workoutPlan.days.map((day, dayIndex) => (
          <div key={day.name}>
            <Typography variant="h6">{day.name}</Typography>
            {day.bodyparts.map((bodypart, bodyPartIndex) => (
              <FormControl fullWidth key={`${day.name}-${bodypart.name}`} margin="normal">
                <InputLabel>{bodypart.name}</InputLabel>
                <Select
                  label={bodypart.name}
                  value={bodypart.selectedExercise.name}
                  onChange={(e) => handleExerciseChange(dayIndex, bodyPartIndex, e.target.value)}
                >
                  {bodypart.exercises.map((exercise) => (
                    <MenuItem key={exercise.name} value={exercise.name}>
                      {exercise.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div>
      <EquipmentSelectionComponent onGeneratePlan={setSelectedEquipment} />

      <FormControl fullWidth margin="normal">
        <InputLabel id="template-label">Select a Workout Plan Template</InputLabel>
        <Select
          labelId="template-label"
          label="Select a Workout Plan Template"
          value={selectedTemplateId}
          onChange={e => setSelectedTemplateId(e.target.value)}
        >
          {templates.map(template => (
            <MenuItem key={template.name} value={template.name}>{template.name}</MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl fullWidth margin="normal">
        <InputLabel id="duration-label">Duration (Weeks)</InputLabel>
        <Select
          labelId="duration-label"
          label="Duration (Weeks)"
          value={totalWeeks}
          onChange={(e) => setTotalWeeks(Number(e.target.value))}
        >
          <MenuItem value={4}>4</MenuItem>
          <MenuItem value={8}>8</MenuItem>
          <MenuItem value={12}>12</MenuItem>
        </Select>
      </FormControl>
      <Tooltip title={selectedEquipment.length === 0 ? "Please select at least one equipment" : ""}>
        <span> {/* Tooltip does not work directly with disabled buttons, hence the span */}
          <Button
            variant="contained"
            color="primary"
            onClick={handleGeneratePlan}
            disabled={selectedEquipment.length === 0}
          >
            Generate Workout Plan
          </Button>
        </span>
      </Tooltip>



      {workoutPlan && (
        <>
          <Typography variant="h5" gutterBottom>
            Workout Plan: {workoutPlan.name}
          </Typography>
          {renderTable()}
          <Button variant="contained" color="secondary" onClick={handleSavePlan}>
            Save Workout Plan to Firestore
          </Button>
        </>
      )}
    </div>
  );
}
export default Test;

// async function generateWorkoutPlan(userId: string, planTemplate: WorkoutPlan): Promise<WorkoutPlan> {
//   const equipment = await fetchUserEquipment(userId);
//   const exercises = await fetchExercisesForEquipment(equipment);

//   // Clone the planTemplate to avoid mutating the original
//   let newPlan = JSON.parse(JSON.stringify(planTemplate));

//   for (let day of newPlan.days) {
//     let usedExercises: Set<string> = new Set(); // Track used exercises for the day
//     day.isCompleted = false;
//     for (let i = 0; i < day.bodyparts.length; i++) {
//       const bodypart = day.bodyparts[i];
//       // Find a matching exercise for the bodypart that hasn't been used yet
//       const matchingExercise = exercises.find(exercise =>
//         (exercise.primaryTarget === bodypart || exercise.secondaryTargets.includes(bodypart)) &&
//         !usedExercises.has(exercise.name)
//       );

//       if (matchingExercise) {
//         usedExercises.add(matchingExercise.name); // Mark this exercise as used for the day
//         // Replace bodypart with the exercise and add sets
//         day.bodyparts[i] = {
//           ...matchingExercise,
//           isCompleted: false,
//           sets: Array.from({ length: matchingExercise.defaultSets }, (_, index) => ({
//             setNumber: index + 1,
//             weight: '',
//             reps: matchingExercise.defaultReps,
//             isCompleted: false
//           }))
//         };
//       }
//     }
//   }

//   return newPlan;
// }