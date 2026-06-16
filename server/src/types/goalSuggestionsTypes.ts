// ─────────────────────────────────────────────────────────────────────────────
// Goal Suggestion Engine — Shared Types
// ─────────────────────────────────────────────────────────────────────────────

export interface UserHabitContext {
  habitId:          string;
  habitName:        string;
  habitIcon:        string;
  totalOccurrences: number;
  pctGoodOrRad:     number;   // % of co-occurring logs where mood >= 4
  avgMoodScore:     number;
  stddevMood:       number;
  consistencyPct:   number;   // occurrences / window_days * 100
}

export interface ExistingGoalContext {
  goalId:        string;
  title:         string;
  unit:          string;
  targetValue:   number;
  progressPct:   number;   // Updated: (currentValue / targetValue) * 100
  status:        string;   // 'active' | 'completed' 
}

export interface MoodWindowContext {
  windowDays:      number;
  avgMoodScore:    number;
  stddevMood:      number;
  totalLoggedDays: number;
  pctGoodOrRad:    number;  
  habitsAbsentOnBadDays: string[];  
  habitsPresentOnGoodDays: string[]; 
}

export interface GoalSuggestionPayload {
  userId:         string;   
  windowDays:     number;
  moodContext:    MoodWindowContext;
  habitStats:     UserHabitContext[];
  existingGoals:  ExistingGoalContext[];
  existingGoalTitles: string[];
}

export type GoalUnit = 'days' | 'minutes' | 'hours' | 'times' | 'sessions';

export interface RawGoalSuggestion {
  title:            string;    
  description:      string;    
  targetValue:      number;    
  unit:             GoalUnit;  
  rationale:        string;    
  confidenceScore:  number;    
  linkedHabitId:    string | null;  
  category:         'consistency' | 'improvement' | 'recovery' | 'new_habit';
}

export interface GoalInsertFromSuggestion {
  userId:            string;
  title:             string;
  description:       string;
  targetValue:       number;
  unit:              string;
  currentValue:      number;   
  status:            string;   
}

export interface SuggestionWithMeta extends RawGoalSuggestion {
  suggestionId:  string;         
  linkedHabit:   {
    habitId:  string;
    name:     string;
    icon:     string;
  } | null;
}

export interface GoalSuggestionAPIResponse {
  suggestions:   SuggestionWithMeta[];
  analysisNote:  string;
  dataQuality:   'strong' | 'moderate' | 'weak';
  generatedAt:   string;  
  windowDays:    number;
}