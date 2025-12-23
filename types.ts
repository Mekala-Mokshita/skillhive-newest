export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'teacher';
  interests: {
    learn: string[];
    teach: string[];
  };
  appCoins: number;
  purchasedCoins: number;
  enrolledCourses: string[];
  enrolledFacultyCourses: string[];
  completedProjects: number;
  trialStartDate?: number;
  plan?: 'free' | 'monthly' | 'yearly';
  profilePicture?: string;
}

export interface Course {
  id: string;
  title: string;
  category: string;
  facultyName: string;
  duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  cost: number;
  description: string;
  img: string;
  resources: { name: string; link: string }[];
}

export interface FacultyCourse {
  id: string;
  title: string;
  difficulty: string;
  price: number;
  weeks: number;
  img: string;
  faculty: { name: string; phd: string };
  videos: string[];
  notices: string[];
  languages?: string[];
  cuisine?: string[];
}

export interface Project {
  id: number;
  posterName: string;
  posterEmail: string;
  title: string;
  description: string;
  timeLimit: string;
  appType: string;
  type: 'Frontend' | 'Backend & Database' | 'Full Stack' | '';
  offerCoins: number;
  ideaDocument?: string;
}

export interface Question {
  id:string;
  question: string;
  options: string[];
  correctAnswer: string;
  category: string;
}