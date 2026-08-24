import { z } from 'zod';

export const createClassSchema = z.object({
    name: z.string().min(1, "Class name is required"),
    program: z.string().min(1, "Program is required"),
    branch: z.string().min(1, "Branch is required"),
    semester: z.coerce.number().int().positive("Semester must be a positive integer"),
    section: z.string().min(1, "Section is required"),
    academicYear: z.string().min(1, "Academic year is required")
});

export const assignTeacherSchema = z.object({
    studentId: z.string().min(1, "Student ID is required"),
    classId: z.string().min(1, "Class ID is required")
});

export const createActivitySchema = z.object({
    title: z.string().min(1, "Title is required"),
    description: z.string().optional(),
    classIds: z.union([z.string(), z.array(z.string())]),
    dueDate: z.string().or(z.date()),
    maxPoints: z.coerce.number().int().nonnegative("Max points must be a non-negative integer"),
    type: z.string().min(1, "Type is required"),
    rubrics: z.array(z.object({
        criteria: z.string().min(1, "Criteria is required"),
        weight: z.coerce.number().nonnegative()
    })).optional(),
    appointedTeacherId: z.string().optional(),
    semester: z.coerce.number().int().min(1).max(8).optional()
});

export const addStudentManuallySchema = z.object({
    name: z.string().min(1, "Student name is required"),
    email: z.string().email("Invalid email format"),
    rollNo: z.string().min(1, "Roll number is required")
});

export const updatePlacementSchema = z.object({
    company: z.string().optional(),
    currentCompany: z.string().optional(),
    ctc: z.string().optional(),
    type: z.enum(['intern', 'full time ppo', 'none']).optional()
});

export const calculateCASchema = z.object({
    targetMarks: z.coerce.number().int().positive("Target marks must be a positive integer"),
    calculationMode: z.enum(['equal', 'weighted']),
    activityWeightages: z.array(z.object({
        activityId: z.string().min(1, "Activity ID is required"),
        weight: z.coerce.number().nonnegative().optional()
    })).min(1, "At least one activity is required")
});
