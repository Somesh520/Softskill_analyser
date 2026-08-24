import axiosInstance from './axiosInstance';

export const getStudentDashboardSummary = async (semester = null) => {
  try {
    const url = semester ? `/student/dashboard/summary?semester=${semester}` : '/student/dashboard/summary';
    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch student dashboard summary');
  }
};

export const getStudentDriftInsights = async () => {
  try {
    const response = await axiosInstance.get('/student/drift-insights');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch drift insights');
  }
};

// Survey APIs
export const getStudentSurveys = async () => {
  try {
    const response = await axiosInstance.get('/surveys/student');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Error fetching surveys');
  }
};

export const submitSurvey = async (surveyId, answers) => {
  try {
    const response = await axiosInstance.post(`/surveys/student/${surveyId}`, { answers });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Error submitting survey');
  }
};
