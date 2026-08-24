import User from '../Models/Usermodel.js';
import Class from '../Models/Classmodel.js';
import Activity from '../Models/Activitymodel.js';
import ActivitySubmission from '../Models/ActivitySubmissionmodel.js';
import DriftEvent from '../Models/DriftEventModel.js';

export const getStudentDashboardSummaryService = async (studentId, requestedSemester = null) => {
    // 1. Fetch student
    const student = await User.findOne({ _id: studentId, role: 'student' }).lean();
    if (!student) {
        throw new Error('Student profile not found.');
    }

    // 2. Fetch class details (current class)
    let classObj = null;
    let teacher = null;

    if (student.classId) {
        classObj = await Class.findById(student.classId).lean();
    }

    if (classObj) {
        teacher = await User.findOne({ _id: classObj.teacherId, role: 'teacher' })
            .select('name email deptName')
            .lean();
    }

    // 4. Fetch student submissions populated with activity details
    const submissions = await ActivitySubmission.find({ studentId }).populate('activityId').lean();

    // 3. Compile available semesters
    const currentSem = student.semester || (classObj ? classObj.semester : 1);
    const semSet = new Set();
    for (let i = 1; i <= currentSem; i++) {
        semSet.add(i);
    }
    // Gather semesters from submissions to allow access to uploaded past/other semester data
    submissions.forEach(sub => {
        const subSem = sub.semester || (sub.activityId ? sub.activityId.semester : null);
        if (subSem) {
            semSet.add(Number(subSem));
        }
    });
    const availableSemesters = Array.from(semSet).sort((a, b) => a - b);

    // Fallback: If requestedSemester is not passed, use the currentSem.
    const selectedSem = requestedSemester 
        ? Number(requestedSemester) 
        : (availableSemesters[availableSemesters.length - 1] || currentSem);

    // 5. Compile activities list for the selected semester
    let classActivities = [];
    if (classObj) {
        classActivities = await Activity.find({ classIds: classObj._id }).populate('appointedTeacherId').lean();
    }

    // Filter submissions belonging to the selected semester
    const submissionsForSelectedSem = submissions.filter(sub => {
        const subSem = sub.semester || (sub.activityId ? sub.activityId.semester : null) || 1;
        return Number(subSem) === selectedSem;
    });

    // Filter class activities that match the selected semester
    const classActivitiesForSelectedSem = classActivities.filter(act => {
        const actSem = act.semester || (classObj ? classObj.semester : 1);
        return Number(actSem) === selectedSem;
    });

    // Create a map of unique activities for the selected semester
    const activitiesMap = new Map();
    // Add class activities first (so they are shown even if pending/not submitted)
    classActivitiesForSelectedSem.forEach(act => {
        activitiesMap.set(String(act._id), act);
    });
    // Add activities from submissions (for past semesters or outside current class activities)
    submissionsForSelectedSem.forEach(sub => {
        if (sub.activityId && !activitiesMap.has(String(sub.activityId._id))) {
            activitiesMap.set(String(sub.activityId._id), sub.activityId);
        }
    });

    const activitiesListForSelectedSem = Array.from(activitiesMap.values()).map(act => {
        const submission = submissionsForSelectedSem.find(sub => String(sub.activityId?._id || sub.activityId) === String(act._id));
        const criteriaMarks = submission
            ? (submission.criteriaMarks instanceof Map ? Object.fromEntries(submission.criteriaMarks) : submission.criteriaMarks)
            : {};

        return {
            _id: act._id,
            title: act.title,
            description: act.description,
            type: act.type,
            dueDate: act.dueDate,
            maxPoints: act.maxPoints,
            status: submission ? 'Graded' : 'Pending',
            score: submission ? submission.totalMarks : null,
            feedback: submission ? submission.feedback : '',
            criteriaMarks,
            submissionId: submission ? submission._id : null,
            editHistory: submission ? (submission.editHistory || []) : []
        };
    });

    // 6. Calculate stats for the selected semester
    const totalActivities = activitiesListForSelectedSem.length;
    const submittedActivities = submissionsForSelectedSem.length;
    const pendingActivities = totalActivities - submittedActivities;

    let percentageSum = 0;
    submissionsForSelectedSem.forEach(sub => {
        const act = activitiesMap.get(String(sub.activityId?._id || sub.activityId));
        const maxPoints = act ? act.maxPoints : 100;
        const subPercentage = maxPoints > 0 ? ((sub.totalMarks || 0) / maxPoints) * 100 : 0;
        percentageSum += subPercentage;
    });
    const avgScore = submittedActivities > 0 ? Math.round((percentageSum / submittedActivities) * 10) / 10 : 0;

    // 7. Calculate criteria performance breakdown for the selected semester
    const criteriaSums = {};
    const criteriaCounts = {};

    submissionsForSelectedSem.forEach(sub => {
        if (sub.criteriaMarks) {
            const act = sub.activityId;
            const marksObj = sub.criteriaMarks instanceof Map ? Object.fromEntries(sub.criteriaMarks) : sub.criteriaMarks;

            for (const [criterion, score] of Object.entries(marksObj)) {
                if (score !== undefined && score !== null) {
                    const rubric = act ? (act.rubrics || []).find(r => r.criteria && r.criteria.toLowerCase() === criterion.toLowerCase()) : null;
                    const maxWeight = rubric ? rubric.weight : 100;
                    const normalizedScore = maxWeight > 0 ? (Number(score) / maxWeight) * 100 : Number(score);

                    criteriaSums[criterion] = (criteriaSums[criterion] || 0) + normalizedScore;
                    criteriaCounts[criterion] = (criteriaCounts[criterion] || 0) + 1;
                }
            }
        }
    });

    const criteriaPerformance = Object.keys(criteriaSums).map(criterion => {
        const sum = criteriaSums[criterion];
        const count = criteriaCounts[criterion];
        const avg = count > 0 ? Math.round((sum / count) * 10) / 10 : 0;
        return {
            subject: criterion.charAt(0).toUpperCase() + criterion.slice(1),
            A: avg,
            fullMark: 100
        };
    });

    // 8. Compile semester history (overall averages across all semesters)
    const semesterAveragesMap = {};
    submissions.forEach(sub => {
        const subSem = sub.semester || (sub.activityId ? sub.activityId.semester : null) || 1;
        const act = sub.activityId;
        const maxPoints = act ? act.maxPoints : 100;
        const percentage = maxPoints > 0 ? ((sub.totalMarks || 0) / maxPoints) * 100 : 0;

        if (!semesterAveragesMap[subSem]) {
            semesterAveragesMap[subSem] = { totalPercentage: 0, count: 0 };
        }
        semesterAveragesMap[subSem].totalPercentage += percentage;
        semesterAveragesMap[subSem].count += 1;
    });

    const semesterHistory = [];
    availableSemesters.forEach(sem => {
        const data = semesterAveragesMap[sem];
        const semAvg = data && data.count > 0 ? Math.round((data.totalPercentage / data.count) * 10) / 10 : 0;
        semesterHistory.push({
            semester: `Sem ${sem}`,
            avgScore: semAvg
        });
    });

    return {
        student: {
            _id: student._id,
            name: student.name,
            email: student.email,
            rollNo: student.rollNo,
            semester: currentSem,
            selectedSemester: selectedSem,
            className: classObj ? `${classObj.name} (${classObj.section || 'A'})` : 'Not Assigned'
        },
        teacher: teacher ? {
            name: teacher.name,
            email: teacher.email,
            deptName: teacher.deptName || 'General'
        } : null,
        availableSemesters,
        semesterHistory,
        stats: {
            totalActivities,
            submittedActivities,
            pendingActivities,
            avgScore
        },
        activities: activitiesListForSelectedSem,
        performance: criteriaPerformance
    };
};

export const getStudentDriftInsightsService = async (studentId) => {
    const driftEvents = await DriftEvent.find({ studentId })
        .populate('activityId', 'title type')
        .sort({ createdAt: -1 })
        .lean();

    return driftEvents.map(event => ({
        _id: event._id,
        activityTitle: event.activityId?.title || 'Unknown Activity',
        activityType: event.activityId?.type || 'Unknown Type',
        skillType: event.skillType,
        baselineAtDetection: event.baselineAtDetection,
        observedValue: event.observedValue,
        driftMagnitude: event.driftMagnitude,
        driftDirection: event.driftDirection,
        isSignificant: event.isSignificant,
        linkedFeedback: event.linkedFeedback,
        correlatedSkills: event.correlatedSkills,
        createdAt: event.createdAt
    }));
};
