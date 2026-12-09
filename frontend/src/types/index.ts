export interface UserProfile {
  role: "user" | "admin";
  organization: string;
  location: string;
  bio: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  is_staff: boolean;
  date_joined: string;
  role: "user" | "admin";
  profile?: UserProfile;
}

export interface WasteCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  color_hex: string;
  recyclable: boolean;
  image_url: string;
  display_order: number;
}

export interface DisposalRecommendation {
  id: number;
  category: WasteCategory;
  category_id: number;
  category_name: string;
  category_slug: string;
  summary: string;
  instructions: string[];
  recycling_info: string;
  safety_precautions: string;
  environmental_benefits: string;
  composting_guide: string;
  updated_at: string;
}

export interface TopPrediction {
  category: string;
  confidence: number;
  percentage: number;
}

export interface ClassificationRecord {
  id: number;
  username: string;
  image: string;
  image_url: string | null;
  predicted_category: WasteCategory;
  predicted_label: string;
  confidence_score: number;
  confidence_percentage: number;
  top_predictions: TopPrediction[];
  processing_time_ms: number;
  model_version_name: string;
  capture_source: "upload" | "camera";
  feedback_status?: "unreviewed" | "accurate" | "incorrect";
  user_corrected_label?: string;
  notes?: string;
  recommendation: DisposalRecommendation | null;
  created_at: string;
  saved_to_history?: boolean;
}

export interface BatchClassificationResponse {
  total_submitted: number;
  processed_count: number;
  error_count: number;
  category_summary: Record<string, number>;
  results: (ClassificationRecord & { file_name?: string })[];
  errors: { file_name: string; detail: string; code: string }[];
}

export interface CategoryDistributionItem {
  category: string;
  slug: string;
  count: number;
  color_hex: string;
  recyclable: boolean;
  percentage: number;
}

export interface DashboardAnalytics {
  date_range: string;
  total_classifications: number;
  plastic_count: number;
  metal_count: number;
  paper_count: number;
  glass_count: number;
  organic_count: number;
  category_counts: Record<string, number>;
  category_distribution: CategoryDistributionItem[];
  most_frequent_category: string | null;
  average_confidence: number;
  trends: {
    daily: { date: string; count: number }[];
    weekly: { week: string; count: number }[];
    monthly: { month: string; count: number }[];
  };
  recent_activity: ClassificationRecord[];
}

export interface PublicImpactData {
  total_classifications: number;
  recyclable_items_identified: number;
  organic_items_identified: number;
  registered_users: number;
  average_processing_ms: number | null;
  category_distribution: CategoryDistributionItem[];
  model_available: boolean;
}

export interface EvaluationMetrics {
  evaluated_at: string;
  test_samples: number;
  classes: string[];
  accuracy: number;
  precision_macro: number;
  recall_macro: number;
  f1_macro: number;
  per_class: Record<
    string,
    { precision: number; recall: number; f1_score: number; support: number }
  >;
  confusion_matrix: number[][];
}

export interface ModelInfo {
  model_available: boolean;
  load_error: string | null;
  model_version: string;
  classes: string[];
  metadata: Record<string, unknown> | null;
  evaluation_metrics: EvaluationMetrics | null;
  dataset_audit: {
    sources?: Record<string, { notes?: string; raw_class_counts?: Record<string, number> }>;
    balanced_total_per_class?: Record<string, number>;
    split_counts?: Record<string, Record<string, number>>;
  } | null;
}

export interface AdminUserItem {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  is_staff: boolean;
  date_joined: string;
  last_login: string | null;
  role: "user" | "admin";
  organization: string;
  location: string;
  classification_count: number;
}

export interface AdminAnalytics {
  date_range: string;
  total_classifications: number;
  total_users: number;
  active_users: number;
  category_counts: Record<string, number>;
  category_distribution: CategoryDistributionItem[];
  most_frequent_category: string | null;
  average_confidence: number;
  average_processing_ms: number | null;
  trends: DashboardAnalytics["trends"];
  top_users: {
    id: number;
    username: string;
    email: string;
    classifications_count: number;
  }[];
  model_status: {
    is_available: boolean;
    version: string;
    load_error: string | null;
  };
  error_count: number;
  recent_errors: {
    id: number;
    user__username: string | null;
    error_code: string;
    error_message: string;
    file_name: string;
    file_size: number | null;
    created_at: string;
  }[];
  recent_admin_logs: {
    id: number;
    admin_user__username: string | null;
    action: string;
    target_type: string;
    target_id: string;
    details: Record<string, unknown>;
    created_at: string;
  }[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
