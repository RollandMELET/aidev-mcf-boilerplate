export interface Question {
  id: string;
  text: string;
  order: number;
}

export interface Answer {
  id: string;
  questionId: string;
  userId: string;
  scriptId: string;
  text: string;
  date: Date;
}
