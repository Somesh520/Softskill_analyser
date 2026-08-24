import { getStudentDashboardSummaryService, getStudentDriftInsightsService } from '../Services/studentService.js';

// @desc    Get dashboard summary and reports for student
// @route   GET /api/student/dashboard/summary
// @access  Private (Student)
export const getStudentDashboardSummary = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { semester } = req.query;
        const result = await getStudentDashboardSummaryService(studentId, semester);
        res.status(200).json(result);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Get drift insights for student
// @route   GET /api/student/drift-insights
// @access  Private (Student)
export const getStudentDriftInsights = async (req, res) => {
    try {
        const studentId = req.user.id;
        const result = await getStudentDriftInsightsService(studentId);
        res.status(200).json(result);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
