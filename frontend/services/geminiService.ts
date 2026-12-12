import apiClient from './api/client';

export const getAiResponse = async (userMessage: string): Promise<string> => {
  try {
    const response = await apiClient.post('/system/ai/chat/', { message: userMessage });
    return response.data?.reply || "I'm sorry, I couldn't process that request right now.";
  } catch (error: any) {
    if (error?.response?.status === 503) {
      return 'AI assistant is currently unavailable.';
    }
    if (error?.response?.status === 429) {
      return 'You are sending messages too quickly. Please wait a minute and try again.';
    }
    return 'I am currently experiencing connection issues. Please try again later.';
  }
};

export const analyzeTimetableImage = async (base64Image: string): Promise<any[]> => {
  try {
    const response = await apiClient.post('/system/ai/timetable/', { image: base64Image });
    return response.data?.entries || [];
  } catch {
    throw new Error('Failed to analyze timetable image.');
  }
};
